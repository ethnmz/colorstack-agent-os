"""Where memory is written. PostgresStore in production, InMemoryStore in tests.

Every write is an upsert keyed on the source's own ID, so running an ingest
twice changes nothing.
"""

import hashlib
import json
from dataclasses import dataclass, field
from datetime import datetime
from typing import Protocol

from app.memory.chunking import chunk_text
from app.memory.records import DocumentRecord, MeetingRecord, OfficerRecord, ThreadRecord


def task_source_key(page_id: str, role_key: str | None, text: str) -> str:
    digest = hashlib.sha1(f"{role_key or 'everyone'}|{text}".encode()).hexdigest()[:16]
    return f"notion:{page_id}:{digest}"


class Store(Protocol):
    async def upsert_document(self, doc: DocumentRecord) -> str: ...
    async def upsert_meeting(self, meeting: MeetingRecord) -> int: ...
    async def upsert_officer(self, officer: OfficerRecord) -> None: ...
    async def upsert_thread(self, thread: ThreadRecord) -> None: ...
    async def get_cursor(self, source: str) -> datetime | None: ...
    async def set_cursor(self, source: str, at: datetime) -> None: ...
    async def audit(self, actor: str, action: str, detail: dict) -> None: ...


# --- Postgres -------------------------------------------------------------

class PostgresStore:
    def __init__(self, conn):
        self.conn = conn  # psycopg.AsyncConnection

    @classmethod
    async def connect(cls, database_url: str) -> "PostgresStore":
        import psycopg

        return cls(await psycopg.AsyncConnection.connect(database_url, autocommit=False))

    async def close(self) -> None:
        await self.conn.close()

    async def commit(self) -> None:
        await self.conn.commit()

    async def upsert_document(self, doc: DocumentRecord) -> str:
        cur = await self.conn.execute(
            """
            insert into documents (source, source_id, url, title, updated_at, ingested_at)
            values (%s, %s, %s, %s, %s, now())
            on conflict (source, source_id) do update
              set url = excluded.url, title = excluded.title,
                  updated_at = excluded.updated_at, ingested_at = now()
            returning id
            """,
            (doc.source, doc.source_id, doc.url, doc.title, doc.updated_at),
        )
        (doc_id,) = await cur.fetchone()
        await self.conn.execute("delete from chunks where document_id = %s", (doc_id,))
        for i, chunk in enumerate(chunk_text(doc.text)):
            # Embeddings are filled in by a separate job once the model is chosen.
            await self.conn.execute(
                "insert into chunks (document_id, ordinal, content) values (%s, %s, %s)",
                (doc_id, i, chunk),
            )
        return str(doc_id)

    async def upsert_meeting(self, meeting: MeetingRecord) -> int:
        doc_id = await self.upsert_document(meeting.document)
        cur = await self.conn.execute(
            """
            insert into meetings (notion_page_id, title, held_on, kind, document_id, notion_url)
            values (%s, %s, %s, %s, %s, %s)
            on conflict (notion_page_id) do update
              set title = excluded.title, held_on = excluded.held_on, kind = excluded.kind,
                  document_id = excluded.document_id, notion_url = excluded.notion_url
            returning id
            """,
            (meeting.notion_page_id, meeting.title, meeting.held_on, meeting.kind, doc_id, meeting.url),
        )
        (meeting_id,) = await cur.fetchone()
        new_items = 0
        for task in meeting.tasks:
            role_key = task.role.key if task.role else None
            cur = await self.conn.execute(
                """
                insert into items (meeting_id, type, text, owner_role, owner_name, source_key)
                values (%s, 'task', %s, %s, %s, %s)
                on conflict (source_key) where source_key is not null do nothing
                returning id
                """,
                (meeting_id, task.text, role_key, task.person,
                 task_source_key(meeting.notion_page_id, role_key, task.text)),
            )
            if await cur.fetchone():
                new_items += 1
        return new_items

    async def upsert_officer(self, officer: OfficerRecord) -> None:
        await self.conn.execute(
            """
            insert into officers (notion_page_id, name, role_key, email, discord_tag, graduation_year)
            values (%s, %s, %s, %s, %s, %s)
            on conflict (notion_page_id) do update
              set name = excluded.name, role_key = excluded.role_key, email = excluded.email,
                  discord_tag = excluded.discord_tag, graduation_year = excluded.graduation_year
            """,
            (officer.notion_page_id, officer.name, officer.role_key or "unknown",
             officer.email, officer.discord_tag, officer.graduation_year),
        )

    async def upsert_thread(self, thread: ThreadRecord) -> None:
        await self.conn.execute(
            """
            insert into threads (gmail_thread_id, subject, last_inbound_at, last_outbound_at,
                                 status, snippet, message_count)
            values (%s, %s, %s, %s, %s, %s, %s)
            on conflict (gmail_thread_id) do update
              set subject = excluded.subject, last_inbound_at = excluded.last_inbound_at,
                  last_outbound_at = excluded.last_outbound_at, snippet = excluded.snippet,
                  message_count = excluded.message_count,
                  -- an officer can close a thread; a new inbound message reopens it
                  status = case
                    when threads.status = 'closed'
                         and excluded.last_inbound_at is not distinct from threads.last_inbound_at
                    then 'closed' else excluded.status end
            """,
            (thread.gmail_thread_id, thread.subject, thread.last_inbound_at,
             thread.last_outbound_at, thread.status, thread.snippet, thread.message_count),
        )

    async def get_cursor(self, source: str) -> datetime | None:
        cur = await self.conn.execute("select last_run_at from ingest_state where source = %s", (source,))
        row = await cur.fetchone()
        return row[0] if row else None

    async def set_cursor(self, source: str, at: datetime) -> None:
        await self.conn.execute(
            """
            insert into ingest_state (source, last_run_at) values (%s, %s)
            on conflict (source) do update set last_run_at = excluded.last_run_at
            """,
            (source, at),
        )

    async def audit(self, actor: str, action: str, detail: dict) -> None:
        await self.conn.execute(
            "insert into audit_log (actor, action, detail) values (%s, %s, %s::jsonb)",
            (actor, action, json.dumps(detail, default=str)),
        )


