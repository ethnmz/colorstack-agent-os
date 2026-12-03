"""Fake Notion client and Google API used by the ingest tests."""

import json
from pathlib import Path

import httpx

FIXTURE = Path(__file__).parent / "fixtures" / "meeting_fall26_12_tasks.md"


def rt(text: str) -> list[dict]:
    return [{"plain_text": text}]


def block(kind: str, text: str, block_id: str = "", children: bool = False) -> dict:
    return {"id": block_id or f"b-{abs(hash((kind, text)))}", "type": kind,
            kind: {"rich_text": rt(text)}, "has_children": children}


def fixture_blocks() -> list[dict]:
    out = []
    for line in FIXTURE.read_text().splitlines():
        if line.startswith("### "):
            out.append(block("heading_3", line[4:]))
        elif line.startswith("# "):
            out.append(block("heading_1", line[2:]))
        elif line.startswith("- ") or line.strip() == "-":
            out.append(block("bulleted_list_item", line[2:] if len(line) > 1 else ""))
    return out


def meeting_page(page_id: str, title: str, kind: str, day: str) -> dict:
    return {
        "id": page_id,
        "url": f"https://notion.so/{page_id}",
        "last_edited_time": f"{day}T03:00:00.000Z",
        "properties": {
            "Name": {"type": "title", "title": rt(title)},
            "Type": {"type": "select", "select": {"name": kind}},
            "Date": {"type": "date", "date": {"start": day}},
        },
    }


def officer_page(page_id: str, name: str, role: str, email: str, year: str) -> dict:
    return {
        "id": page_id,
        "properties": {
            "Name": {"type": "title", "title": rt(name)},
            "Type": {"type": "select", "select": {"name": role}},
            "Email": {"type": "email", "email": email},
            "Discord Tag": {"type": "rich_text", "rich_text": rt(name.lower())},
            "Graduation Year": {"type": "select", "select": {"name": year}},
        },
    }


class _Databases:
    def __init__(self, dbs: dict[str, list[dict]]):
        self.dbs = dbs
        self.calls: list[dict] = []

    async def query(self, database_id, page_size=100, start_cursor=None, **kwargs):
        self.calls.append({"database_id": database_id, "start_cursor": start_cursor, **kwargs})
        pages = self.dbs[database_id]
        start = int(start_cursor or 0)
        chunk = pages[start:start + 1]  # one page per response, to exercise pagination
        more = start + 1 < len(pages)
        return {"results": chunk, "has_more": more, "next_cursor": str(start + 1) if more else None}


class _Children:
    def __init__(self, tree: dict[str, list[dict]]):
        self.tree = tree

    async def list(self, block_id, page_size=100, start_cursor=None):
        return {"results": self.tree.get(block_id, []), "has_more": False}


class _Blocks:
    def __init__(self, tree):
        self.children = _Children(tree)


class FakeNotion:
    def __init__(self, dbs: dict[str, list[dict]], tree: dict[str, list[dict]]):
        self.databases = _Databases(dbs)
        self.blocks = _Blocks(tree)


def standard_notion() -> FakeNotion:
    meeting_blocks = [
        block("heading_1", "Goal:"),
        block("bulleted_list_item", "Plan spring semester event mix", "goal-1", children=True),
        *fixture_blocks(),
    ]
    return FakeNotion(
        dbs={
            "meetings-db": [
                meeting_page("m12", "Fall 26 Officer Meeting Notes #12", "Meeting", "2026-11-08"),
                meeting_page("s12", "Meeting #12 [AI Summary]", "AI Summary", "2026-11-09"),
            ],
            "officers-db": [
                officer_page("o1", "Ethan", "Secretary", "ethan@example.com", "2028"),
                officer_page("o2", "Someone", "Social Chair", "s@example.com", "2027"),
            ],
        },
        tree={
            "m12": meeting_blocks,
            "goal-1": [block("bulleted_list_item", "Fewer socials, more workshops")],
            "s12": [block("paragraph", "Summary: Peterson is the preferred hackathon venue.")],
        },
    )


CLUB = "club@example.com"


def google_handler(request: httpx.Request) -> httpx.Response:
    path = request.url.path
    if request.url.host == "oauth2.googleapis.com":
        return httpx.Response(200, json={"access_token": "tok", "expires_in": 3600})
    assert request.headers["Authorization"] == "Bearer tok"
    if path.endswith("/events"):
        if request.url.params.get("pageToken") == "p2":
            return httpx.Response(200, json={"items": [
                {"id": "e3", "summary": "Movie night", "status": "confirmed",
                 "start": {"dateTime": "2026-12-03T19:00:00-06:00"},
                 "end": {"dateTime": "2026-12-03T21:00:00-06:00"}, "location": "12 North"},
            ]})
        return httpx.Response(200, json={"nextPageToken": "p2", "items": [
            {"id": "e1", "summary": "LeetRooms", "status": "confirmed",
             "start": {"dateTime": "2026-12-01T19:00:00-06:00"}, "end": {"dateTime": "2026-12-01T20:00:00-06:00"},
             "updated": "2026-11-20T10:00:00Z", "htmlLink": "https://calendar.google.com/e1"},
            {"id": "e2", "summary": "Cancelled thing", "status": "cancelled", "start": {}, "end": {}},
        ]})
    if path.endswith("/threads"):
        return httpx.Response(200, json={"threads": [{"id": "t1"}, {"id": "t2"}]})
    if path.endswith("/threads/t1"):  # sponsor wrote last: we owe a reply
        return httpx.Response(200, json={"id": "t1", "messages": [
            msg("1764000000000", f"TAMU ColorStack <{CLUB}>", "Spring sponsorship", ["SENT"]),
            msg("1764100000000", "Visa Rep <rep@visa.example>", "Re: Spring sponsorship", ["INBOX"]),
        ]})
    if path.endswith("/threads/t2"):  # we wrote last: waiting on them
        return httpx.Response(200, json={"id": "t2", "messages": [
            msg("1764000000000", "Room Office <rooms@tamu.example>", "Peterson 118", ["INBOX"]),
            msg("1764200000000", f"{CLUB}", "Re: Peterson 118", []),
        ]})
    return httpx.Response(404, json={"error": path})


def msg(ms: str, sender: str, subject: str, labels: list[str]) -> dict:
    return {"internalDate": ms, "labelIds": labels, "snippet": f"snippet from {sender}",
            "payload": {"headers": [{"name": "From", "value": sender}, {"name": "Subject", "value": subject}]}}
