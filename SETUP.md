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
   From the workspace as of Dec 2026: Meetings is `20ca94751a9e80e0a46ff5c34f95cb00`
   and Officers is `486a94751a9e831a927a018a1d0c7ec0`. Events is the same
   database Stack uses (its `NOTION_EVENTS_DB_ID`).

## 2. Google Cloud (Gmail, Calendar, Drive)
1. Signed in as the club Google account, create a project "colorstack-agent-os".
2. Enable the Gmail, Google Calendar and Google Drive APIs.
3. Set up the OAuth consent screen (External) and add the club account as a
   test user while building.
4. Create an OAuth client ID (type: Web application) with
   `https://developers.google.com/oauthplayground` as a redirect URI.
5. In the [OAuth Playground](https://developers.google.com/oauthplayground),
   click the gear icon, tick "Use your own OAuth credentials", paste the client
   ID and secret, then authorize these scopes **signed in as the club account**:
   `https://www.googleapis.com/auth/calendar.readonly` and
   `https://www.googleapis.com/auth/gmail.readonly`. Exchange the code and copy
   the refresh token.
6. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` and
   `CLUB_EMAIL` (the shared club Gmail address).
7. **Before go-live, set the app to "In production".** In Testing mode Google
   expires refresh tokens after 7 days and Gmail and Calendar quietly stop.

## 3. Supabase
1. Create a project, copy the connection string into `DATABASE_URL`.
2. Run the migrations: `cd backend && python -m app.migrate`.

## Check it works
```bash
cd backend
python -m app.ingest --dry-run   # reads Notion and Google, writes nothing
python -m app.ingest             # writes to Supabase
```
The report lists meetings, new tasks, officers whose Notion "Type" doesn't
match a role, calendar events, and email threads still waiting on a reply.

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
