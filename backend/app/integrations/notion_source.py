"""Read the club Notion workspace: officer meetings and the officer roster.

Uses notion-client's AsyncClient (the same library Stack uses). Any object with
the same `databases.query` and `blocks.children.list` methods works, which is
how the tests run without a network.
"""

from datetime import date, datetime

from app.memory.records import DocumentRecord, MeetingRecord, OfficerRecord
from app.pipeline.tasks import Block, parse_tasks
from app.roles import role_for_title

_TEXT_BLOCKS = {
    "paragraph": "",
    "heading_1": "# ",
    "heading_2": "## ",
    "heading_3": "### ",
    "bulleted_list_item": "- ",
    "numbered_list_item": "1. ",
    "to_do": "- [ ] ",
    "toggle": "",
    "quote": "> ",
    "callout": "",
    "code": "",
}


def plain(rich_text: list[dict] | None) -> str:
    return "".join(part.get("plain_text", "") for part in rich_text or [])


def parse_dt(value: str | None) -> datetime | None:
    if not value:
        return None
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def parse_date(value: str | None) -> date | None:
    return date.fromisoformat(value[:10]) if value else None


def _prop(page: dict, name: str) -> dict:
    return (page.get("properties") or {}).get(name) or {}


def title_of(page: dict) -> str:
    for prop in (page.get("properties") or {}).values():
        if prop.get("type") == "title":
            return plain(prop.get("title"))
    return ""


class NotionSource:
    def __init__(self, client, meetings_db_id: str | None, officers_db_id: str | None):
        self.client = client
        self.meetings_db_id = meetings_db_id
        self.officers_db_id = officers_db_id

    async def _query_all(self, database_id: str, **kwargs) -> list[dict]:
        pages, cursor = [], None
        while True:
            args = dict(kwargs, database_id=database_id, page_size=100)
            if cursor:
                args["start_cursor"] = cursor
            resp = await self.client.databases.query(**args)
            pages.extend(resp.get("results", []))
            if not resp.get("has_more"):
                return pages
            cursor = resp.get("next_cursor")

    async def _children(self, block_id: str) -> list[dict]:
        blocks, cursor = [], None
        while True:
            args = {"block_id": block_id, "page_size": 100}
            if cursor:
                args["start_cursor"] = cursor
            resp = await self.client.blocks.children.list(**args)
            blocks.extend(resp.get("results", []))
            if not resp.get("has_more"):
                return blocks
            cursor = resp.get("next_cursor")

    async def page_blocks(self, page_id: str, depth: int = 0) -> list[tuple[int, Block]]:
        """Every text block on a page, depth first, with its nesting depth."""
        out: list[tuple[int, Block]] = []
        for raw in await self._children(page_id):
            kind = raw.get("type", "")
            body = raw.get(kind) or {}
            if kind in _TEXT_BLOCKS:
                out.append((depth, Block(kind, plain(body.get("rich_text")))))
            if raw.get("has_children") and depth < 3 and kind != "child_page":
                out.extend(await self.page_blocks(raw["id"], depth + 1))
        return out

    @staticmethod
    def render(blocks: list[tuple[int, Block]]) -> str:
        lines = []
        for depth, block in blocks:
            if not block.text.strip():
                continue
            prefix = _TEXT_BLOCKS.get(block.type, "")
            if block.type.startswith("heading_"):
                lines.append("")
            lines.append("  " * depth + prefix + block.text)
        return "\n".join(lines).strip()

    async def meetings(self, edited_since: datetime | None = None) -> list[MeetingRecord]:
        if not self.meetings_db_id:
            return []
        kwargs = {}
        if edited_since:
            kwargs["filter"] = {
                "timestamp": "last_edited_time",
                "last_edited_time": {"on_or_after": edited_since.isoformat()},
            }
        records = []
        for page in await self._query_all(self.meetings_db_id, **kwargs):
            records.append(await self.meeting_from_page(page))
        return records

    async def meeting_from_page(self, page: dict) -> MeetingRecord:
        page_id = page["id"]
        title = title_of(page)
        kind_name = (_prop(page, "Type").get("select") or {}).get("name", "")
        kind = "ai_summary" if kind_name.lower() == "ai summary" else "meeting"
        held_on = parse_date((_prop(page, "Date").get("date") or {}).get("start"))
        blocks = await self.page_blocks(page_id)

        tasks, unknown = ([], [])
        if kind == "meeting":
            # Only top-level blocks: nested bullets under a task are details, not tasks.
            tasks, unknown = parse_tasks([b for depth, b in blocks if depth == 0])

        document = DocumentRecord(
            source="notion",
            source_id=page_id,
            title=title,
            text=self.render(blocks),
            url=page.get("url"),
            updated_at=parse_dt(page.get("last_edited_time")),
        )
        return MeetingRecord(
            notion_page_id=page_id,
            title=title,
            kind=kind,
            document=document,
            held_on=held_on,
            url=page.get("url"),
            tasks=tuple(tasks),
            unknown_headings=tuple(unknown),
        )

    async def officers(self) -> list[OfficerRecord]:
        if not self.officers_db_id:
            return []
        out = []
        for page in await self._query_all(self.officers_db_id):
            role_title = (_prop(page, "Type").get("select") or {}).get("name")
            role = role_for_title(role_title) if role_title else None
            year = (_prop(page, "Graduation Year").get("select") or {}).get("name")
            out.append(
                OfficerRecord(
                    notion_page_id=page["id"],
                    name=title_of(page),
                    role_key=role.key if role else None,
                    role_title=role_title,
                    email=_prop(page, "Email").get("email"),
                    discord_tag=plain(_prop(page, "Discord Tag").get("rich_text")) or None,
                    graduation_year=int(year) if year and year.isdigit() else None,
                )
            )
        return out
