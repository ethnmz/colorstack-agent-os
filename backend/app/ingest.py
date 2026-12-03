"""Pull Notion, Calendar and Gmail into memory.

Run once by hand:   python -m app.ingest
Dry run, no DB:     python -m app.ingest --dry-run
The API also exposes POST /api/ingest; week 4 puts it on a schedule.

Each source is independent: a missing setting skips that source, and an error
in one source is logged and reported without stopping the others.
"""

import argparse
import asyncio
import logging
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from app.config import Settings, get_settings
from app.integrations.google import GoogleDisabled, GoogleSource
from app.integrations.notion_source import NotionSource
from app.memory.store import InMemoryStore, PostgresStore, Store

log = logging.getLogger("agent_os.ingest")

CALENDAR_LOOKBACK = timedelta(days=30)
CALENDAR_LOOKAHEAD = timedelta(days=120)


@dataclass
class IngestReport:
    meetings: int = 0
    new_tasks: int = 0
    unknown_headings: list[str] = field(default_factory=list)
    officers: int = 0
    officers_without_role: list[str] = field(default_factory=list)
    calendar_events: int = 0
    threads: int = 0
    threads_awaiting_reply: int = 0
    skipped: list[str] = field(default_factory=list)
    errors: dict[str, str] = field(default_factory=dict)

    def as_dict(self) -> dict:
        return self.__dict__.copy()


def notion_client(settings: Settings):
    from notion_client import AsyncClient

    return AsyncClient(auth=settings.notion_token)


async def ingest_notion(store: Store, source: NotionSource, report: IngestReport) -> None:
    started = datetime.now(timezone.utc)
    since = await store.get_cursor("notion_meetings")
    for meeting in await source.meetings(edited_since=since):
        report.meetings += 1
        report.new_tasks += await store.upsert_meeting(meeting)
        report.unknown_headings.extend(f"{meeting.title}: {h}" for h in meeting.unknown_headings)
    await store.set_cursor("notion_meetings", started)

    for officer in await source.officers():
        report.officers += 1
        if officer.role_key is None:
            report.officers_without_role.append(f"{officer.name} ({officer.role_title or 'no Type'})")
        await store.upsert_officer(officer)


async def ingest_google(store: Store, google: GoogleSource, report: IngestReport) -> None:
    now = datetime.now(timezone.utc)
    for event in await google.calendar_events(now - CALENDAR_LOOKBACK, now + CALENDAR_LOOKAHEAD):
        report.calendar_events += 1
        await store.upsert_document(event)
    for thread in await google.gmail_threads():
        report.threads += 1
        if thread.status == "open":
            report.threads_awaiting_reply += 1
        await store.upsert_thread(thread)


async def run_ingest(
    settings: Settings,
    store: Store,
    notion: NotionSource | None = None,
    google: GoogleSource | None = None,
) -> IngestReport:
    report = IngestReport()

    if notion is None and settings.notion_token:
        notion = NotionSource(
            notion_client(settings), settings.notion_meetings_db_id, settings.notion_officers_db_id
        )
    if notion is None:
        report.skipped.append("notion")
    else:
        try:
            await ingest_notion(store, notion, report)
        except Exception as exc:  # keep going with the other sources
            log.exception("Notion ingest failed")
            report.errors["notion"] = repr(exc)

    owns_google = False
    if google is None:
        try:
            google, owns_google = GoogleSource(settings), True
        except GoogleDisabled:
            report.skipped.append("google")
    if google is not None:
        try:
            await ingest_google(store, google, report)
        except Exception as exc:
            log.exception("Google ingest failed")
            report.errors["google"] = repr(exc)
        finally:
            if owns_google:
                await google.aclose()

    await store.audit("ingest", "ingest.run", report.as_dict())
    return report


async def run_with_settings(settings: Settings, dry_run: bool = False) -> IngestReport:
    if dry_run or not settings.database_url:
        return await run_ingest(settings, InMemoryStore())
    store = await PostgresStore.connect(settings.database_url)
    try:
        report = await run_ingest(settings, store)
        await store.commit()
        return report
    finally:
        await store.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest club sources into memory")
    parser.add_argument("--dry-run", action="store_true", help="read sources but write nothing")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO)
    report = asyncio.run(run_with_settings(get_settings(), dry_run=args.dry_run))
    for key, value in report.as_dict().items():
        print(f"{key}: {value}")


if __name__ == "__main__":
    main()
