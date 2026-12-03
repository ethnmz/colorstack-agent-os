"""The contract between the Agent OS and the Stack bot.

Stack (github.com/ethnmz/stack-bot) gets a `bridge` cog that serves these
endpoints over Fly's private network. Keep this file in sync with the copy in
Stack; both sides validate against the same models.

Every request is signed:
  X-Bridge-Timestamp: unix seconds
  X-Bridge-Signature: hex HMAC-SHA256 of "<timestamp>.<raw body>" with the shared secret
  Idempotency-Key:    unique per logical action; Stack returns the first result on retry
"""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field

SIGNATURE_HEADER = "X-Bridge-Signature"
TIMESTAMP_HEADER = "X-Bridge-Timestamp"
IDEMPOTENCY_HEADER = "Idempotency-Key"
MAX_CLOCK_SKEW_SECONDS = 300


# OS -> Stack -------------------------------------------------------------

class AnnouncementRequest(BaseModel):
    """POST /announcements"""

    channel: str = Field(description="Channel key from Stack's config, e.g. 'announcements'")
    content: str = Field(max_length=2000)
    send_at: datetime | None = Field(default=None, description="None means post now")
    ping_role: str | None = None


class AnnouncementResult(BaseModel):
    message_id: str | None
    scheduled: bool


class EventsSyncResult(BaseModel):
    """POST /events/sync: runs Stack's existing Notion event mirror now."""

    created: int
    updated: int
    removed: int


class AttendanceRequest(BaseModel):
    """POST /attendance: pre-create a check-in so points are never missed."""

    event_name: str
    opens_at: datetime
    points: int = Field(ge=0)
    owner_discord_id: str | None = None


class AttendanceResult(BaseModel):
    session_id: str


class PollRequest(BaseModel):
    """POST /polls"""

    channel: str
    question: str = Field(max_length=300)
    # Discord caps each poll answer at 55 characters; Stack rejects longer ones.
    options: list[Annotated[str, Field(min_length=1, max_length=55)]] = Field(min_length=2, max_length=10)
    closes_at: datetime | None = None


class PollResult(BaseModel):
    message_id: str


class StackStatus(BaseModel):
    """GET /status"""

    ok: bool
    version: str
    last_post_at: datetime | None = None


# Stack -> OS -------------------------------------------------------------

class StackEvent(BaseModel):
    """POST /webhooks/stack on the OS."""

    type: Literal["attendance_closed", "poll_closed", "post_failed"]
    idempotency_key: str | None = None
    data: dict = Field(default_factory=dict)
