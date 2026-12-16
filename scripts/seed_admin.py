import os
import sys
from pathlib import Path
from datetime import datetime

# Add root directory to sys.path so backend imports work seamlessly
root_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root_dir))

# Attempt to load .env if python-dotenv is available
try:
    from dotenv import load_dotenv
    load_dotenv(root_dir / ".env")
except ImportError:
    pass

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.core.migrations import run_migrations
from backend.app.core.security import get_password_hash, validate_password_strength
import backend.app.models  # noqa: F401  (register every table before create_all)
from backend.app.models.organization import Organization
from backend.app.models.user import User
from backend.app.models.audit_log import AuditLog

def seed_admin() -> int:
    """
    Seeds the initial system administrator using credentials strictly loaded from environment variables / .env.
    Never uses hardcoded credentials. Never logs or outputs the password or password hash.
    """
    admin_name = os.getenv("INITIAL_ADMIN_NAME", "System Administrator").strip()
    admin_email = os.getenv("INITIAL_ADMIN_EMAIL", "admin@kitcheniq.edu").strip().lower()
    admin_password = os.getenv("INITIAL_ADMIN_PASSWORD")

    if not admin_password:
        print("[ERROR] INITIAL_ADMIN_PASSWORD is not set in environment or .env file.")
        print("Please configure INITIAL_ADMIN_PASSWORD in your .env file or environment.")
        print("Example in .env:")
        print("  INITIAL_ADMIN_NAME=\"System Administrator\"")
        print("  INITIAL_ADMIN_EMAIL=\"admin@kitcheniq.edu\"")
        print("  INITIAL_ADMIN_PASSWORD=\"YourSecurePassword123!\"")
        return 1

    # Enforce minimum 10 characters and complexity per specification
    if len(admin_password) < 10:
        print(f"[ERROR] INITIAL_ADMIN_PASSWORD must be at least 10 characters long (received {len(admin_password)}).")
        return 1

    is_strong, err_msg = validate_password_strength(admin_password)
    if not is_strong:
        print(f"[ERROR] Password complexity requirement not met: {err_msg}")
        return 1

    # Ensure database schema is migrated
    Base.metadata.create_all(bind=engine)
    run_migrations()

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == admin_email).first()
        if user:
            user.name = admin_name
            user.password_hash = get_password_hash(admin_password)
            user.role = "administrator"
            user.status = "active"
            user.failed_attempts = 0
            user.locked_until = None
            db.commit()

            audit = AuditLog(
                organization_id=user.organization_id,
                event_type="admin_seed_updated",
                user_id=user.id,
                actor_email=admin_email,
                details=f"Admin account '{admin_email}' updated via seed_admin.py script"
            )
            db.add(audit)
            db.commit()
            print(f"[OK] Administrator account '{admin_email}' updated and activated successfully.")
        else:
            # A brand-new administrator gets their own organization.
            org_name = os.getenv("INITIAL_ORGANIZATION_NAME", "My Kitchen").strip() or "My Kitchen"
            organization = Organization(name=org_name)
            db.add(organization)
            db.flush()
            new_admin = User(
                organization_id=organization.id,
                name=admin_name,
                email=admin_email,
                password_hash=get_password_hash(admin_password),
                role="administrator",
                requested_role="administrator",
                status="active",
                must_change_password=False,
                failed_attempts=0,
                created_at=datetime.utcnow()
            )
            db.add(new_admin)
            db.commit()
            db.refresh(new_admin)

            audit = AuditLog(
                organization_id=organization.id,
                event_type="admin_seed_created",
                user_id=new_admin.id,
                actor_email=admin_email,
                details=f"Initial administrator '{admin_email}' created via seed_admin.py script"
            )
            db.add(audit)
            db.commit()
            print(f"[OK] Initial administrator '{admin_email}' seeded successfully.")
        return 0
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Failed to seed administrator: {e}")
        return 1
    finally:
        db.close()

if __name__ == "__main__":
    sys.exit(seed_admin())

