"""The eight agents: one per officer role, plus the chief of staff.

Roles match the "Type" options in the Notion Officers database. The names of
the people holding each role live in Notion, not here, so next year's officers
inherit the agents without a code change.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class AgentRole:
    key: str
    title: str  # exactly as written in Notion and in meeting-note headings
    owns: tuple[str, ...]
    tools: tuple[str, ...] = field(default_factory=tuple)


CHIEF_OF_STAFF = AgentRole(
    key="chief_of_staff",
    title="Chief of Staff",
    owns=(
        "Turn each officer meeting into decisions, events, tasks and follow-ups",
        "Route every item to the owning officer's agent",
        "Flag tasks that need two officers",
        "Nudge after 24 hours and tell the president after 48",
    ),
    tools=("notion.read", "memory.read", "memory.write"),
)

OFFICER_ROLES: tuple[AgentRole, ...] = (
    AgentRole(
        key="president",
        title="President",
        owns=("Meeting agenda", "Partner follow-ups", "National re-affiliation", "Venue forms"),
        tools=("notion", "gmail", "calendar"),
    ),
    AgentRole(
        key="vice_president",
        title="Vice President",
        owns=("Cross-officer coordination", "Covering for the president"),
        tools=("notion",),
    ),
    AgentRole(
        key="secretary",
        title="Secretary",
        owns=("Room bookings", "Discord channel upkeep", "Scheduling", "Event logistics"),
        tools=("calendar", "gmail", "stack"),
    ),
    AgentRole(
        key="treasurer",
        title="Treasurer",
        owns=("Funding emails", "Budget priorities", "Reimbursements", "Nonprofit filing"),
        tools=("gmail", "drive"),
    ),
    AgentRole(
        key="outreach_chair",
        title="Outreach Chair",
        owns=("Company contacts", "Socials", "Polls", "Volunteering"),
        tools=("gmail", "notion", "stack"),
    ),
    AgentRole(
        key="communications_chair",
        title="Communications Chair",
        owns=("Announcements", "QR codes", "Instagram", "Brand kit"),
        tools=("stack", "drive"),
    ),
    AgentRole(
        key="tech_chair",
        title="Tech Chair",
        owns=("LeetRooms and workshop decks", "Web Dev", "Peterson reservations", "Attendance"),
        tools=("notion", "calendar", "stack"),
    ),
)

ALL_AGENTS: tuple[AgentRole, ...] = (CHIEF_OF_STAFF, *OFFICER_ROLES)

_BY_TITLE = {role.title.lower(): role for role in OFFICER_ROLES}


def role_for_title(title: str) -> AgentRole | None:
    """Match a heading like "Secretary" or "secretary" to its role."""
    return _BY_TITLE.get(title.strip().lower())
