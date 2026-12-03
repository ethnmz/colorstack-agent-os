"""Plain records that sources produce and the store writes. No I/O here."""

from dataclasses import dataclass, field
from datetime import date, datetime

from app.pipeline.tasks import MeetingTask


@dataclass(frozen=True)
class DocumentRecord:
    source: str  # notion | gmail | calendar | discord | drive
    source_id: str
    title: str
    text: str
    url: str | None = None
    updated_at: datetime | None = None


@dataclass(frozen=True)
class MeetingRecord:
    notion_page_id: str
    title: str
    kind: str  # meeting | ai_summary
    document: DocumentRecord
    held_on: date | None = None
    url: str | None = None
    tasks: tuple[MeetingTask, ...] = field(default_factory=tuple)
    unknown_headings: tuple[str, ...] = field(default_factory=tuple)


@dataclass(frozen=True)
class OfficerRecord:
    notion_page_id: str
    name: str
    role_key: str | None  # None when the Notion "Type" doesn't match a known role
    role_title: str | None
    email: str | None = None
    discord_tag: str | None = None
    graduation_year: int | None = None


@dataclass(frozen=True)
class ThreadRecord:
    gmail_thread_id: str
    subject: str
    message_count: int
    last_inbound_at: datetime | None
    last_outbound_at: datetime | None
    snippet: str = ""
    participants: tuple[str, ...] = field(default_factory=tuple)

    @property
    def status(self) -> str:
        """open = the club owes a reply; waiting_on_them = we spoke last."""
        if self.last_inbound_at and (
            self.last_outbound_at is None or self.last_inbound_at > self.last_outbound_at
        ):
            return "open"
        return "waiting_on_them"
