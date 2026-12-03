from collections import Counter
from pathlib import Path

from app.pipeline.tasks import Block, blocks_from_notion, parse_tasks

FIXTURE = Path(__file__).parent / "fixtures" / "meeting_fall26_12_tasks.md"


def markdown_to_blocks(text: str) -> list[Block]:
    blocks = []
    for line in text.splitlines():
        if line.startswith("### "):
            blocks.append(Block("heading_3", line[4:]))
        elif line.startswith("# "):
            blocks.append(Block("heading_1", line[2:]))
        elif line.startswith("- "):
            blocks.append(Block("bulleted_list_item", line[2:]))
        elif line.strip() == "-":
            blocks.append(Block("bulleted_list_item", ""))
    return blocks


def test_fall26_meeting_12_routes_every_task():
    tasks, unknown = parse_tasks(markdown_to_blocks(FIXTURE.read_text()))
    counts = Counter(t.role.key if t.role else "everyone" for t in tasks)

    assert counts == {
        "everyone": 2,
        "president": 3,
        "secretary": 6,
        "treasurer": 1,
        "outreach_chair": 6,
        "communications_chair": 1,
        "tech_chair": 5,
    }
    assert "vice_president" not in counts  # the VP had an empty bullet
    assert unknown == [r"Social Chair \[Someone\]:"]


def test_person_names_are_read_from_headings():
    tasks, _ = parse_tasks(markdown_to_blocks(FIXTURE.read_text()))
    people = {t.role.key: t.person for t in tasks if t.role}
    assert people["tech_chair"] == "Juan Pablo"
    assert people["secretary"] == "Ethan"


def test_decisions_section_is_not_read_as_tasks():
    tasks, _ = parse_tasks(markdown_to_blocks(FIXTURE.read_text()))
    assert all("Movie night" not in t.text for t in tasks)


def test_tasks_section_ends_at_next_top_heading():
    blocks = [
        Block("heading_1", "Tasks:"),
        Block("heading_3", "Treasurer [Dominic]:"),
        Block("bulleted_list_item", "Send the budget"),
        Block("heading_1", "Next meeting"),
        Block("bulleted_list_item", "Not a task"),
    ]
    tasks, _ = parse_tasks(blocks)
    assert [t.text for t in tasks] == ["Send the budget"]


def test_blocks_from_notion_api_shape():
    raw = [
        {"type": "heading_3", "heading_3": {"rich_text": [{"plain_text": "Secretary [Ethan]:"}]}},
        {"type": "bulleted_list_item", "bulleted_list_item": {"rich_text": [{"plain_text": "Book "}, {"plain_text": "room"}]}},
    ]
    assert blocks_from_notion(raw) == [
        Block("heading_3", "Secretary [Ethan]:"),
        Block("bulleted_list_item", "Book room"),
    ]
