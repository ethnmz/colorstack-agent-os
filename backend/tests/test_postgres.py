"""Runs only when TEST_DATABASE_URL points at a throwaway Postgres with pgvector.
CI starts one; locally: TEST_DATABASE_URL=postgresql://... pytest tests/test_postgres.py"""

import os

import httpx
import pytest

from app.ingest import run_ingest
from app.integrations.google import GoogleSource
from app.memory.store import PostgresStore
from app.migrate import migrate
from tests.fakes import google_handler
from tests.test_ingest import GOOGLE_SETTINGS, notion_source

URL = os.environ.get("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="TEST_DATABASE_URL not set")


@pytest.fixture
async def store():
    import psycopg

    async with await psycopg.AsyncConnection.connect(URL, autocommit=True) as conn:
        await conn.execute("drop schema public cascade; create schema public;")
    assert await migrate(URL) == ["0001_init.sql", "0002_ingest.sql"]
    assert await migrate(URL) == []  # second run applies nothing
    s = await PostgresStore.connect(URL)
    yield s
    await s.close()


async def _run(store):
    google = GoogleSource(GOOGLE_SETTINGS, transport=httpx.MockTransport(google_handler))
    report = await run_ingest(GOOGLE_SETTINGS, store, notion=notion_source(), google=google)
    await google.aclose()
    await store.commit()
    return report


async def _scalar(store, sql):
    cur = await store.conn.execute(sql)
    return (await cur.fetchone())[0]


async def test_ingest_into_postgres_twice(store):
    first = await _run(store)
    assert first.errors == {}
    second = await _run(store)
    assert second.new_tasks == 0

    assert await _scalar(store, "select count(*) from items") == 24
    assert await _scalar(store, "select count(*) from items where owner_role = 'secretary'") == 6
    assert await _scalar(store, "select count(*) from meetings") == 2
    assert await _scalar(store, "select count(*) from documents where source = 'calendar'") == 2
    assert await _scalar(store, "select count(*) from officers") == 2
    assert await _scalar(store, "select count(*) from chunks") >= 4
    assert await _scalar(store, "select count(*) from audit_log where action = 'ingest.run'") == 2
    assert await _scalar(store, "select status from threads where gmail_thread_id = 't1'") == "open"


async def test_closed_thread_stays_closed_until_a_new_reply(store):
    await _run(store)
    await store.conn.execute("update threads set status = 'closed' where gmail_thread_id = 't1'")
    await store.commit()
    await _run(store)
    assert await _scalar(store, "select status from threads where gmail_thread_id = 't1'") == "closed"
