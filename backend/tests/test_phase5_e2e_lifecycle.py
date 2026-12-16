import pytest
from datetime import datetime, timedelta, timezone
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi import Response

from backend.app.core.database import Base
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
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

def test_full_auth_lifecycle(db_session):
    # 1. Create seed administrator
    admin_user = User(
        name="Root Admin",
        email="root.admin@kitcheniq.edu",
        password_hash=get_password_hash("AdminPass123!"),
        role="administrator",
        status="active",
        must_change_password=False
    )
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    # 2. Admin logs in
    login_resp = login(
        login_req=LoginRequest(email="root.admin@kitcheniq.edu", password="AdminPass123!"),
        db=db_session
    )
    assert login_resp.role == "administrator"
    assert login_resp.status == "active"

    # 3. Admin generates single-use invite code
    invite_res = create_invite_code(
        req=InviteCodeCreate(role="administrator", expires_in_hours=24),
        db=db_session,
        current_user=admin_user
    )
    raw_invite_code = invite_res.code
    assert "ADMIN" in raw_invite_code

    # 4. Attempt admin signup WITHOUT invite code -> fails
    with pytest.raises(HTTPException) as exc_info:
        signup(
            req=SignupRequest(
                name="Rogue Admin",
                email="rogue@kitcheniq.edu",
                password="SecurePass123!",
                role="administrator"
            ),
            db=db_session
        )
    assert exc_info.value.status_code == 400
    assert "invite code is required" in exc_info.value.detail.lower()

    # 5. Admin signup WITH valid invite code -> succeeds immediately
    new_admin_signup = signup(
        req=SignupRequest(
            name="Second Admin",
            email="second.admin@kitcheniq.edu",
            password="SecurePass123!",
            role="administrator",
            invite_code=raw_invite_code
        ),
        db=db_session
    )
    assert new_admin_signup.status == "success"
    assert "Administrator account created successfully" in new_admin_signup.message

    # 6. Reusing same invite code -> fails (single-use)
    with pytest.raises(HTTPException) as exc_info:
        signup(
            req=SignupRequest(
                name="Third Admin",
                email="third.admin@kitcheniq.edu",
                password="SecurePass123!",
                role="administrator",
                invite_code=raw_invite_code
            ),
            db=db_session
        )
    assert exc_info.value.status_code == 400

    # 7. Kitchen Manager signs up -> created as pending
    manager_signup = signup(
        req=SignupRequest(
            name="Chef Sharma",
            email="chef.sharma@kitcheniq.edu",
            password="ChefPassword123!",
            role="kitchen_manager"
        ),
        db=db_session
    )
    assert manager_signup.status == "success"
    assert "Your request was sent to an administrator" in manager_signup.message

    # 8. Pending manager attempts to login -> blocked with pending message
    with pytest.raises(HTTPException) as exc_info:
        login(
            login_req=LoginRequest(email="chef.sharma@kitcheniq.edu", password="ChefPassword123!"),
            db=db_session
        )
    assert exc_info.value.status_code == 403
    assert "awaiting administrator approval" in exc_info.value.detail

    # 9. Admin lists users and finds pending Chef Sharma
    users = get_users(db=db_session, status_filter="pending", current_user=admin_user)
    assert len(users) == 1
    pending_chef = users[0]
    assert pending_chef.email == "chef.sharma@kitcheniq.edu"
    assert pending_chef.requested_role == "kitchen_manager"

    # 10. Admin approves Chef Sharma with kitchen_manager role
    approval_res = update_user_status(
        user_id=pending_chef.id,
        req=UserStatusUpdate(status="active", role="kitchen_manager"),
        db=db_session,
        current_user=admin_user
    )
    assert approval_res.status == "active"
    assert approval_res.role == "kitchen_manager"

    # 11. Now Chef Sharma can log in successfully
    chef_login = login(
        login_req=LoginRequest(email="chef.sharma@kitcheniq.edu", password="ChefPassword123!"),
        db=db_session
    )
    assert chef_login.role == "kitchen_manager"
    assert chef_login.status == "active"

    # 12. Admin resets password for Chef Sharma -> forces must_change_password=True
    reset_res = admin_reset_password(
        user_id=pending_chef.id,
        db=db_session,
        current_user=admin_user
    )
    temp_pass = reset_res["temporary_password"]
    assert temp_pass is not None

    # Chef Sharma logs in with temporary password
    temp_login = login(
        login_req=LoginRequest(email="chef.sharma@kitcheniq.edu", password=temp_pass),
        db=db_session
    )
    assert temp_login.must_change_password is True

    # Chef Sharma changes their password
    chef_obj = db_session.query(User).filter(User.email == "chef.sharma@kitcheniq.edu").first()
    change_res = change_password(
        req=ChangePasswordRequest(
            current_password=temp_pass,
            new_password="NewSecurePassword123!",
            confirm_password="NewSecurePassword123!"
        ),
        db=db_session,
        current_user=chef_obj
    )
    assert change_res["status"] == "success"

    # Verify must_change_password is now cleared
    db_session.refresh(chef_obj)
    assert chef_obj.must_change_password is False

    # 13. Safeguard: Admin cannot demote themselves or disable themselves
    with pytest.raises(HTTPException) as exc_info:
        update_user_status(
            user_id=admin_user.id,
            req=UserStatusUpdate(status="disabled"),
            db=db_session,
            current_user=admin_user
        )
    assert exc_info.value.status_code == 400
    assert "cannot disable, reject, or deactivate your own" in exc_info.value.detail.lower()
