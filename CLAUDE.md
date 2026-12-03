# ColorStack Agent OS: notes for Claude Code

Officer workspace for TAMU ColorStack: one agent per officer role plus a chief
of staff, sharing one club memory. Go-live: officer meeting on Jan 24, 2027.
Built solo by Ethan (Secretary). Plan doc: https://claude.ai/artifact/W1XhYmUE8yhGiiCQpC3f5W

## Layout
- `backend/` Python 3.11+, FastAPI. Agents in `app/roles.py`, meeting-task parser in
  `app/pipeline/tasks.py`, Stack bridge contract in `app/bridge_contract.py`.
- `web/` Next.js (App Router, TypeScript). Four screens: This week, Approvals, Ask, Agents.
  Server-side calls to the backend only (`lib/api.ts`); the API key never reaches the browser.
- `db/migrations/` plain SQL for Supabase Postgres with pgvector.

## Commands
- Backend tests: `cd backend && pip install -e '.[dev]' && pytest -q`
- Migrations: `cd backend && python -m app.migrate` (needs DATABASE_URL)
- Ingest: `cd backend && python -m app.ingest [--dry-run]`
- Postgres tests run only with TEST_DATABASE_URL set (CI provides one)
- Backend dev server: `cd backend && uvicorn app.main:app --reload`
- Web: `cd web && npm install && npm run dev` (build check: `npm run build`)

## Rules
- Officers use the web app only. The OS never talks to Discord directly: it calls the
  Stack bot (github.com/ethnmz/stack-bot) through its bridge API, signed with HMAC and
  sent with an Idempotency-Key. Keep `bridge_contract.py` in sync with Stack's copy.
- Nothing public or outbound ships without approval from the officer who owns it.
- Connect only club-owned accounts (club Gmail, club Notion), never personal ones.
- Role titles must match the Notion Officers "Type" options exactly.
- Every model call and every write goes to `audit_log`.

## Build plan
Week 1 scaffold (done) · 2 memory ingest (done) · 3 extraction backtest on all 12 Fall 2026
meetings · 4 drafts, approvals, Stack bridge cog · 5 web screens with real data and
sign-in · 6 inbox watcher and Ask · 7 dry run and go-live. If behind, cut Ask, then the
Agents screen, then email reply drafting. Never cut the pipeline.
