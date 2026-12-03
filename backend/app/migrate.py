"""Apply db/migrations/*.sql in order, once each. Run: python -m app.migrate"""

import asyncio
from pathlib import Path

from app.config import get_settings

MIGRATIONS = Path(__file__).resolve().parents[2] / "db" / "migrations"


async def migrate(database_url: str, directory: Path = MIGRATIONS) -> list[str]:
    import psycopg

    applied_now = []
    async with await psycopg.AsyncConnection.connect(database_url) as conn:
        await conn.execute(
            "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())"
        )
        cur = await conn.execute("select name from schema_migrations")
        done = {row[0] for row in await cur.fetchall()}
        for path in sorted(directory.glob("*.sql")):
            if path.name in done:
                continue
            await conn.execute(path.read_text())
            await conn.execute("insert into schema_migrations (name) values (%s)", (path.name,))
            await conn.commit()
            applied_now.append(path.name)
    return applied_now


def main() -> None:
    url = get_settings().database_url
    if not url:
        raise SystemExit("DATABASE_URL is not set")
    for name in asyncio.run(migrate(url)) or ["nothing to apply"]:
        print(name)


if __name__ == "__main__":
    main()
