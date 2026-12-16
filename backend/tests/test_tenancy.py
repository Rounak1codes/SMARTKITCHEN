"""Multi-tenant isolation, tested through real HTTP requests.

Two organizations share one database. Each request gets its own session, exactly
as in production, so these tests exercise the real scoping path:
token -> get_current_user -> set_tenant -> scoped queries.
"""
import re
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import backend.app.models  # noqa: F401
from backend.app.core.database import Base, get_db
from backend.app.core.security import create_access_token, get_password_hash
from backend.app.main import app
from backend.app.models import Batch, Item, Organization, StockTransaction, SystemAlert, User

engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def _override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


def _seed_org(db, name, is_demo=False):
    org = Organization(name=name, is_demo=is_demo)
    db.add(org)
    db.flush()
    admin = User(organization_id=org.id, name=f"{name} Admin", email=f"admin@{name.lower().replace(' ', '')}.test",
                 password_hash=get_password_hash("Password!2026x"), role="administrator", status="active")
    item = Item(organization_id=org.id, name="Rice", category="grain", unit="kg", reorder_level=10)
    db.add_all([admin, item])
    db.flush()
    today = date.today()
    db.add(Batch(organization_id=org.id, item_id=item.id, batch_number=f"{name}-B1", quantity=40,
                 initial_quantity=40, received_date=today, expiry_date=today + timedelta(days=30)))
    for d in range(30):  # enough history for a forecast
        db.add(StockTransaction(organization_id=org.id, item_id=item.id, transaction_type="issue_fefo",
                                quantity=5 + d % 3, transaction_date=today - timedelta(days=30 - d)))
    db.add(SystemAlert(organization_id=org.id, alert_type="low_stock", severity="warning",
                       title="Low", message="Low stock", is_read=False))
    db.commit()
    return {"org_id": org.id, "admin_email": admin.email, "item_id": item.id,
            "headers": {"Authorization": "Bearer " + create_access_token(
                subject=admin.id, role=admin.role, email=admin.email, name=admin.name)}}


@pytest.fixture
def two_orgs():
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = _override_get_db
    db = TestingSessionLocal()
    a = _seed_org(db, "Alpha Mess")
    b = _seed_org(db, "Beta Canteen")
    db.close()
    yield TestClient(app), a, b
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def _unscoped():
    return TestingSessionLocal()


def test_list_shows_only_own_items(two_orgs):
    client, a, b = two_orgs
    res = client.get("/api/v1/items", headers=a["headers"])
    assert res.status_code == 200
    ids = {row["id"] for row in res.json()}
    assert a["item_id"] in ids and b["item_id"] not in ids


def test_cannot_read_update_or_delete_other_orgs_item(two_orgs):
    client, a, b = two_orgs
    assert client.get(f"/api/v1/items/{b['item_id']}", headers=a["headers"]).status_code == 404
    assert client.put(f"/api/v1/items/{b['item_id']}", json={"name": "Hacked"}, headers=a["headers"]).status_code == 404
    assert client.delete(f"/api/v1/items/{b['item_id']}", headers=a["headers"]).status_code == 404
    db = _unscoped()
    item = db.get(Item, b["item_id"])
    assert item.name == "Rice" and item.is_active
    db.close()


def test_same_item_name_allowed_in_each_org(two_orgs):
    client, a, b = two_orgs
    body = {"name": "Toor Dal", "category": "pulse", "unit": "kg"}
    assert client.post("/api/v1/items", json=body, headers=a["headers"]).status_code == 200
    assert client.post("/api/v1/items", json=body, headers=b["headers"]).status_code == 200
    db = _unscoped()
    rows = db.query(Item).filter(Item.name == "Toor Dal").all()
    assert {r.organization_id for r in rows} == {a["org_id"], b["org_id"]}
    db.close()


def test_bulk_mark_all_read_stays_in_org(two_orgs):
    client, a, b = two_orgs
    assert client.post("/api/v1/alerts/mark-all-read", headers=a["headers"]).status_code == 200
    db = _unscoped()
    assert db.query(SystemAlert).filter(SystemAlert.organization_id == b["org_id"], SystemAlert.is_read == False).count() == 1  # noqa: E712
    db.close()


def test_forecast_cache_does_not_leak_across_orgs(two_orgs):
    client, a, b = two_orgs
    # B computes (and caches) its own forecast first
    assert client.get(f"/api/v1/forecasts/item/{b['item_id']}", headers=b["headers"]).status_code == 200
    # A asking for B's item id must not get the cached result
    assert client.get(f"/api/v1/forecasts/item/{b['item_id']}", headers=a["headers"]).status_code == 404


def test_users_list_scoped(two_orgs):
    client, a, b = two_orgs
    res = client.get("/api/v1/admin/users", headers=a["headers"])
    assert res.status_code == 200
    assert {u["email"] for u in res.json()} == {a["admin_email"]}


def test_new_rows_are_stamped_with_callers_org(two_orgs):
    client, a, b = two_orgs
    res = client.post("/api/v1/admin/invites", json={"role": "store_operator", "expires_in_days": 3}, headers=a["headers"])
    assert res.status_code == 200
    db = _unscoped()
    from backend.app.models import InviteCode
    assert db.query(InviteCode).one().organization_id == a["org_id"]
    db.close()


def test_reset_demo_data_refused_outside_demo_org(two_orgs):
    client, a, b = two_orgs
    res = client.post("/api/v1/admin/reset-demo-data", headers=a["headers"])
    assert res.status_code == 403
    db = _unscoped()
    assert db.query(Item).filter(Item.organization_id == b["org_id"]).count() == 1
    db.close()


def test_me_reports_organization(two_orgs):
    client, a, b = two_orgs
    res = client.get("/api/v1/auth/me", headers=a["headers"])
    assert res.json()["organization_name"] == "Alpha Mess"


def test_inactive_organization_locked_out(two_orgs):
    client, a, b = two_orgs
    db = _unscoped()
    db.get(Organization, a["org_id"]).is_active = False
    db.commit()
    db.close()
    assert client.get("/api/v1/items", headers=a["headers"]).status_code == 401
    assert client.get("/api/v1/items", headers=b["headers"]).status_code == 200


# Endpoints that are meant to work without a login.
_PUBLIC = {
    ("POST", "/api/v1/auth/signup"), ("POST", "/api/v1/auth/login"), ("POST", "/api/v1/auth/logout"),
    ("POST", "/api/v1/auth/forgot-password"), ("POST", "/api/v1/auth/reset-password"),
    ("POST", "/api/v1/auth/verify-2fa"), ("GET", "/api"), ("GET", "/api/health"),
}


def test_every_other_api_route_requires_login(two_orgs):
    """Tenant scoping starts at login, so an unauthenticated route would see every
    organization's data. Fail loudly if one is ever added."""
    client, _, _ = two_orgs
    checked, open_routes = 0, []
    # The OpenAPI schema lists every API route, however routers are nested.
    for route_path, operations in app.openapi()["paths"].items():
        if not route_path.startswith("/api"):
            continue
        path = re.sub(r"\{[^}]+\}", "1", route_path)
        for method in (m.upper() for m in operations):
            if (method, route_path) in _PUBLIC:
                continue
            checked += 1
            res = client.request(method, path)
            if res.status_code != 401:
                open_routes.append(f"{method} {route_path} -> {res.status_code}")
    assert checked > 40
    assert open_routes == []
