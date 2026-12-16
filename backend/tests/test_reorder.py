import pytest
from datetime import date, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.app.core.database import Base
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.models.inventory import Item, Batch
from backend.app.services.reorder_engine import compute_purchase_suggestions

@pytest.fixture
def reorder_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    # Every row belongs to an organization; seed inside one.
    test_org = Organization(name="Test Kitchen")
    session.add(test_org)
    session.flush()
    set_tenant(session, test_org.id)

    # Item A: Low stock below reorder level (Usable: 10, Reorder: 50, Safety: 20)
    it_a = Item(
        name="Toor Dal",
        category="pulse",
        unit="kg",
        reorder_level=50.0,
        safety_stock=20.0,
        lead_time_days=2,
        preferred_supplier="Karnataka State Agro Corp",
        cost_per_unit=140.0,
        is_active=True
    )
    # Item B: Healthy stock above reorder level (Usable: 100, Reorder: 40)
    it_b = Item(
        name="Crystal Salt",
        category="spice",
        unit="kg",
        reorder_level=40.0,
        safety_stock=15.0,
        lead_time_days=2,
        preferred_supplier="Karnataka State Agro Corp",
        cost_per_unit=18.0,
        is_active=True
    )
    session.add_all([it_a, it_b])
    session.flush()

    today = date.today()
    b_a = Batch(
        batch_number="B-LOW",
        item_id=it_a.id,
        quantity=10.0,
        initial_quantity=50.0,
        received_date=today - timedelta(days=10),
        expiry_date=today + timedelta(days=60),
        status="active",
        cost_per_unit=140.0
    )
    b_b = Batch(
        batch_number="B-HIGH",
        item_id=it_b.id,
        quantity=100.0,
        initial_quantity=100.0,
        received_date=today - timedelta(days=5),
        expiry_date=today + timedelta(days=180),
        status="active",
        cost_per_unit=18.0
    )
    session.add_all([b_a, b_b])
    session.commit()

    yield session
    session.close()

def test_purchase_suggestions_formula(reorder_db):
    suggestions = compute_purchase_suggestions(reorder_db)
    assert len(suggestions) > 0

    # Supplier grouping check
    agro_group = next((g for g in suggestions if g.supplier == "Karnataka State Agro Corp"), None)
    assert agro_group is not None

    # Item A should be suggested because usable stock (10) < reorder_level (50)
    item_names = [si.item_name for si in agro_group.items]
    assert "Toor Dal" in item_names
    assert "Crystal Salt" not in item_names  # healthy stock not suggested

    toor_suggestion = next(si for si in agro_group.items if si.item_name == "Toor Dal")
    assert toor_suggestion.suggested_order_quantity > 0
    assert toor_suggestion.current_usable_stock == 10.0
