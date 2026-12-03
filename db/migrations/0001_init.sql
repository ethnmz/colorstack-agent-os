-- ColorStack Agent OS: initial schema (week 2 fills these tables).
-- Apply with: psql "$DATABASE_URL" -f db/migrations/0001_init.sql

create extension if not exists vector;
create extension if not exists pgcrypto;

-- People and agents -------------------------------------------------------

create table officers (
  id              uuid primary key default gen_random_uuid(),
  role_key        text not null,             -- matches app/roles.py
  name            text not null,
  email           text,
  discord_id      text,
  email_signature text,
  term_start      date,
  term_end        date,
  notion_page_id  text unique,
  created_at      timestamptz not null default now()
);
create index officers_active_role on officers (role_key) where term_end is null;

create table agents (
  role_key     text primary key,
  instructions text not null default '',
  tools        text[] not null default '{}',
  enabled      boolean not null default true,
  updated_at   timestamptz not null default now()
);

-- Memory ------------------------------------------------------------------

create table documents (
  id          uuid primary key default gen_random_uuid(),
  source      text not null check (source in ('notion', 'gmail', 'calendar', 'discord', 'drive')),
  source_id   text not null,
  url         text,
  title       text,
  updated_at  timestamptz,
  ingested_at timestamptz not null default now(),
  unique (source, source_id)
);

create table chunks (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents (id) on delete cascade,
  ordinal     int not null,
  content     text not null,
  embedding   vector(1536)
);
create index chunks_document on chunks (document_id);

create table meetings (
  id             uuid primary key default gen_random_uuid(),
  notion_page_id text not null unique,
  title          text not null,
  held_on        date,
  kind           text not null default 'meeting' check (kind in ('meeting', 'ai_summary')),
  processed_at   timestamptz
);

create table items (
  id          uuid primary key default gen_random_uuid(),
  meeting_id  uuid references meetings (id) on delete set null,
  type        text not null check (type in ('decision', 'event', 'task', 'follow_up')),
  text        text not null,
  owner_role  text,                          -- null = everyone
  owner_name  text,
  due_on      date,
  status      text not null default 'open' check (status in ('open', 'done', 'dropped')),
  notion_page_id text,
  created_at  timestamptz not null default now()
);
create index items_open_by_owner on items (owner_role) where status = 'open';

create table partners (
  id                uuid primary key default gen_random_uuid(),
  name              text not null unique,
  owner_role        text,
  re_engage_on      date,
  last_touch_at     timestamptz,
  notes             text
);

create table contacts (
  id          uuid primary key default gen_random_uuid(),
  partner_id  uuid not null references partners (id) on delete cascade,
  name        text not null,
  email       text,
  is_primary  boolean not null default false,
  active      boolean not null default true
);

create table threads (
  id               uuid primary key default gen_random_uuid(),
  gmail_thread_id  text not null unique,
  subject          text,
  partner_id       uuid references partners (id) on delete set null,
  owner_role       text,
  last_inbound_at  timestamptz,
  last_outbound_at timestamptz,
  status           text not null default 'open' check (status in ('open', 'waiting_on_them', 'closed'))
);

create table rules (
  id          uuid primary key default gen_random_uuid(),
  text        text not null,                 -- e.g. "MLH: 80% of hackers must be students"
  applies_to  text,                          -- e.g. 'hackathon', 'venue:12 North'
  source_url  text,
  created_at  timestamptz not null default now()
);

create table accounts (
  id          uuid primary key default gen_random_uuid(),
  service     text not null,                 -- Canva, Flickr, Instagram, TikTok ...
  login_email text,
  holder_role text,
  club_owned  boolean not null default false,
  notes       text
);

-- Drafts, approvals, audit ------------------------------------------------

create table drafts (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid references items (id) on delete set null,
  kind        text not null check (kind in (
                'calendar_event', 'notion_row', 'announcement', 'instagram_caption',
                'email_reply', 'attendance', 'poll')),
  owner_role  text not null,
  target      jsonb not null default '{}',   -- where it will be written
  payload     jsonb not null,                -- what will be written
  status      text not null default 'pending' check (status in (
                'pending', 'approved', 'rejected', 'shipped', 'failed')),
  created_at  timestamptz not null default now(),
  shipped_at  timestamptz
);
create index drafts_pending_by_owner on drafts (owner_role) where status = 'pending';

create table approvals (
  id           uuid primary key default gen_random_uuid(),
  draft_id     uuid not null references drafts (id) on delete cascade,
  officer_id   uuid references officers (id),
  decision     text not null check (decision in ('approved', 'edited', 'rejected')),
  edited_payload jsonb,
  decided_at   timestamptz not null default now()
);

create table audit_log (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  actor       text not null,                 -- agent role key or officer id
  action      text not null,
  draft_id    uuid references drafts (id) on delete set null,
  idempotency_key text,
  model       text,
  input_tokens  int,
  output_tokens int,
  cost_usd    numeric(10, 5),
  detail      jsonb not null default '{}'
);

-- Seed the eight agents (instructions are filled in from the web app).
insert into agents (role_key) values
  ('chief_of_staff'), ('president'), ('vice_president'), ('secretary'),
  ('treasurer'), ('outreach_chair'), ('communications_chair'), ('tech_chair');
