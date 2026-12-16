import pytest
from datetime import datetime, timedelta, timezone
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi import Response

from backend.app.core.database import Base
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.core.security import get_password_hash, verify_password
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.models.audit_log import AuditLog
from backend.app.api.auth import signup, login, logout, change_password, get_me, SignupRequest, LoginRequest, ChangePasswordRequest
from backend.app.api.admin import (
    get_users, update_user_status, update_user_role, admin_reset_password,
    create_invite_code, get_invite_codes, revoke_invite_code
)
from backend.app.schemas.user import (
    UserStatusUpdate, UserRoleUpdate, InviteCodeCreate
)
from fastapi import HTTPException

# In-memory test database
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    # Every row belongs to an organization; seed inside one.
    test_org = Organization(name="Test Kitchen")
    db.add(test_org)
    db.flush()
    set_tenant(db, test_org.id)
    try:
        set_tenant(db, None)  # requests start unscoped, like production
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

def _as_request_from(db, user):
    """Calling route functions directly skips get_current_user, which is what scopes a
    real request to the caller's organization; do the same here."""
    set_tenant(db, user.organization_id)


def test_full_auth_lifecycle(db_session):
    # 1. A kitchen owner signs up and creates their organization
    owner_signup = signup(
        req=SignupRequest(
            name="Root Admin",
            email="root.admin@kitcheniq.edu",
            password="AdminPass123!",
            organization_name="Sunrise Hostel Mess",
        ),
        db=db_session,
    )
    assert owner_signup.status == "success"
    assert owner_signup.role == "administrator"
    admin_user = db_session.query(User).filter(User.email == "root.admin@kitcheniq.edu").one()
    assert admin_user.organization.name == "Sunrise Hostel Mess"

    # 2. Owner logs in
    login_resp = login(
        login_req=LoginRequest(email="root.admin@kitcheniq.edu", password="AdminPass123!"),
        db=db_session
    )
    assert login_resp.role == "administrator"
    assert login_resp.status == "active"

    # 3. Owner invites a kitchen manager
    _as_request_from(db_session, admin_user)
    invite_res = create_invite_code(
        req=InviteCodeCreate(role="kitchen_manager", expires_in_days=1),
        db=db_session,
        current_user=admin_user
    )
    raw_invite_code = invite_res.code
    assert raw_invite_code.startswith("KIQ-MANAGER-")
    set_tenant(db_session, None)  # signup is anonymous

    # 4. Signup with neither an organization name nor an invite -> rejected
    with pytest.raises(HTTPException) as exc_info:
        signup(
            req=SignupRequest(name="Rogue", email="rogue@kitcheniq.edu", password="SecurePass123!", role="administrator"),
            db=db_session
        )
    assert exc_info.value.status_code == 400

    # 5. Manager joins with the invite -> active manager in the owner's organization
    manager_signup = signup(
        req=SignupRequest(
            name="Chef Sharma",
            email="chef.sharma@kitcheniq.edu",
            password="ChefPassword123!",
            invite_code=raw_invite_code,
            role="administrator",  # ignored: the invite decides the role
        ),
        db=db_session
    )
    assert manager_signup.role == "kitchen_manager"
    chef = db_session.query(User).filter(User.email == "chef.sharma@kitcheniq.edu").one()
    assert chef.organization_id == admin_user.organization_id

    # 6. Reusing the invite fails (single use)
    with pytest.raises(HTTPException) as exc_info:
        signup(
            req=SignupRequest(name="Third", email="third@kitcheniq.edu", password="SecurePass123!", invite_code=raw_invite_code),
            db=db_session
        )
    assert exc_info.value.status_code == 400

    # 7. Manager can log in straight away
    chef_login = login(
        login_req=LoginRequest(email="chef.sharma@kitcheniq.edu", password="ChefPassword123!"),
        db=db_session
    )
    assert chef_login.role == "kitchen_manager"

    # 8. Admin sees both members of their organization
    _as_request_from(db_session, admin_user)
    members = get_users(status_filter=None, role_filter=None, search=None, db=db_session, current_user=admin_user)
    assert {u.email for u in members} == {"root.admin@kitcheniq.edu", "chef.sharma@kitcheniq.edu"}

    # 9. Admin resets the manager's password -> must change it at next login
    reset_res = admin_reset_password(user_id=chef.id, db=db_session, current_user=admin_user)
    temp_pass = reset_res["temporary_password"]
    set_tenant(db_session, None)
    temp_login = login(
        login_req=LoginRequest(email="chef.sharma@kitcheniq.edu", password=temp_pass),
        db=db_session
    )
    assert temp_login.must_change_password is True
    _as_request_from(db_session, chef)
    change_res = change_password(
        req=ChangePasswordRequest(
            current_password=temp_pass,
            new_password="NewSecurePassword123!",
            confirm_password="NewSecurePassword123!"
        ),
        db=db_session,
        current_user=chef
    )
    assert change_res["status"] == "success"
    db_session.refresh(chef)
    assert chef.must_change_password is False

    # 10. Safeguard: admin cannot disable themselves
    _as_request_from(db_session, admin_user)
    with pytest.raises(HTTPException) as exc_info:
        update_user_status(
            user_id=admin_user.id,
            req=UserStatusUpdate(status="disabled"),
            db=db_session,
            current_user=admin_user
        )
    assert exc_info.value.status_code == 400
    assert "cannot disable, reject, or deactivate your own" in exc_info.value.detail.lower()

    # 11. A second company signs up: separate organization, can't see the first one's people
    set_tenant(db_session, None)
    signup(
        req=SignupRequest(name="Other Owner", email="owner@othercanteen.com",
                          password="OtherPass123!", organization_name="Other Canteen"),
        db=db_session
    )
    other_owner = db_session.query(User).filter(User.email == "owner@othercanteen.com").one()
    assert other_owner.organization_id != admin_user.organization_id
    _as_request_from(db_session, other_owner)
    assert {u.email for u in get_users(status_filter=None, role_filter=None, search=None, db=db_session, current_user=other_owner)} == {"owner@othercanteen.com"}
    with pytest.raises(HTTPException) as exc_info:
        admin_reset_password(user_id=chef.id, db=db_session, current_user=other_owner)
    assert exc_info.value.status_code == 404
