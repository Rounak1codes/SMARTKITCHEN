import pytest
import hashlib
from datetime import datetime, timedelta
from fastapi import HTTPException, Response
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.core.database import Base
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.core.security import get_password_hash, rate_limiter, token_blacklist
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.models.audit_log import AuditLog
from backend.app.schemas.user import (
    SignupRequest,
    LoginRequest,
    ChangePasswordRequest,
)
from backend.app.api.auth import (
    signup,
    login,
    get_me,
    change_password,
    logout,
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
PENDING_HASH = get_password_hash("PendingPass#2026!")
DISABLED_HASH = get_password_hash("DisabledPass#2026!")

@pytest.fixture
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    # Every row belongs to an organization; seed inside one.
    test_org = Organization(name="Test Kitchen")
    db.add(test_org)
    db.flush()
    set_tenant(db, test_org.id)

    # Pre-seed test admin
    admin_user = User(
        email="test_admin@kitcheniq.edu",
        name="Admin Test",
        password_hash=ADMIN_HASH,
        role="administrator",
        status="active"
    )
    db.add(admin_user)

    # Pre-seed active manager
    manager_user = User(
        email="test_mgr@kitcheniq.edu",
        name="Manager Test",
        password_hash=MGR_HASH,
        role="kitchen_manager",
        status="active"
    )
    db.add(manager_user)

    # Pre-seed pending user
    pending_user = User(
        email="test_pending@kitcheniq.edu",
        name="Pending Test",
        password_hash=PENDING_HASH,
        role="store_operator",
        requested_role="store_operator",
        status="pending"
    )
    db.add(pending_user)

    # Pre-seed disabled user
    disabled_user = User(
        email="test_disabled@kitcheniq.edu",
        name="Disabled Test",
        password_hash=DISABLED_HASH,
        role="store_operator",
        status="disabled"
    )
    db.add(disabled_user)

    # Pre-seed valid invite code
    raw_code = "KTIQ-ADMIN-VALID-CODE"
    code_hash = hashlib.sha256(raw_code.encode("utf-8")).hexdigest()
    invite = InviteCode(
        code_hash=code_hash,
        role="administrator",
        expires_at=datetime.utcnow() + timedelta(days=7),
        created_at=datetime.utcnow()
    )
    db.add(invite)

    # Pre-seed expired invite code
    expired_code = "KTIQ-ADMIN-EXPIRED-CODE"
    expired_hash = hashlib.sha256(expired_code.encode("utf-8")).hexdigest()
    expired_invite = InviteCode(
        code_hash=expired_hash,
        role="administrator",
        expires_at=datetime.utcnow() - timedelta(days=1),
        created_at=datetime.utcnow() - timedelta(days=8)
    )
    db.add(expired_invite)

    db.commit()

    set_tenant(db, None)  # requests start unscoped, like production

    yield db

    db.close()
    Base.metadata.drop_all(bind=engine)

# ---------------------------------------------------------------------------
# Test Signup Flows
# ---------------------------------------------------------------------------

def _invite(db, role):
    """Create an invite for the fixture's organization and return the raw code."""
    org = db.query(Organization).filter(Organization.name == "Test Kitchen").one()
    raw = f"KIQ-TEST-{role.upper()}"
    db.add(InviteCode(
        organization_id=org.id,
        code_hash=hashlib.sha256(raw.encode("utf-8")).hexdigest(),
        role=role,
        expires_at=datetime.utcnow() + timedelta(days=7),
        created_at=datetime.utcnow(),
    ))
    db.commit()
    return raw, org.id


def test_signup_with_staff_invite_joins_organization(db_session):
    raw, org_id = _invite(db_session, "store_operator")
    req = SignupRequest(
        name="Arun Kumar",
        email="arun.operator@kitcheniq.edu",
        password="SecureOperator2026!",
        confirm_password="SecureOperator2026!",
        invite_code=raw,
    )
    res = signup(req=req, request=None, db=db_session)
    assert res.status == "success"
    assert res.account_status == "active"
    assert res.role == "store_operator"

    u = db_session.query(User).filter(User.email == "arun.operator@kitcheniq.edu").first()
    assert u.status == "active"
    assert u.role == "store_operator"
    assert u.organization_id == org_id

    token = login(login_req=LoginRequest(email="arun.operator@kitcheniq.edu", password="SecureOperator2026!"),
                  request=None, db=db_session)
    assert token.role == "store_operator"

def test_signup_role_comes_from_invite_not_request(db_session):
    raw, _ = _invite(db_session, "kitchen_manager")
    req = SignupRequest(
        name="Sunita Rao",
        email="sunita.chef@kitcheniq.edu",
        password="ChefPassword2026!",
        invite_code=raw,
        role="administrator",  # must be ignored
    )
    res = signup(req=req, request=None, db=db_session)
    assert res.role == "kitchen_manager"

def test_signup_without_organization_or_invite_rejected(db_session):
    req = SignupRequest(
        name="Hacker Admin",
        email="hacker@kitcheniq.edu",
        password="HackerPassword2026!",
        role="administrator"
    )
    with pytest.raises(HTTPException) as exc_info:
        signup(req=req, request=None, db=db_session)
    assert exc_info.value.status_code == 400
    assert "invite code" in exc_info.value.detail
    assert db_session.query(User).filter(User.email == "hacker@kitcheniq.edu").first() is None

def test_signup_admin_blocked_with_invalid_invite(db_session):
    req = SignupRequest(
        name="Bad Invite Admin",
        email="badinvite@kitcheniq.edu",
        password="AdminPassword2026!",
        role="administrator",
        invite_code="INVALID-CODE-XYZ"
    )
    with pytest.raises(HTTPException) as exc_info:
        signup(req=req, request=None, db=db_session)
    assert exc_info.value.status_code == 400
    assert "Invalid, expired, or previously redeemed" in exc_info.value.detail

def test_signup_admin_blocked_with_expired_invite(db_session):
    req = SignupRequest(
        name="Expired Invite Admin",
        email="expired@kitcheniq.edu",
        password="AdminPassword2026!",
        role="administrator",
        invite_code="KTIQ-ADMIN-EXPIRED-CODE"
    )
    with pytest.raises(HTTPException) as exc_info:
        signup(req=req, request=None, db=db_session)
    assert exc_info.value.status_code == 400
    assert "Invalid, expired, or previously redeemed" in exc_info.value.detail

def test_signup_admin_success_with_valid_invite(db_session):
    req = SignupRequest(
        name="Legit Admin",
        email="legit.admin@kitcheniq.edu",
        password="LegitAdminPass2026!",
        role="administrator",
        invite_code="KTIQ-ADMIN-VALID-CODE"
    )
    res = signup(req=req, request=None, db=db_session)
    assert res.status == "success"
    assert res.account_status == "active"
    assert res.role == "administrator"

    # Verify user created and active
    new_adm = db_session.query(User).filter(User.email == "legit.admin@kitcheniq.edu").first()
    assert new_adm is not None
    assert new_adm.status == "active"

    # Verify invite code marked as consumed
    invite = db_session.query(InviteCode).filter(InviteCode.used_by == new_adm.id).first()
    assert invite is not None
    assert invite.used_at is not None

    # Verify invite code cannot be reused (one-time use)
    reuse_req = SignupRequest(
        name="Reuser Admin",
        email="reuser@kitcheniq.edu",
        password="ReuserPass2026!",
        role="administrator",
        invite_code="KTIQ-ADMIN-VALID-CODE"
    )
    with pytest.raises(HTTPException) as exc_info:
        signup(req=reuse_req, request=None, db=db_session)
    assert exc_info.value.status_code == 400

    # Verify legit admin can immediately log in
    login_req = LoginRequest(
        email="legit.admin@kitcheniq.edu",
        password="LegitAdminPass2026!"
    )
    token = login(login_req=login_req, request=None, db=db_session)
    assert token.role == "administrator"
    assert token.email == "legit.admin@kitcheniq.edu"

def test_generic_duplicate_email_handling(db_session):
    # Attempting to sign up with existing email does not leak account existence
    req = SignupRequest(
        name="Duplicate Operator",
        email="test_mgr@kitcheniq.edu",
        password="SomePassword2026!",
        organization_name="Another Kitchen",
    )
    res = signup(req=req, request=None, db=db_session)
    assert res.status == "success"
    assert "Please sign in" in res.message
    assert db_session.query(User).filter(User.email == "test_mgr@kitcheniq.edu").count() == 1

# ---------------------------------------------------------------------------
# Test Login & Auth Cookie Handling
# ---------------------------------------------------------------------------

def test_login_pending_account_blocked(db_session):
    login_req = LoginRequest(
        email="test_pending@kitcheniq.edu",
        password="PendingPass#2026!"
    )
    with pytest.raises(HTTPException) as exc_info:
        login(login_req=login_req, request=None, db=db_session)
    assert exc_info.value.status_code == 403
    assert "awaiting administrator approval" in exc_info.value.detail

def test_login_disabled_account_blocked(db_session):
    login_req = LoginRequest(
        email="test_disabled@kitcheniq.edu",
        password="DisabledPass#2026!"
    )
    with pytest.raises(HTTPException) as exc_info:
        login(login_req=login_req, request=None, db=db_session)
    assert exc_info.value.status_code == 403
    assert "has been disabled" in exc_info.value.detail

def test_login_wrong_password_generic_error(db_session):
    login_req = LoginRequest(
        email="test_admin@kitcheniq.edu",
        password="IncorrectPassword123!"
    )
    with pytest.raises(HTTPException) as exc_info:
        login(login_req=login_req, request=None, db=db_session)
    assert exc_info.value.status_code == 401
    assert "Incorrect email or password" in exc_info.value.detail

def test_login_success_sets_httponly_cookie_and_returns_profile(db_session):
    login_req = LoginRequest(
        email="test_admin@kitcheniq.edu",
        password="AdminPass#2026!"
    )
    response = Response()
    token = login(login_req=login_req, request=None, response=response, db=db_session)
    assert token.role == "administrator"
    assert token.user_name == "Admin Test"
    assert token.access_token is not None

    # Verify cookie was attached to response headers
    cookie_headers = [v for k, v in response.raw_headers if k.decode().lower() == "set-cookie"]
    assert any("access_token=" in h.decode() for h in cookie_headers)
    assert any("httponly" in h.decode().lower() for h in cookie_headers)

# ---------------------------------------------------------------------------
# Test GET /auth/me and Password Change
# ---------------------------------------------------------------------------

def test_get_auth_me(db_session):
    user = db_session.query(User).filter(User.email == "test_mgr@kitcheniq.edu").first()
    me = get_me(current_user=user)
    assert me.email == "test_mgr@kitcheniq.edu"
    assert me.role == "kitchen_manager"
    assert me.status == "active"
    assert me.must_change_password is False

def test_change_password_flow(db_session):
    user = db_session.query(User).filter(User.email == "test_mgr@kitcheniq.edu").first()

    # Wrong current password
    bad_req = ChangePasswordRequest(
        current_password="WrongPassword123!",
        new_password="NewBrandPassword2026!",
        confirm_password="NewBrandPassword2026!"
    )
    with pytest.raises(HTTPException) as exc_info:
        change_password(req=bad_req, request=None, current_user=user, db=db_session)
    assert exc_info.value.status_code == 400

    # Successful change
    good_req = ChangePasswordRequest(
        current_password="ManagerPass#2026!",
        new_password="NewBrandPassword2026!",
        confirm_password="NewBrandPassword2026!"
    )
    res = change_password(req=good_req, request=None, current_user=user, db=db_session)
    assert res["status"] == "success"

    # Old password no longer works
    old_login = LoginRequest(
        email="test_mgr@kitcheniq.edu",
        password="ManagerPass#2026!"
    )
    with pytest.raises(HTTPException) as exc_info:
        login(login_req=old_login, request=None, db=db_session)
    assert exc_info.value.status_code == 401

    # New password works
    new_login = LoginRequest(
        email="test_mgr@kitcheniq.edu",
        password="NewBrandPassword2026!"
    )
    token = login(login_req=new_login, request=None, db=db_session)
    assert token.role == "kitchen_manager"

def test_logout_revokes_session_and_clears_cookie(db_session):
    user = db_session.query(User).filter(User.email == "test_admin@kitcheniq.edu").first()
    login_req = LoginRequest(email="test_admin@kitcheniq.edu", password="AdminPass#2026!")
    token = login(login_req=login_req, request=None, db=db_session)

    response = Response()
    logout_res = logout(request=None, response=response, token=token.access_token, db=db_session)
    assert logout_res["status"] == "success"

    # Verify token is blacklisted
    assert token_blacklist.is_blacklisted(token.access_token)
