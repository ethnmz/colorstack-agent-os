# Agent OS web app

Next.js App Router + Tailwind CSS v4. Four screens: Overview, This week, Approvals, Recent activity, Ask, Agents
(plus an agent detail page at `/agents/[key]`).

```
npm install
npm run dev        # http://localhost:3000
npm run build      # build check
```

Set `AGENT_OS_API_URL` and `AGENT_OS_API_KEY` in `.env.local`. All backend calls are
server-side (`lib/api.ts`), so the key never reaches the browser.

## Design tokens

Every color lives in the `:root` block at the top of `app/globals.css`, with a dark-mode
block below it. To apply the club brand kit, change those values only.

## Sample data

Until an endpoint exists, `lib/api.ts` falls back to `lib/fixtures.ts` whenever the backend
returns 404 or isn't running, and the page shows a "Sample data" label. Building an endpoint
switches that screen to live data with no front-end change, as long as it returns the shapes
in `lib/types.ts`.

| Screen | Endpoint the web app calls | Returns |
| --- | --- | --- |
| Agents | `GET /api/agents` (live) | `Agent[]` |
| Agent page | `GET /api/agents/{role}/activity` | `AgentActivity[]` |
| This week | `GET /api/this-week` | `ThisWeek` (latest meeting + its items) |
| Approvals | `GET /api/drafts?status=pending` | `Draft[]` |
| Approvals | `POST /api/drafts/{id}/decision` `{decision, acting_role, edited_body}` | any JSON |
| Ask | `POST /api/ask` `{question}` | `Answer` |
| Alerts bell | `GET /api/alerts?role={role}` | `Alert[]` |

## Viewing as an officer

Until Google sign-in (week 5), the "Viewing as" switcher in the sidebar sets a cookie that
decides whose tasks and approvals you see. `lib/session.ts` is the one place to swap in the
signed-in officer's role.
