-- Week 2: keys that make re-running the ingest safe.

alter table meetings add column document_id uuid references documents (id) on delete set null;
alter table meetings add column notion_url text;

-- One row per task per meeting, so ingesting the same meeting twice is a no-op.
alter table items add column source_key text;
create unique index items_source_key on items (source_key) where source_key is not null;

alter table officers add column graduation_year int;
alter table officers add column discord_tag text;

alter table threads add column snippet text;
alter table threads add column message_count int not null default 0;

-- When each source last finished ingesting, for incremental runs.
create table ingest_state (
  source       text primary key,
  last_run_at  timestamptz not null,
  cursor       text
);
