"""Settings, read from the environment (or a local .env file).

Every integration is optional at boot so the API can start before all the
club accounts are connected. Each integration checks its own settings and
reports itself as disabled when they are missing.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"

    # Postgres (Supabase). Example: postgresql://user:pass@host:5432/postgres
    database_url: str | None = None

    # Notion internal integration shared with the club workspace.
    notion_token: str | None = None
    notion_meetings_db_id: str | None = None
    notion_officers_db_id: str | None = None
    notion_events_db_id: str | None = None

    # Stack bot bridge. On Fly this is the private address, for example
    # http://tamu-colorstack-stack.internal:8080
    stack_bridge_url: str | None = None
    stack_bridge_secret: str | None = None

    # Secret the web UI uses to call this API until officer sign-in lands.
    api_key: str | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()
