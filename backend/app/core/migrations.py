import os
import shutil
import sqlite3
from datetime import datetime
from backend.app.core.config import settings

def run_migrations(db_path: str = None) -> bool:
    """
    Safely migrates the SQLite database to the production role-based auth schema:
    1. Creates an automatic timestamped backup of the database before any schema modification.
    2. Adds new columns to 'users': password_hash, requested_role, status, must_change_password,
       failed_attempts, locked_until, approved_by, approved_at, last_login_at.
    3. Migrates legacy data: hashed_password -> password_hash, admin -> administrator, store_staff -> store_operator.
    4. Creates 'invite_codes' and 'audit_logs' tables and indexes if missing.
    """
    if db_path is None:
        raw_url = settings.DATABASE_URL
        if not raw_url.startswith("sqlite:///"):
            return True  # these SQLite-only fixes never apply to other databases
        db_path = raw_url.replace("sqlite:///", "")

    if not os.path.isabs(db_path):
        db_path = os.path.abspath(db_path)

    if not os.path.exists(db_path):
        # Database does not exist yet; will be created fresh by SQLAlchemy create_all()
        return True

    # 1. Automatic safety backup
    backup_path = f"{db_path}.backup"
    try:
        shutil.copy2(db_path, backup_path)
    except Exception as e:
        print(f"[Migration Warning] Could not create backup copy: {e}")

    con = sqlite3.connect(db_path)
    cur = con.cursor()

    try:
        # 2. Inspect users table columns
        cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
        table_exists = cur.fetchone() is not None

        if table_exists:
            cur.execute("PRAGMA table_info(users)")
            existing_cols = {col[1]: col[2] for col in cur.fetchall()}

            # Add missing columns
            columns_to_add = [
                ("password_hash", "VARCHAR"),
                ("requested_role", "VARCHAR"),
                ("status", "VARCHAR DEFAULT 'active'"),
                ("must_change_password", "BOOLEAN DEFAULT 0"),
                ("failed_attempts", "INTEGER DEFAULT 0"),
                ("locked_until", "DATETIME"),
                ("approved_by", "INTEGER"),
                ("approved_at", "DATETIME"),
                ("last_login_at", "DATETIME"),
            ]

            for col_name, col_def in columns_to_add:
                if col_name not in existing_cols:
                    cur.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")

            # Populate password_hash from legacy hashed_password if present
            if "hashed_password" in existing_cols:
                cur.execute("UPDATE users SET password_hash = hashed_password WHERE password_hash IS NULL OR password_hash = ''")

            # Update legacy role names
            cur.execute("UPDATE users SET role = 'administrator' WHERE role = 'admin'")
            cur.execute("UPDATE users SET role = 'store_operator' WHERE role IN ('store_staff', 'staff')")

            # Update status for existing records
            cur.execute("UPDATE users SET status = 'active' WHERE status IS NULL OR status = ''")
            if "is_active" in existing_cols:
                cur.execute("UPDATE users SET status = 'disabled' WHERE is_active = 0")

        # 3. Create invite_codes table if it does not exist
        cur.execute("""
            CREATE TABLE IF NOT EXISTS invite_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code_hash VARCHAR NOT NULL UNIQUE,
                role VARCHAR NOT NULL DEFAULT 'administrator',
                created_by INTEGER,
                expires_at DATETIME NOT NULL,
                used_by INTEGER,
                used_at DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (created_by) REFERENCES users(id),
                FOREIGN KEY (used_by) REFERENCES users(id)
            )
        """)
        cur.execute("CREATE INDEX IF NOT EXISTS ix_invite_codes_code_hash ON invite_codes (code_hash)")

        # 4. Create audit_logs table if it does not exist
        cur.execute("""
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type VARCHAR NOT NULL,
                user_id INTEGER,
                actor_email VARCHAR,
                ip_address VARCHAR,
                details TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        cur.execute("CREATE INDEX IF NOT EXISTS ix_audit_logs_event_type ON audit_logs (event_type)")
        cur.execute("CREATE INDEX IF NOT EXISTS ix_audit_logs_user_id ON audit_logs (user_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS ix_audit_logs_created_at ON audit_logs (created_at)")

        # 5. Ensure performance indexes on users table
        cur.execute("CREATE INDEX IF NOT EXISTS ix_users_role ON users (role)")
        cur.execute("CREATE INDEX IF NOT EXISTS ix_users_status ON users (status)")

        _migrate_to_organizations(cur)

        con.commit()
        return True
    except Exception as e:
        con.rollback()
        print(f"[Migration Error] Migration failed: {e}")
        raise e
    finally:
        con.close()

_TENANT_TABLES = [
    "users", "invite_codes", "items", "batches", "stock_transactions", "recipes",
    "recipe_ingredients", "menu_plans", "forecast_runs", "item_forecasts",
    "system_alerts", "purchase_orders", "purchase_order_items", "system_settings",
]


def _migrate_to_organizations(cur) -> None:
    """
    Databases created before multi-tenancy: add organization_id to every customer-owned
    table and move all existing rows into a single organization.

    Limitation: on these old databases item/recipe names, PO numbers and setting keys
    stay unique across the whole database rather than per organization. New databases
    get per-organization uniqueness. Phase 3 (Alembic) rebuilds the old constraints.
    """
    cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = {row[0] for row in cur.fetchall()}
    if "organizations" not in tables:
        return  # created by SQLAlchemy create_all() before migrations run

    rows_without_org = 0
    for table in _TENANT_TABLES + ["audit_logs"]:
        if table not in tables:
            continue
        cur.execute(f"PRAGMA table_info({table})")
        if "organization_id" not in {col[1] for col in cur.fetchall()}:
            cur.execute(f"ALTER TABLE {table} ADD COLUMN organization_id INTEGER REFERENCES organizations(id)")
            cur.execute(f"CREATE INDEX IF NOT EXISTS ix_{table}_organization_id ON {table} (organization_id)")
        if table != "audit_logs":
            cur.execute(f"SELECT COUNT(*) FROM {table} WHERE organization_id IS NULL")
            rows_without_org += cur.fetchone()[0]

    if not rows_without_org:
        return

    # The old single-kitchen data becomes one organization. If it is the bundled demo
    # data (it has the demo admin login), mark it as the demo kitchen so it can be reset.
    cur.execute("SELECT COUNT(*) FROM users WHERE email = 'admin@kitcheniq.edu'")
    is_demo = cur.fetchone()[0] > 0
    cur.execute(
        "INSERT INTO organizations (name, is_demo, is_active, created_at) VALUES (?, ?, 1, ?)",
        ("Demo Kitchen" if is_demo else "My Kitchen", 1 if is_demo else 0, datetime.utcnow()),
    )
    org_id = cur.lastrowid
    for table in _TENANT_TABLES + ["audit_logs"]:
        if table in tables:
            cur.execute(f"UPDATE {table} SET organization_id = ? WHERE organization_id IS NULL", (org_id,))
    print(f"[Migration] Moved existing data into organization #{org_id}.")


if __name__ == "__main__":
    print("[*] Running KitchenIQ database migrations...")
    run_migrations()
    print("[OK] Database migrations applied successfully.")

