"""Call every GET endpoint against the full demo kitchen and fail on any server error.

Its main job is catching SQL that works on SQLite but breaks on Postgres (CI runs
this file on both), so it checks status codes, not response contents.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from backend.app.core.database import get_db
from backend.app.core.security import create_access_token
from backend.app.main import app
from backend.app.models import Item, Organization, PurchaseOrder, PurchaseOrderItem, User
from backend.app.services.seed_data import seed_database
from backend.tests.testdb import drop_schema, fresh_schema, make_test_engine

engine = make_test_engine()
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def _override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="module")
def demo():
    fresh_schema(engine)
    db = TestingSessionLocal()
    seed_database(db)
    org = db.query(Organization).filter(Organization.is_demo == True).one()  # noqa: E712
    admin = db.query(User).filter(User.organization_id == org.id, User.role == "administrator").first()
    item = db.query(Item).filter(Item.organization_id == org.id).first()
    # The demo has no purchase orders; add one so the PO export route has data.
    po = PurchaseOrder(organization_id=org.id, po_number="PO-SMOKE-1", supplier="Smoke Supplier", total_amount=100.0)
    po.items.append(PurchaseOrderItem(organization_id=org.id, item_id=item.id, suggested_quantity=10,
                                      ordered_quantity=10, unit=item.unit, unit_price=10.0, total_price=100.0))
    db.add(po)
    db.commit()
    ids = {"item_id": item.id, "po_id": po.id}
    headers = {"Authorization": "Bearer " + create_access_token(
        subject=admin.id, role=admin.role, email=admin.email, name=admin.name)}
    db.close()

    app.dependency_overrides[get_db] = _override_get_db
    yield TestClient(app), headers, ids
    app.dependency_overrides.clear()
    drop_schema(engine)


def _get_routes():
    paths = app.openapi()["paths"]
    return sorted(p for p, ops in paths.items() if "get" in ops)


@pytest.mark.parametrize("path", _get_routes())
def test_get_endpoint_has_no_server_error(demo, path):
    client, headers, ids = demo
    res = client.get(path.format(**ids), headers=headers)
    assert res.status_code < 500, f"{path} -> {res.status_code}: {res.text[:300]}"
    assert res.status_code not in (401, 403, 422), f"{path} -> {res.status_code}: {res.text[:300]}"
