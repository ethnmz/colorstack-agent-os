"""Pull role-owned tasks out of an officer meeting page.

Officer meeting notes end with a "Tasks" section split by role:

    # Tasks:
    ### Everyone:
    - Come up with one hackathon track idea
    ### Secretary [Ethan]:
    - Book the 12 North movie room for December 3

This parser is deterministic and costs nothing to run. The chief of staff uses
it first and only asks the model about items it can't place (week 3 backtests
it against every Fall 2026 meeting).
"""

import re
from dataclasses import dataclass

from app.roles import AgentRole, role_for_title

EVERYONE = "everyone"

# "Secretary [Ethan]:", "Secretary \[Ethan\]:", "Tech Chair [Juan Pablo]"
_HEADING = re.compile(
    r"^\s*(?P<title>[A-Za-z][A-Za-z .]*?)\s*(?:\\?\[(?P<person>[^\]\\]+)\\?\])?\s*:?\s*$"
)
_TASKS_SECTION = re.compile(r"^\s*tasks\s*:?\s*$", re.IGNORECASE)


@dataclass(frozen=True)
class Block:
    """One Notion block, reduced to what the parser needs."""

    type: str  # "heading_1", "heading_2", "heading_3", "bulleted_list_item", ...
    text: str


@dataclass(frozen=True)
class MeetingTask:
    text: str
    role: AgentRole | None  # None when the heading is "Everyone"
    person: str | None
    heading: str

    @property
    def for_everyone(self) -> bool:
        return self.role is None


def _level(block_type: str) -> int | None:
    if block_type.startswith("heading_"):
        return int(block_type.rsplit("_", 1)[1])
    return None


def parse_tasks(blocks: list[Block]) -> tuple[list[MeetingTask], list[str]]:
    """Return (tasks, unknown_headings).

    Unknown headings are role headings the parser couldn't match. They are
    surfaced so the chief of staff can ask about them instead of dropping tasks.
    """
    tasks: list[MeetingTask] = []
    unknown: list[str] = []

    in_tasks = False
    tasks_level = 0
    current_heading: str | None = None
    current_role: AgentRole | None = None
    current_person: str | None = None
    current_known = False

    for block in blocks:
        level = _level(block.type)
        if level is not None:
            if _TASKS_SECTION.match(block.text):
                in_tasks, tasks_level = True, level
                current_heading = None
                continue
            if in_tasks and level <= tasks_level:
                in_tasks = False  # a new top-level section ended the task list
            if not in_tasks:
                continue

            current_heading = block.text.strip()
            match = _HEADING.match(current_heading)
            title = match.group("title") if match else current_heading
            current_person = (match.group("person") or "").strip() or None if match else None
            if title.strip().lower() == EVERYONE:
                current_role, current_known = None, True
            else:
                current_role = role_for_title(title)
                current_known = current_role is not None
                if not current_known:
                    unknown.append(current_heading)
            continue

        if not in_tasks or current_heading is None or not current_known:
            continue
        if block.type not in {"bulleted_list_item", "numbered_list_item", "to_do"}:
            continue
        text = block.text.strip()
        if not text:
            continue  # empty bullets, like a role with nothing assigned
        tasks.append(
            MeetingTask(text=text, role=current_role, person=current_person, heading=current_heading)
        )

    return tasks, unknown


def blocks_from_notion(raw_blocks: list[dict]) -> list[Block]:
    """Convert Notion API block objects into parser blocks."""
    out: list[Block] = []
    for raw in raw_blocks:
        block_type = raw.get("type", "")
        body = raw.get(block_type) or {}
        rich = body.get("rich_text") or []
        text = "".join(part.get("plain_text", "") for part in rich)
        out.append(Block(type=block_type, text=text))
    return out
