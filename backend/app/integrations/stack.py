"""Client for the Stack bot's bridge API. The OS never talks to Discord directly."""

import time
import uuid

import httpx
from pydantic import BaseModel

from app.bridge_contract import (
    IDEMPOTENCY_HEADER,
    SIGNATURE_HEADER,
    TIMESTAMP_HEADER,
    AnnouncementRequest,
    AnnouncementResult,
    AttendanceRequest,
    AttendanceResult,
    EventsSyncResult,
    PollRequest,
    PollResult,
    StackStatus,
)
from app.config import Settings
from app.signing import sign


class StackDisabled(RuntimeError):
    pass


class StackClient:
    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None):
        if not settings.stack_bridge_url or not settings.stack_bridge_secret:
            raise StackDisabled("STACK_BRIDGE_URL and STACK_BRIDGE_SECRET must be set")
        self._secret = settings.stack_bridge_secret
        self._http = httpx.AsyncClient(
            base_url=settings.stack_bridge_url, timeout=15.0, transport=transport
        )

    async def aclose(self) -> None:
        await self._http.aclose()

    async def _send(self, method: str, path: str, payload: BaseModel | None, key: str | None):
        body = payload.model_dump_json().encode() if payload is not None else b""
        timestamp = str(int(time.time()))
        headers = {
            "Content-Type": "application/json",
            TIMESTAMP_HEADER: timestamp,
            SIGNATURE_HEADER: sign(self._secret, timestamp, body),
        }
        if method != "GET":
            # Callers pass a stable key (for example the approved draft's ID) so a
            # retry after a timeout never posts twice.
            headers[IDEMPOTENCY_HEADER] = key or str(uuid.uuid4())
        response = await self._http.request(method, path, content=body or None, headers=headers)
        response.raise_for_status()
        return response.json()

    async def post_announcement(self, req: AnnouncementRequest, key: str) -> AnnouncementResult:
        return AnnouncementResult.model_validate(await self._send("POST", "/announcements", req, key))

    async def sync_events(self, key: str) -> EventsSyncResult:
        return EventsSyncResult.model_validate(await self._send("POST", "/events/sync", None, key))

    async def create_attendance(self, req: AttendanceRequest, key: str) -> AttendanceResult:
        return AttendanceResult.model_validate(await self._send("POST", "/attendance", req, key))

    async def post_poll(self, req: PollRequest, key: str) -> PollResult:
        return PollResult.model_validate(await self._send("POST", "/polls", req, key))

    async def status(self) -> StackStatus:
        return StackStatus.model_validate(await self._send("GET", "/status", None, None))
