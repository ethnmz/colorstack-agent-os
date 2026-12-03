import httpx

from app.config import Settings
from app.ingest import run_ingest
from app.integrations.google import GoogleSource
from app.integrations.notion_source import NotionSource
from app.memory.chunking import chunk_text
from app.memory.store import InMemoryStore
from tests.fakes import CLUB, google_handler, standard_notion

GOOGLE_SETTINGS = Settings(
    google_client_id="id", google_client_secret="secret", google_refresh_token="refresh", club_email=CLUB
)


def notion_source(fake=None):
    return NotionSource(fake or standard_notion(), "meetings-db", "officers-db")


def google_source():
    return GoogleSource(GOOGLE_SETTINGS, transport=httpx.MockTransport(google_handler))


async def test_meeting_text_and_tasks():
    meetings = await notion_source().meetings()
    assert [m.kind for m in meetings] == ["meeting", "ai_summary"]

    notes = meetings[0]
    assert notes.held_on.isoformat() == "2026-11-08"
    assert len(notes.tasks) == 24
    assert notes.unknown_headings == (r"Social Chair \[Someone\]:",)
    # nested details are kept in the text but never become tasks
    assert "  - Fewer socials, more workshops" in notes.document.text
    assert all("Fewer socials" not in t.text for t in notes.tasks)

    summary = meetings[1]
    assert summary.tasks == ()
    assert "Peterson" in summary.document.text


async def test_incremental_query_sends_edited_filter():
    from datetime import datetime, timezone

    fake = standard_notion()
    await notion_source(fake).meetings(edited_since=datetime(2026, 11, 1, tzinfo=timezone.utc))
    assert fake.databases.calls[0]["filter"]["last_edited_time"]["on_or_after"].startswith("2026-11-01")


async def test_officers_map_to_roles():
    officers = {o.name: o for o in await notion_source().officers()}
    assert officers["Ethan"].role_key == "secretary"
    assert officers["Ethan"].graduation_year == 2028
    assert officers["Someone"].role_key is None


async def test_google_calendar_and_threads():
    google = google_source()
    events = await google.calendar_events(*_window())
    threads = {t.gmail_thread_id: t for t in await google.gmail_threads()}
    await google.aclose()

    assert [e.title for e in events] == ["LeetRooms", "Movie night"]  # cancelled dropped, 2 pages read
    assert "Where: 12 North" in events[1].text
    assert threads["t1"].status == "open"
    assert threads["t1"].participants == ("Visa Rep <rep@visa.example>",)
    assert threads["t2"].status == "waiting_on_them"  # matched by club address, no SENT label


async def test_full_run_is_idempotent():
    store = InMemoryStore()
    first = await run_ingest(GOOGLE_SETTINGS, store, notion=notion_source(), google=google_source())
    assert first.meetings == 2 and first.new_tasks == 24
    assert first.officers_without_role == ["Someone (Social Chair)"]
    assert first.calendar_events == 2 and first.threads == 2 and first.threads_awaiting_reply == 1
    assert first.errors == {} and first.skipped == []
    assert store.cursors["notion_meetings"] is not None

    second = await run_ingest(GOOGLE_SETTINGS, store, notion=notion_source(), google=google_source())
    assert second.new_tasks == 0
    assert len(store.items) == 24
    assert [a["action"] for a in store.audit_log] == ["ingest.run", "ingest.run"]


async def test_unconfigured_sources_are_skipped():
    report = await run_ingest(Settings(), InMemoryStore())
    assert report.skipped == ["notion", "google"]


async def test_one_source_failing_does_not_stop_the_other():
    class Broken:
        async def meetings(self, edited_since=None):
            raise RuntimeError("Notion is down")

    report = await run_ingest(GOOGLE_SETTINGS, InMemoryStore(), notion=Broken(), google=google_source())
    assert "notion" in report.errors
    assert report.threads == 2


def test_chunking_respects_paragraphs_and_limit():
    text = "\n\n".join(["a" * 600, "b" * 600, "c" * 600, "d" * 4000])
    chunks = chunk_text(text, max_chars=1500)
    assert chunks[0] == "a" * 600 + "\n\n" + "b" * 600
    assert all(len(c) <= 1500 for c in chunks)
    assert "".join(chunks).count("d") == 4000


def _window():
    from datetime import datetime, timezone

    return datetime(2026, 11, 1, tzinfo=timezone.utc), datetime(2027, 1, 31, tzinfo=timezone.utc)
