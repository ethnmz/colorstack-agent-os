# Accounts to set up (week 1)

Everything connects through club-owned accounts, never a personal one.

## 1. Notion integration
1. Go to notion.so/profile/integrations, create an **internal** integration
   named "Agent OS" in the TAMU ColorStack workspace.
2. Give it read content, update content and insert content.
3. Share these with it (page menu, Connections): Meetings, Officers, Events,
   Debrief, LeetRooms.
4. Put the token in `NOTION_TOKEN` and the database IDs in
   `NOTION_MEETINGS_DB_ID`, `NOTION_OFFICERS_DB_ID`, `NOTION_EVENTS_DB_ID`.

## 2. Google Cloud (Gmail, Calendar, Drive)
1. Signed in as the club Google account, create a project "colorstack-agent-os".
2. Enable the Gmail, Google Calendar and Google Drive APIs.
3. Set up the OAuth consent screen (External) and add the club account as a
   test user while building.
4. **Before go-live, set the app to "In production".** In Testing mode Google
   expires refresh tokens after 7 days and Gmail and Calendar quietly stop.

## 3. Supabase
1. Create a project, copy the connection string into `DATABASE_URL`.
2. Run `psql "$DATABASE_URL" -f db/migrations/0001_init.sql`.

## 4. Fly.io
1. Use the same Fly org as Stack (`tamu-colorstack-stack`).
2. `cd backend && fly launch --no-deploy` (keeps the included `fly.toml`).
3. Generate one shared secret and set it on both apps:
   ```bash
   SECRET=$(openssl rand -hex 32)
   fly secrets set STACK_BRIDGE_SECRET=$SECRET -a colorstack-agent-os
   fly secrets set BRIDGE_SECRET=$SECRET -a tamu-colorstack-stack
   ```

## 5. Vercel
1. Import the repo, set the root directory to `web/`.
2. Set `AGENT_OS_API_URL` to the Fly backend URL and `AGENT_OS_API_KEY` to the
   backend's `API_KEY`.

## 6. Ask Aharon for the brand kit
Logo (SVG), colors, fonts and 2 or 3 post templates, in the club Drive.
