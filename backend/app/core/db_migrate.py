"""Bring any database up to the current schema with Alembic.

Three cases, handled by init_database():
1. Empty database: run every migration from scratch.
2. Database already managed by Alembic: run any migrations it hasn't had yet.
3. SQLite database from before Alembic (created by create_all plus the old
   core/migrations.py): back it up, apply the old column migrations, rebuild every
   table from the current models so its constraints match a fresh database, then
   mark it as being at the baseline revision.
"""
import sqlite3
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect
from sqlalchemy.engine import Engine
from sqlalchemy.schema import CreateIndex, CreateTable

from backend.app.core.database import Base
import backend.app.models  # noqa: F401  (register every table)

PROJECT_ROOT = Path(__file__).resolve().parents[3]
BASELINE_REVISION = "0001"


def alembic_config() -> Config:
    cfg = Config(str(PROJECT_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(PROJECT_ROOT / "backend" / "migrations"))
    cfg.attributes["configure_logger"] = False  # keep the app's logging setup
    return cfg


def init_database(engine: Engine) -> None:
    tables = set(inspect(engine).get_table_names())
    if tables and "alembic_version" not in tables:
        if engine.dialect.name != "sqlite":
            raise RuntimeError(
                "This database has tables but no Alembic history. Only SQLite databases "
                "from before Alembic can be adopted automatically."
            )
        _adopt_legacy_sqlite(engine)

    cfg = alembic_config()
    with engine.begin() as connection:
        cfg.attributes["connection"] = connection
        command.upgrade(cfg, "head")


def _adopt_legacy_sqlite(engine: Engine) -> None:
    from backend.app.core.migrations import run_migrations

    db_path = engine.url.database
    backup_path = f"{db_path}.pre-alembic-backup"
    print(f"[Migration] Adopting a pre-Alembic SQLite database; backup at {backup_path}")
    engine.dispose()
    _sqlite_copy(db_path, backup_path)  # backup API: includes data still in the -wal file

    # Old path: add missing tables and columns, move data into an organization.
    Base.metadata.create_all(engine)
    run_migrations(db_path)
    engine.dispose()

    _rebuild_all_tables(db_path, engine.dialect)

    cfg = alembic_config()
    with engine.begin() as connection:
        cfg.attributes["connection"] = connection
        command.stamp(cfg, BASELINE_REVISION)
    print("[Migration] Legacy database adopted at the baseline revision.")


def _sqlite_copy(src: str, dst: str) -> None:
    with sqlite3.connect(src) as source, sqlite3.connect(dst) as target:
        source.backup(target)


def _rebuild_all_tables(db_path: str, dialect) -> None:
    """Recreate every table exactly as the models define it, copying rows across,
    in one SQLite transaction: either every table is rebuilt or none is."""
    con = sqlite3.connect(db_path, isolation_level=None)  # we issue BEGIN/COMMIT ourselves
    try:
        con.execute("PRAGMA foreign_keys=OFF")         # checked explicitly before commit
        con.execute("PRAGMA legacy_alter_table=ON")    # other tables keep pointing at the name
        con.execute("BEGIN")
        try:
            for table in Base.metadata.sorted_tables:
                old = f"_legacy_{table.name}"
                old_columns = {row[1] for row in con.execute(f'PRAGMA table_info("{table.name}")')}
                con.execute(f'ALTER TABLE "{table.name}" RENAME TO "{old}"')
                # Index names are global in SQLite. Drop the explicitly created ones
                # (origin "c"); automatic ones disappear with the old table.
                for _seq, name, _unique, origin, _partial in con.execute(f'PRAGMA index_list("{old}")').fetchall():
                    if origin == "c":
                        con.execute(f'DROP INDEX "{name}"')
                con.execute(str(CreateTable(table).compile(dialect=dialect)))
                for index in table.indexes:
                    con.execute(str(CreateIndex(index).compile(dialect=dialect)))
                shared = ", ".join(f'"{c.name}"' for c in table.columns if c.name in old_columns)
                con.execute(f'INSERT INTO "{table.name}" ({shared}) SELECT {shared} FROM "{old}"')
                con.execute(f'DROP TABLE "{old}"')
            broken = con.execute("PRAGMA foreign_key_check").fetchall()
            if broken:
                raise RuntimeError(f"Foreign key check failed after rebuild: {broken[:5]}")
            con.execute("COMMIT")
        except Exception:
            con.execute("ROLLBACK")
            raise
    finally:
        con.execute("PRAGMA foreign_keys=ON")
        con.close()
