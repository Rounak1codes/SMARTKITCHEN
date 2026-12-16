import pytest
from datetime import datetime, timedelta
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.core.database import Base
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.core.security import get_password_hash
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.models.audit_log import AuditLog
from backend.app.schemas.user import (
    UserStatusUpdate,
    UserRoleUpdate,
    AdminPasswordReset,
    InviteCodeCreate,
)
from backend.app.api.admin import (
    get_users,
    update_user_status,
    update_user_role,
    admin_reset_password,
    create_invite_code,
    get_invite_codes,
    revoke_invite_code,
)

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

ADMIN_HASH = get_password_hash("AdminPass#2026!")
MGR_HASH = get_password_hash("ManagerPass#2026!")

@pytest.fixture
def admin_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    # Every row belongs to an organization; seed inside one.
    test_org = Organization(name="Test Kitchen")
    db.add(test_org)
    db.flush()
    set_tenant(db, test_org.id)

    # Pre-seed main admin
    admin = User(
        email="admin1@kitcheniq.edu",
        name="Primary Admin",
        password_hash=ADMIN_HASH,
        role="administrator",
        status="active"
    )
    # Pre-seed second admin
    admin2 = User(
        email="admin2@kitcheniq.edu",
        name="Secondary Admin",
        password_hash=ADMIN_HASH,
        role="administrator",
        status="active"
    )
    # Pre-seed manager
    manager = User(
        email="mgr@kitcheniq.edu",
        name="Chef Manager",
        password_hash=MGR_HASH,
        role="kitchen_manager",
        status="active"
    )
    # Pre-seed pending user
    pending = User(
        email="pending@kitcheniq.edu",
        name="Pending Operator",
        password_hash=MGR_HASH,
        role="store_operator",
        requested_role="store_operator",
        status="pending"
    )
    db.add_all([admin, admin2, manager, pending])
    db.commit()

    set_tenant(db, None)  # requests start unscoped, like production

    yield {
        "db": db,
        "admin": admin,
        "admin2": admin2,
        "manager": manager,
        "pending": pending
    }

    db.close()
    Base.metadata.drop_all(bind=engine)

# ---------------------------------------------------------------------------
# Test Admin User Management
# ---------------------------------------------------------------------------

def test_get_users_with_status_filter(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]

    # All users
    all_users = get_users(status_filter="all", role_filter=None, search=None, db=db, current_user=admin)
    assert len(all_users) == 4

    # Pending only
    pending_users = get_users(status_filter="pending", role_filter=None, search=None, db=db, current_user=admin)
    assert len(pending_users) == 1
    assert pending_users[0].email == "pending@kitcheniq.edu"

    # Active only
    active_users = get_users(status_filter="active", role_filter=None, search=None, db=db, current_user=admin)
    assert len(active_users) == 3

def test_approve_pending_user_and_change_role(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]
    pending = admin_db["pending"]

    # Approve and upgrade role to kitchen_manager
    req = UserStatusUpdate(status="active", role="kitchen_manager")
    updated = update_user_status(user_id=pending.id, req=req, db=db, current_user=admin)

    assert updated.status == "active"
    assert updated.role == "kitchen_manager"
    assert updated.approved_by == admin.id
    assert updated.approved_at is not None

def test_reject_pending_user(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]
    pending = admin_db["pending"]

    req = UserStatusUpdate(status="rejected")
    updated = update_user_status(user_id=pending.id, req=req, db=db, current_user=admin)
    assert updated.status == "rejected"

def test_change_user_role(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]
    mgr = admin_db["manager"]

    req = UserRoleUpdate(role="store_operator")
    updated = update_user_role(user_id=mgr.id, req=req, db=db, current_user=admin)
    assert updated.role == "store_operator"

# ---------------------------------------------------------------------------
# Test Safeguards: Self-Protection & Last-Admin Protection
# ---------------------------------------------------------------------------

def test_admin_cannot_disable_self(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]

    req = UserStatusUpdate(status="disabled")
    with pytest.raises(HTTPException) as exc:
        update_user_status(user_id=admin.id, req=req, db=db, current_user=admin)
    assert exc.value.status_code == 400
    assert "cannot disable, reject, or deactivate your own" in exc.value.detail

def test_admin_cannot_demote_self(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]

    req = UserRoleUpdate(role="kitchen_manager")
    with pytest.raises(HTTPException) as exc:
        update_user_role(user_id=admin.id, req=req, db=db, current_user=admin)
    assert exc.value.status_code == 400
    assert "cannot demote yourself" in exc.value.detail

def test_cannot_disable_or_demote_last_admin(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]
    admin2 = admin_db["admin2"]

    # First demote admin2 (valid because admin1 is still an admin)
    demote_req = UserRoleUpdate(role="kitchen_manager")
    update_user_role(user_id=admin2.id, req=demote_req, db=db, current_user=admin)

    # Now admin1 is the LAST remaining admin.
    # Try to demote admin1 via admin2 (if admin2 was admin) or demoting last admin:
    with pytest.raises(HTTPException) as exc:
        update_user_role(user_id=admin.id, req=demote_req, db=db, current_user=admin)
    assert exc.value.status_code == 400

    # Try to disable admin1:
    disable_req = UserStatusUpdate(status="disabled")
    with pytest.raises(HTTPException) as exc:
        update_user_status(user_id=admin.id, req=disable_req, db=db, current_user=admin)
    assert exc.value.status_code == 400

# ---------------------------------------------------------------------------
# Test Password Reset by Admin
# ---------------------------------------------------------------------------

def test_admin_reset_password_forces_change_on_next_login(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]
    mgr = admin_db["manager"]

    req = AdminPasswordReset(force_change=True)
    res = admin_reset_password(user_id=mgr.id, req=req, db=db, current_user=admin)

    assert res["status"] == "success"
    assert res["must_change_password"] is True
    assert len(res["temporary_password"]) >= 10

    # Verify target user in DB has must_change_password=True
    db.refresh(mgr)
    assert mgr.must_change_password is True

# ---------------------------------------------------------------------------
# Test Invite Codes Generation, Listing & Revocation
# ---------------------------------------------------------------------------

def test_admin_invite_code_lifecycle(admin_db):
    db = admin_db["db"]
    admin = admin_db["admin"]

    set_tenant(db, admin.organization_id)  # what get_current_user does for a real request
    # 1. Create invite
    create_req = InviteCodeCreate(role="administrator", expires_in_days=3)
    created = create_invite_code(req=create_req, db=db, current_user=admin)
    assert created.code.startswith("KIQ-ADMIN-")
    assert created.is_used is False
    assert created.is_expired is False

    # 2. List invites (code should be masked as None)
    invites = get_invite_codes(db=db, current_user=admin)
    assert len(invites) >= 1
    found = next((inv for inv in invites if inv.id == created.id), None)
    assert found is not None
    assert found.code is None
    assert found.creator_email == admin.email

    # 3. Revoke invite
    rev_res = revoke_invite_code(invite_id=created.id, db=db, current_user=admin)
    assert rev_res["status"] == "success"

    # 4. Verify no longer in active list
    invites_after = get_invite_codes(db=db, current_user=admin)
    assert not any(inv.id == created.id for inv in invites_after)

