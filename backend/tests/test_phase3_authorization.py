import pytest
from datetime import date
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.core.database import Base
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.core.security import get_password_hash
from backend.app.models.user import User
from backend.app.models.inventory import Item, Batch
from backend.app.api.deps import require_roles, require_manager_or_admin, require_admin_only, require_auth

# Setup test DB
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

ADMIN_HASH = get_password_hash("AdminPass#2026!")
MGR_HASH = get_password_hash("ManagerPass#2026!")
OPERATOR_HASH = get_password_hash("OperatorPass#2026!")

@pytest.fixture
def auth_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    # Every row belongs to an organization; seed inside one.
    test_org = Organization(name="Test Kitchen")
    db.add(test_org)
    db.flush()
    set_tenant(db, test_org.id)

    admin = User(
        email="admin@kitcheniq.edu",
        name="Administrator User",
        password_hash=ADMIN_HASH,
        role="administrator",
        status="active"
    )
    manager = User(
        email="manager@kitcheniq.edu",
        name="Kitchen Manager User",
        password_hash=MGR_HASH,
        role="kitchen_manager",
        status="active"
    )
    operator = User(
        email="operator@kitcheniq.edu",
        name="Store Operator User",
        password_hash=OPERATOR_HASH,
        role="store_operator",
        status="active"
    )
    pending = User(
        email="pending@kitcheniq.edu",
        name="Pending User",
        password_hash=OPERATOR_HASH,
        role="store_operator",
        status="pending"
    )
    disabled = User(
        email="disabled@kitcheniq.edu",
        name="Disabled User",
        password_hash=OPERATOR_HASH,
        role="store_operator",
        status="disabled"
    )

    db.add_all([admin, manager, operator, pending, disabled])
    db.commit()

    set_tenant(db, None)  # requests start unscoped, like production

    yield {
        "db": db,
        "admin": admin,
        "manager": manager,
        "operator": operator,
        "pending": pending,
        "disabled": disabled,
    }

    db.close()
    Base.metadata.drop_all(bind=engine)

class DummyRequest:
    def __init__(self, path="/test", method="GET"):
        self.url = type("URL", (), {"path": path})()
        self.method = method
        self.headers = {}
        self.client = type("Client", (), {"host": "127.0.0.1"})()

# ---------------------------------------------------------------------------
# Test Role-Based Authorization Guards
# ---------------------------------------------------------------------------

def test_store_operator_blocked_from_manager_endpoints(auth_db):
    """Store operator must receive 403 Forbidden on manager/admin-only endpoints."""
    req = DummyRequest(path="/api/v1/dashboard/overview")
    db = auth_db["db"]
    operator = auth_db["operator"]

    checker = require_roles(["administrator", "kitchen_manager"])
    with pytest.raises(HTTPException) as exc:
        checker(request=req, current_user=operator, db=db)
    assert exc.value.status_code == 403
    assert "Insufficient permissions" in exc.value.detail

def test_kitchen_manager_allowed_on_manager_endpoints(auth_db):
    """Kitchen manager must succeed on manager/admin endpoints."""
    req = DummyRequest(path="/api/v1/dashboard/overview")
    db = auth_db["db"]
    manager = auth_db["manager"]

    checker = require_roles(["administrator", "kitchen_manager"])
    res = checker(request=req, current_user=manager, db=db)
    assert res.id == manager.id

def test_store_operator_blocked_from_admin_endpoints(auth_db):
    """Store operator must receive 403 Forbidden on admin-only endpoints."""
    req = DummyRequest(path="/api/v1/admin/settings")
    db = auth_db["db"]
    operator = auth_db["operator"]

    checker = require_roles(["administrator"])
    with pytest.raises(HTTPException) as exc:
        checker(request=req, current_user=operator, db=db)
    assert exc.value.status_code == 403

def test_kitchen_manager_blocked_from_admin_endpoints(auth_db):
    """Kitchen manager must receive 403 Forbidden on admin-only endpoints."""
    req = DummyRequest(path="/api/v1/admin/settings")
    db = auth_db["db"]
    manager = auth_db["manager"]

    checker = require_roles(["administrator"])
    with pytest.raises(HTTPException) as exc:
        checker(request=req, current_user=manager, db=db)
    assert exc.value.status_code == 403

def test_administrator_allowed_on_all_endpoints(auth_db):
    """Administrator must have full access across all tiers."""
    req = DummyRequest(path="/api/v1/admin/settings")
    db = auth_db["db"]
    admin = auth_db["admin"]

    # All roles check
    all_checker = require_roles(["administrator", "kitchen_manager", "store_operator"])
    res1 = all_checker(request=req, current_user=admin, db=db)
    assert res1.id == admin.id

    # Manager + Admin check
    mgr_checker = require_roles(["administrator", "kitchen_manager"])
    res2 = mgr_checker(request=req, current_user=admin, db=db)
    assert res2.id == admin.id

    # Admin only check
    adm_checker = require_roles(["administrator"])
    res3 = adm_checker(request=req, current_user=admin, db=db)
    assert res3.id == admin.id

def test_all_roles_allowed_on_operational_endpoints(auth_db):
    """Store operator, kitchen manager, and admin are all allowed on core operations."""
    req = DummyRequest(path="/api/v1/fefo/issue")
    db = auth_db["db"]
    all_checker = require_roles(["administrator", "kitchen_manager", "store_operator"])

    for user in [auth_db["operator"], auth_db["manager"], auth_db["admin"]]:
        res = all_checker(request=req, current_user=user, db=db)
        assert res.id == user.id

