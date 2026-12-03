"""FastAPI entry point. Run locally with: uvicorn app.main:app --reload"""

from fastapi import Depends, FastAPI, Header, HTTPException, Request

from app.bridge_contract import SIGNATURE_HEADER, TIMESTAMP_HEADER, StackEvent
from app.config import Settings, get_settings
from app.roles import ALL_AGENTS
from app.signing import verify

app = FastAPI(title="ColorStack Agent OS", version="0.1.0")


def require_api_key(
    settings: Settings = Depends(get_settings), x_api_key: str | None = Header(default=None)
) -> None:
    # Temporary guard until officer Google sign-in lands in week 5.
    if settings.api_key and x_api_key != settings.api_key:
        raise HTTPException(status_code=401, detail="Bad API key")


@app.get("/health")
def health(settings: Settings = Depends(get_settings)) -> dict:
    return {
        "ok": True,
        "environment": settings.environment,
        "integrations": {
            "database": bool(settings.database_url),
            "notion": bool(settings.notion_token and settings.notion_meetings_db_id),
            "stack": bool(settings.stack_bridge_url and settings.stack_bridge_secret),
        },
    }


@app.get("/api/agents", dependencies=[Depends(require_api_key)])
def list_agents() -> list[dict]:
    return [
        {"key": a.key, "title": a.title, "owns": list(a.owns), "tools": list(a.tools)}
        for a in ALL_AGENTS
    ]


@app.post("/api/ingest", dependencies=[Depends(require_api_key)])
async def trigger_ingest(dry_run: bool = False, settings: Settings = Depends(get_settings)) -> dict:
    from app.ingest import run_with_settings

    report = await run_with_settings(settings, dry_run=dry_run)
    return report.as_dict()


@app.post("/webhooks/stack", status_code=202)
async def stack_webhook(request: Request, settings: Settings = Depends(get_settings)) -> dict:
    if not settings.stack_bridge_secret:
        raise HTTPException(status_code=503, detail="Stack bridge not configured")
    body = await request.body()
    ok = verify(
        settings.stack_bridge_secret,
        request.headers.get(TIMESTAMP_HEADER, ""),
        body,
        request.headers.get(SIGNATURE_HEADER, ""),
    )
    if not ok:
        raise HTTPException(status_code=401, detail="Bad signature")
    event = StackEvent.model_validate_json(body)
    # Week 4: write to audit_log and update the matching draft or item.
    return {"accepted": event.type}
