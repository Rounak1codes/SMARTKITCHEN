"""The Alembic migrations must build exactly the schema the models describe, and
startup must adopt a database created before Alembic existed."""
import os

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from backend.app.core.database import Base
from backend.app.core.db_migrate import alembic_config, init_database
from backend.app.core.tenancy import set_tenant
from backend.app.models import Item, Organization
from backend.tests.testdb import IS_POSTGRES, TEST_DATABASE_URL, drop_schema

HEAD = ScriptDirectory.from_config(alembic_config()).get_current_head()


def _version(engine):
    with engine.connect() as conn:
        return conn.execute(text("SELECT version_num FROM alembic_version")).scalar()


def _drift(engine):
    with engine.connect() as conn:
        ctx = MigrationContext.configure(conn, opts={"compare_type": True})
        return compare_metadata(ctx, Base.metadata)


@pytest.fixture
def blank_engine(tmp_path):
    if IS_POSTGRES:
        engine = create_engine(TEST_DATABASE_URL)
        drop_schema(engine)
    else:
        engine = create_engine(f"sqlite:///{(tmp_path / 'blank.db').as_posix()}")
    yield engine
    if IS_POSTGRES:
        drop_schema(engine)
    engine.dispose()


def test_upgrade_from_empty_matches_models(blank_engine):
    init_database(blank_engine)
    assert _version(blank_engine) == HEAD
    assert _drift(blank_engine) == []
    init_database(blank_engine)  # running again on an up-to-date database is a no-op
    assert _version(blank_engine) == HEAD


@pytest.mark.skipif(IS_POSTGRES, reason="only SQLite databases predate Alembic")
def test_pre_alembic_sqlite_database_is_adopted(tmp_path):
    path = tmp_path / "legacy.db"
    engine = create_engine(f"sqlite:///{path.as_posix()}")
    Base.metadata.create_all(engine)  # how older versions built the schema
    with Session(engine) as session:
        org = Organization(name="Old Kitchen")
        session.add(org)
        session.flush()
        set_tenant(session, org.id)
        session.add(Item(name="Rice", category="grain", unit="kg", reorder_level=10))
        session.commit()
    engine.dispose()  # adoption needs the file to itself

    init_database(engine)

    assert _version(engine) == HEAD
    assert _drift(engine) == []
    with engine.connect() as conn:
        assert conn.execute(text("SELECT name FROM items")).scalars().all() == ["Rice"]
    assert os.path.exists(f"{path}.pre-alembic-backup")
    engine.dispose()


@pytest.mark.skipif(not IS_POSTGRES, reason="the refusal only applies to non-SQLite databases")
def test_unmanaged_postgres_database_is_refused(blank_engine):
    with blank_engine.begin() as conn:
        conn.execute(text("CREATE TABLE stray (id integer)"))
    try:
        with pytest.raises(RuntimeError, match="no Alembic history"):
            init_database(blank_engine)
    finally:
        with blank_engine.begin() as conn:
            conn.execute(text("DROP TABLE stray"))
