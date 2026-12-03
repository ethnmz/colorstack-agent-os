"""Read-only Google access for the club account: Calendar events and Gmail threads.

Talks to the REST APIs with httpx (no Google SDK), using a refresh token from a
one-time OAuth consent as the club account. Scopes needed:
  https://www.googleapis.com/auth/calendar.readonly
  https://www.googleapis.com/auth/gmail.readonly
"""

from datetime import datetime, timezone

import httpx

from app.config import Settings
from app.memory.records import DocumentRecord, ThreadRecord

TOKEN_URL = "https://oauth2.googleapis.com/token"
CALENDAR_API = "https://www.googleapis.com/calendar/v3"
GMAIL_API = "https://gmail.googleapis.com/gmail/v1/users/me"


class GoogleDisabled(RuntimeError):
    pass


class GoogleSource:
    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None):
        if not (settings.google_client_id and settings.google_client_secret and settings.google_refresh_token):
            raise GoogleDisabled("Google client ID, secret and refresh token must be set")
        self.settings = settings
        self._http = httpx.AsyncClient(timeout=20.0, transport=transport)
        self._token: str | None = None

    async def aclose(self) -> None:
        await self._http.aclose()

    async def _access_token(self) -> str:
        if self._token is None:
            resp = await self._http.post(
                TOKEN_URL,
                data={
                    "grant_type": "refresh_token",
                    "client_id": self.settings.google_client_id,
                    "client_secret": self.settings.google_client_secret,
                    "refresh_token": self.settings.google_refresh_token,
                },
            )
            resp.raise_for_status()
            self._token = resp.json()["access_token"]
        return self._token

    async def _get(self, url: str, params: dict | list) -> dict:
        headers = {"Authorization": f"Bearer {await self._access_token()}"}
        resp = await self._http.get(url, params=params, headers=headers)
        resp.raise_for_status()
        return resp.json()

    # Calendar ------------------------------------------------------------

    async def calendar_events(self, time_min: datetime, time_max: datetime) -> list[DocumentRecord]:
        url = f"{CALENDAR_API}/calendars/{self.settings.google_calendar_id}/events"
        params = {
            "timeMin": time_min.isoformat(),
            "timeMax": time_max.isoformat(),
            "singleEvents": "true",
            "orderBy": "startTime",
            "maxResults": 250,
        }
        out: list[DocumentRecord] = []
        while True:
            data = await self._get(url, params)
            for event in data.get("items", []):
                if event.get("status") == "cancelled":
                    continue
                start = event.get("start", {})
                end = event.get("end", {})
                when = start.get("dateTime") or start.get("date") or ""
                until = end.get("dateTime") or end.get("date") or ""
                lines = [
                    event.get("summary", "(no title)"),
                    f"When: {when} to {until}",
                ]
                if event.get("location"):
                    lines.append(f"Where: {event['location']}")
                if event.get("description"):
                    lines.append("")
                    lines.append(event["description"])
                out.append(
                    DocumentRecord(
                        source="calendar",
                        source_id=event["id"],
                        title=event.get("summary", "(no title)"),
                        text="\n".join(lines),
                        url=event.get("htmlLink"),
                        updated_at=_parse_rfc3339(event.get("updated")),
                    )
                )
            token = data.get("nextPageToken")
            if not token:
                return out
            params = dict(params, pageToken=token)

    # Gmail -----------------------------------------------------------------

    async def gmail_threads(self, max_threads: int = 300) -> list[ThreadRecord]:
        club = (self.settings.club_email or "").lower()
        ids: list[str] = []
        params: dict = {"q": self.settings.gmail_query, "maxResults": 100}
        while len(ids) < max_threads:
            data = await self._get(f"{GMAIL_API}/threads", params)
            ids.extend(t["id"] for t in data.get("threads", []))
            token = data.get("nextPageToken")
            if not token:
                break
            params = dict(params, pageToken=token)

        out = []
        for thread_id in ids[:max_threads]:
            data = await self._get(
                f"{GMAIL_API}/threads/{thread_id}",
                [("format", "metadata"), ("metadataHeaders", "From"), ("metadataHeaders", "Subject")],
            )
            out.append(thread_from_api(data, club))
        return out


def _parse_rfc3339(value: str | None) -> datetime | None:
    return datetime.fromisoformat(value.replace("Z", "+00:00")) if value else None


def _header(message: dict, name: str) -> str:
    for h in (message.get("payload") or {}).get("headers", []):
        if h.get("name", "").lower() == name.lower():
            return h.get("value", "")
    return ""


def thread_from_api(data: dict, club_email: str) -> ThreadRecord:
    """Work out who spoke last. A message is outbound if it's from the club address
    (Gmail also labels the club's own messages SENT)."""
    messages = data.get("messages", [])
    last_in = last_out = None
    participants: list[str] = []
    for msg in messages:
        sent_at = datetime.fromtimestamp(int(msg.get("internalDate", "0")) / 1000, tz=timezone.utc)
        sender = _header(msg, "From")
        outbound = "SENT" in msg.get("labelIds", []) or (club_email and club_email in sender.lower())
        if outbound:
            last_out = max(filter(None, [last_out, sent_at]))
        else:
            last_in = max(filter(None, [last_in, sent_at]))
            if sender and sender not in participants:
                participants.append(sender)
    subject = _header(messages[0], "Subject") if messages else ""
    return ThreadRecord(
        gmail_thread_id=data["id"],
        subject=subject or "(no subject)",
        message_count=len(messages),
        last_inbound_at=last_in,
        last_outbound_at=last_out,
        snippet=(messages[-1].get("snippet", "") if messages else ""),
        participants=tuple(participants),
    )
