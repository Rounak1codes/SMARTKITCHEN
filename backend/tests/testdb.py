"""One place that decides which database the tests run against.

By default every test module gets its own in-memory SQLite database. Set
TEST_DATABASE_URL (CI does, with a Postgres service) to run the same tests on
Postgres; modules then share that one database, so fixtures must reset it.
"""
import os

from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool

from backend.app.core.database import Base
import backend.app.models  # noqa: F401  (register every table)

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL") or "sqlite:///:memory:"
IS_POSTGRES = TEST_DATABASE_URL.startswith("postgresql")


def make_test_engine():
    if TEST_DATABASE_URL.startswith("sqlite"):
        # StaticPool: one shared connection, so the in-memory DB is visible to
        # the TestClient's worker thread as well.
        return create_engine(
            TEST_DATABASE_URL,
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
    return create_engine(TEST_DATABASE_URL)


def drop_schema(engine) -> None:
    Base.metadata.drop_all(bind=engine)
    with engine.begin() as conn:
        conn.execute(text("DROP TABLE IF EXISTS alembic_version"))


def fresh_schema(engine) -> None:
    """Empty tables built from the models, whatever an earlier test left behind."""
    drop_schema(engine)
    Base.metadata.create_all(bind=engine)