# --- In memory (tests, dry runs) ------------------------------------------

@dataclass
class InMemoryStore:
    documents: dict[tuple[str, str], DocumentRecord] = field(default_factory=dict)
    meetings: dict[str, MeetingRecord] = field(default_factory=dict)
    items: dict[str, dict] = field(default_factory=dict)
    officers: dict[str, OfficerRecord] = field(default_factory=dict)
    threads: dict[str, ThreadRecord] = field(default_factory=dict)
    cursors: dict[str, datetime] = field(default_factory=dict)
    audit_log: list[dict] = field(default_factory=list)

    async def upsert_document(self, doc: DocumentRecord) -> str:
        self.documents[(doc.source, doc.source_id)] = doc
        return f"{doc.source}:{doc.source_id}"

    async def upsert_meeting(self, meeting: MeetingRecord) -> int:
        await self.upsert_document(meeting.document)
        self.meetings[meeting.notion_page_id] = meeting
        new = 0
        for task in meeting.tasks:
            role_key = task.role.key if task.role else None
            key = task_source_key(meeting.notion_page_id, role_key, task.text)
            if key not in self.items:
                self.items[key] = {"text": task.text, "owner_role": role_key, "owner_name": task.person}
                new += 1
        return new

    async def upsert_officer(self, officer: OfficerRecord) -> None:
        self.officers[officer.notion_page_id] = officer

    async def upsert_thread(self, thread: ThreadRecord) -> None:
        self.threads[thread.gmail_thread_id] = thread

    async def get_cursor(self, source: str) -> datetime | None:
        return self.cursors.get(source)

    async def set_cursor(self, source: str, at: datetime) -> None:
        self.cursors[source] = at

    async def audit(self, actor: str, action: str, detail: dict) -> None:
        self.audit_log.append({"actor": actor, "action": action, "detail": detail})
