# ColorStack Agent OS

An officer workspace for TAMU ColorStack. One agent per officer role, plus a
chief of staff, all sharing one club memory. Officers work in a web app; the
club's existing [Stack](https://github.com/ethnmz/stack-bot) bot does all the
Discord work.

Goes live at the officer meeting on **Jan 24, 2027**.

## How it fits together

```
Notion, Gmail, Calendar, Drive ──▶ backend (FastAPI on Fly) ──▶ web app (Next.js on Vercel)
                                        │   ▲
                         bridge API     ▼   │  webhooks
                                    Stack bot (Fly) ──▶ Discord
```

- `backend/`: Python API, the agents, the meeting pipeline, the Stack bridge client.
- `web/`: the officer UI: This week, Approvals, Ask, Agents.
- `db/migrations/`: Postgres schema (Supabase, with pgvector).

The weekly pipeline: an officer meeting page lands in Notion, the chief of
staff pulls out decisions, events and tasks and routes each one to its
officer's agent, the agents draft the writes, the owning officer approves, and
approved writes ship (Calendar, Notion, and Discord through Stack).

## Run it locally

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -e '.[dev]'
cp .env.example .env      # fill in what you have; missing integrations are skipped
pytest -q
uvicorn app.main:app --reload    # http://localhost:8000/health

# web (second terminal)
cd web
npm install
cp .env.example .env.local
npm run dev                      # http://localhost:3000
```

## The Stack bridge

The OS never talks to Discord. It calls a small private API that a new
`bridge` cog in Stack serves over Fly's private network. The request and
response models live in `backend/app/bridge_contract.py`; Stack keeps a copy.
Every call is HMAC-signed and carries an `Idempotency-Key` so retries never
double-post.

| Call | Purpose |
| --- | --- |
| `POST /announcements` | Post an approved announcement, now or scheduled |
| `POST /events/sync` | Run Stack's Notion event mirror right away |
| `POST /attendance` | Pre-create a check-in with its point value |
| `POST /polls` | Post an interest poll |
| `GET /status` | Health and last post |
| `POST /webhooks/stack` (on the OS) | Stack reports check-in counts, poll results, failures |

## Build plan

| Week | Dates | Ship |
| --- | --- | --- |
| 1 | Dec 7 to 13 | Repo, accounts, scaffold (this commit) |
| 2 | Dec 14 to 20 | Memory ingest: Notion, Calendar, Gmail |
| 3 | Dec 21 to 27 | Extraction backtested on all 12 Fall 2026 meetings |
| 4 | Dec 28 to Jan 3 | Drafts, approval flow, Stack bridge cog |
| 5 | Jan 4 to 10 | Web app screens with real data, officer sign-in |
| 6 | Jan 11 to 17 | Inbox watcher and Ask |
| 7 | Jan 18 to 24 | Dry run, onboarding, go-live |

See [SETUP.md](SETUP.md) for the accounts to connect.
