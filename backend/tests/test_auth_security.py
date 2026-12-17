import pytest
from backend.tests.testdb import make_test_engine, fresh_schema, drop_schema
from sqlalchemy.orm import sessionmaker
from fastapi import HTTPException

from backend.app.models.user import User
from backend.app.schemas.user import (
    LoginRequest,
    SignupRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)
from backend.app.core.security import (
    get_password_hash,
    verify_password,
    validate_password_strength,
    needs_rehash,
    rate_limiter,
    token_blacklist,
    reset_manager,
    create_access_token
)
from backend.app.api.auth import login, signup, forgot_password, reset_password, logout
from backend.app.models.organization import Organization
from backend.app.models.audit_log import AuditLog

engine = make_test_engine()
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture
def db_session():
    fresh_schema(engine)
    session = TestingSessionLocal()
    org = Organization(name="Test Kitchen")
    session.add(org)
    session.flush()
    # Seed initial test user
    test_user = User(
        organization_id=org.id,
        email="testuser@kitcheniq.edu",
        name="Test User",
        hashed_password=get_password_hash("SuperSecret@123"),
        role="kitchen_manager",
        is_active=True
    )
    session.add(test_user)
    session.commit()
    yield session
    session.close()
    drop_schema(engine)

def test_bcrypt_hashing_and_verification():
    pw = "P@ssw0rdSecure!2026"
    hashed = get_password_hash(pw)
    assert hashed.startswith("$2b$12$")
    assert verify_password(pw, hashed) is True
    assert verify_password("WrongPassword!2026", hashed) is False
    assert needs_rehash(hashed) is False

def test_password_policy_enforcement():
    # Too short
    valid, _ = validate_password_strength("Short1!")
    assert not valid
    # Missing uppercase
    valid, _ = validate_password_strength("lowercase123!")
    assert not valid
    # Missing special character
    valid, _ = validate_password_strength("NoSpecialChar123")
    assert not valid
    # Missing number
    valid, _ = validate_password_strength("NoNumbersHere!@#")
    assert not valid
    # Common weak password
    valid, _ = validate_password_strength("Password123!")
    assert not valid
    # Valid strong password
    valid, msg = validate_password_strength("Enterprise@Sec2026")
    assert valid and msg == ""

def test_rate_limiter_lockout():
    test_id = "bruteforce_target@test.com"
    rate_limiter.reset(test_id)

    # 4 failed attempts
    for i in range(4):
        count, remaining = rate_limiter.record_failure(test_id)
        assert remaining == 5 - (i + 1)
        is_locked, _ = rate_limiter.is_locked(test_id)
        assert not is_locked

    # 5th failed attempt triggers lockout
    count, remaining = rate_limiter.record_failure(test_id)
    assert remaining == 0
    is_locked, sec = rate_limiter.is_locked(test_id)
    assert is_locked
    assert sec > 0

    # Reset
    rate_limiter.reset(test_id)
    is_locked, _ = rate_limiter.is_locked(test_id)
    assert not is_locked

def test_login_success_and_token(db_session):
    req = LoginRequest(
        email="testuser@kitcheniq.edu",
        password="SuperSecret@123",
        remember_me=True
    )
    token = login(login_req=req, request=None, db=db_session)
    assert token.access_token is not None
    assert token.role == "kitchen_manager"
    assert token.email == "testuser@kitcheniq.edu"
    assert token.expires_in_hours == 720

def test_login_bad_credentials_and_lockout(db_session):
    target = "badguy@kitcheniq.edu"
    rate_limiter.reset(target)

    req = LoginRequest(email=target, password="WrongPassword!123")
    with pytest.raises(HTTPException) as exc_info:
        login(login_req=req, request=None, db=db_session)
    assert exc_info.value.status_code == 401
    assert "remaining before" in exc_info.value.detail

    # Trigger remaining attempts to reach 5
    for _ in range(4):
        try:
            login(login_req=req, request=None, db=db_session)
        except HTTPException:
            pass

    # 6th attempt -> HTTP 429
    with pytest.raises(HTTPException) as exc_info:
        login(login_req=req, request=None, db=db_session)
    assert exc_info.value.status_code == 429
    assert "Security alert" in exc_info.value.detail

