import json
import time

import httpx
import pytest
from fastapi.testclient import TestClient

from app.bridge_contract import AnnouncementRequest
from app.config import Settings, get_settings
from app.integrations.stack import StackClient, StackDisabled
from app.main import app
from app.signing import sign, verify

SECRET = "test-secret"


@pytest.fixture
def client():
    app.dependency_overrides[get_settings] = lambda: Settings(
        stack_bridge_url="http://stack.internal:8080", stack_bridge_secret=SECRET, api_key="k"
    )
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_health_reports_integrations(client):
    body = client.get("/health").json()
    assert body["ok"] is True
    assert body["integrations"]["stack"] is True
    assert body["integrations"]["notion"] is False


def test_agents_need_api_key(client):
    assert client.get("/api/agents").status_code == 401
    agents = client.get("/api/agents", headers={"x-api-key": "k"}).json()
    assert len(agents) == 8
    assert agents[0]["key"] == "chief_of_staff"


def test_webhook_rejects_bad_signature(client):
    body = json.dumps({"type": "poll_closed"}).encode()
    r = client.post("/webhooks/stack", content=body, headers={
        "X-Bridge-Timestamp": str(int(time.time())), "X-Bridge-Signature": "nope"})
    assert r.status_code == 401


def test_webhook_accepts_signed_event(client):
    body = json.dumps({"type": "attendance_closed", "data": {"count": 14}}).encode()
    ts = str(int(time.time()))
    r = client.post("/webhooks/stack", content=body, headers={
        "X-Bridge-Timestamp": ts, "X-Bridge-Signature": sign(SECRET, ts, body)})
    assert r.status_code == 202
    assert r.json() == {"accepted": "attendance_closed"}


def test_verify_rejects_old_timestamps():
    body = b"{}"
    ts = "1000"
    assert not verify(SECRET, ts, body, sign(SECRET, ts, body), now=1000 + 301)
    assert verify(SECRET, ts, body, sign(SECRET, ts, body), now=1000 + 10)


async def test_stack_client_signs_and_sends_idempotency_key():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["path"] = request.url.path
        seen["key"] = request.headers["Idempotency-Key"]
        ts = request.headers["X-Bridge-Timestamp"]
        seen["valid"] = verify(SECRET, ts, request.content, request.headers["X-Bridge-Signature"])
        return httpx.Response(200, json={"message_id": "123", "scheduled": False})

    settings = Settings(stack_bridge_url="http://stack.internal:8080", stack_bridge_secret=SECRET)
    stack = StackClient(settings, transport=httpx.MockTransport(handler))
    result = await stack.post_announcement(
        AnnouncementRequest(channel="announcements", content="LeetRooms tonight at 7"), key="draft-42"
    )
    await stack.aclose()

    assert result.message_id == "123"
    assert seen == {"path": "/announcements", "key": "draft-42", "valid": True}


def test_stack_client_needs_settings():
    with pytest.raises(StackDisabled):
        StackClient(Settings())


def test_poll_options_capped_at_discord_limit():
    from pydantic import ValidationError

    from app.bridge_contract import PollRequest

    PollRequest(channel="general", question="Co-ed or men's?", options=["Co-ed", "x" * 55])
    with pytest.raises(ValidationError):
        PollRequest(channel="general", question="Co-ed or men's?", options=["Co-ed", "x" * 56])