def test_signup_creates_organization_and_admin(db_session):
    # Weak password rejection
    weak_req = SignupRequest(
        email="newuser@kitcheniq.edu",
        name="New User",
        password="weak",
        organization_name="New Kitchen",
    )
    with pytest.raises(HTTPException) as exc_info:
        signup(req=weak_req, request=None, db=db_session)
    assert exc_info.value.status_code == 400

    # Neither an organization name nor an invite code
    with pytest.raises(HTTPException) as exc_info:
        signup(req=SignupRequest(email="x@kitcheniq.edu", name="X", password="ValidStrongPassword@2026"),
               request=None, db=db_session)
    assert exc_info.value.status_code == 400

    # Successful signup: a new organization with this user as its administrator
    strong_req = SignupRequest(
        email="newuser@kitcheniq.edu",
        name="New User",
        password="ValidStrongPassword@2026",
        organization_name="New Kitchen",
        role="administrator",
    )
    res = signup(req=strong_req, request=None, db=db_session)
    assert res.account_status == "active"
    user = db_session.query(User).filter(User.email == "newuser@kitcheniq.edu").one()
    assert user.role == "administrator"
    org = db_session.get(Organization, user.organization_id)
    assert org.name == "New Kitchen" and not org.is_demo

    # Duplicate email: same generic reply, no second account or organization
    orgs_before = db_session.query(Organization).count()
    res = signup(req=strong_req, request=None, db=db_session)
    assert res.status == "success"
    assert db_session.query(User).filter(User.email == "newuser@kitcheniq.edu").count() == 1
    assert db_session.query(Organization).count() == orgs_before

def test_forgot_password_never_returns_a_reset_token(db_session):
    # Anyone can call this endpoint with someone else's address, so the reply must
    # not contain anything that can reset the password.
    tokens_before = len(reset_manager._tokens)
    known = forgot_password(req=ForgotPasswordRequest(email="testuser@kitcheniq.edu"), db=db_session)
    unknown = forgot_password(req=ForgotPasswordRequest(email="nobody@example.com"), db=db_session)

    assert "reset_token" not in known.model_dump()
    # Same reply for registered and unregistered addresses (no account enumeration).
    assert known.model_dump() == unknown.model_dump()
    # No token was minted, so nothing is left lying around to be guessed or leaked.
    assert len(reset_manager._tokens) == tokens_before


def test_forgot_password_request_is_audited_for_the_admin(db_session):
    forgot_password(req=ForgotPasswordRequest(email="testuser@kitcheniq.edu"), db=db_session)
    user = db_session.query(User).filter(User.email == "testuser@kitcheniq.edu").one()
    event = (
        db_session.query(AuditLog)
        .filter(AuditLog.event_type == "password_reset_requested", AuditLog.user_id == user.id)
        .one_or_none()
    )
    assert event is not None


def test_reset_password_with_a_valid_token(db_session):
    # Tokens can only be issued server-side now (for a future email delivery step).
    token = reset_manager.create_reset_token("testuser@kitcheniq.edu")

    reset_req = ResetPasswordRequest(token=token, new_password="NewSecurePass#2026")
    reset_res = reset_password(req=reset_req, db=db_session)
    assert reset_res.status == "success"

    # Verify login with new password
    login_req = LoginRequest(email="testuser@kitcheniq.edu", password="NewSecurePass#2026")
    token_new = login(login_req=login_req, request=None, db=db_session)
    assert token_new.access_token is not None

def test_logout_and_token_blacklist(db_session):
    access_token = create_access_token(subject=1, role="admin", email="admin@kitcheniq.edu")
    assert not token_blacklist.is_blacklisted(access_token)
    logout(token=access_token)
    assert token_blacklist.is_blacklisted(access_token)
