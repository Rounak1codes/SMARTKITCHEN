import pytest
from datetime import date, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.app.core.database import Base
from backend.app.core.tenancy import set_tenant
from backend.app.models.organization import Organization
from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.services.fefo_engine import issue_stock_fefo, get_fefo_allocations, FEFOException

@pytest.fixture
def db_session():
    # In-memory SQLite for test isolation
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    # Every row belongs to an organization; seed inside one.
    test_org = Organization(name="Test Kitchen")
    session.add(test_org)
    session.flush()
    set_tenant(session, test_org.id)
    
    # Create test item
    item = Item(
        name="Test Basmati Rice",
        category="grain",
        unit="kg",
        reorder_level=50.0,
        safety_stock=20.0,
        cost_per_unit=80.0
    )
    session.add(item)
    session.commit()
    
    yield session
    session.close()

def test_fefo_single_batch_deduction(db_session):
    today = date.today()
    item = db_session.query(Item).first()

    batch = Batch(
        batch_number="B-001",
        item_id=item.id,
        quantity=50.0,
        initial_quantity=50.0,
        received_date=today - timedelta(days=5),
        expiry_date=today + timedelta(days=20),
        status="active",
        cost_per_unit=80.0
    )
    db_session.add(batch)
    db_session.commit()

    res = issue_stock_fefo(db_session, item.id, 20.0, as_of_date=today)
    assert res.success is True
    assert res.issued_quantity == 20.0
    assert res.shortfall == 0.0
    assert len(res.allocations) == 1
    assert res.allocations[0].batch_number == "B-001"
    assert res.allocations[0].deducted_quantity == 20.0

    # Verify db batch updated
    db_batch = db_session.query(Batch).filter(Batch.id == batch.id).first()
    assert db_batch.quantity == 30.0
    assert db_batch.status == "active"

def test_fefo_multi_batch_split_prioritizes_earliest_expiry(db_session):
    today = date.today()
    item = db_session.query(Item).first()

    # Batch 1: Expires in 3 days (15 kg)
    b1 = Batch(
        batch_number="B-EARLY",
        item_id=item.id,
        quantity=15.0,
        initial_quantity=15.0,
        received_date=today - timedelta(days=10),
        expiry_date=today + timedelta(days=3),
        status="active",
        cost_per_unit=80.0
    )
    # Batch 2: Expires in 30 days (40 kg)
    b2 = Batch(
        batch_number="B-LATER",
        item_id=item.id,
        quantity=40.0,
        initial_quantity=40.0,
        received_date=today - timedelta(days=2),
        expiry_date=today + timedelta(days=30),
        status="active",
        cost_per_unit=80.0
    )
    db_session.add_all([b1, b2])
    db_session.commit()

    # Request 25 kg -> should take 15 kg from B-EARLY and 10 kg from B-LATER
    res = issue_stock_fefo(db_session, item.id, 25.0, as_of_date=today)
    assert res.success is True
    assert res.issued_quantity == 25.0
    assert len(res.allocations) == 2

    # Earliest batch must be first allocation
    assert res.allocations[0].batch_number == "B-EARLY"
    assert res.allocations[0].deducted_quantity == 15.0
    assert res.allocations[0].remaining_in_batch == 0.0

    # Second batch must be second allocation
    assert res.allocations[1].batch_number == "B-LATER"
    assert res.allocations[1].deducted_quantity == 10.0
    assert res.allocations[1].remaining_in_batch == 30.0

    # Verify batch statuses in DB
    db_session.refresh(b1)
    db_session.refresh(b2)
    assert b1.quantity == 0.0
    assert b1.status == "exhausted"
    assert b2.quantity == 30.0

def test_fefo_skips_expired_batches(db_session):
    today = date.today()
    item = db_session.query(Item).first()

    # Batch Expired yesterday (10 kg)
    b_expired = Batch(
        batch_number="B-EXPIRED",
        item_id=item.id,
        quantity=10.0,
        initial_quantity=10.0,
        received_date=today - timedelta(days=30),
        expiry_date=today - timedelta(days=1),  # Expired!
        status="active",
        cost_per_unit=80.0
    )
    # Batch Valid (20 kg)
    b_valid = Batch(
        batch_number="B-VALID",
        item_id=item.id,
        quantity=20.0,
        initial_quantity=20.0,
        received_date=today - timedelta(days=1),
        expiry_date=today + timedelta(days=15),
        status="active",
        cost_per_unit=80.0
    )
    db_session.add_all([b_expired, b_valid])
    db_session.commit()

    # Issue 15 kg -> must NOT touch expired batch
    res = issue_stock_fefo(db_session, item.id, 15.0, as_of_date=today)
    assert res.success is True
    assert len(res.allocations) == 1
    assert res.allocations[0].batch_number == "B-VALID"
    assert res.allocations[0].deducted_quantity == 15.0

    # Expired batch quantity untouched
    db_session.refresh(b_expired)
    assert b_expired.quantity == 10.0

def test_fefo_insufficient_stock(db_session):
    today = date.today()
    item = db_session.query(Item).first()

    # Batch with only 10 kg
    b = Batch(
        batch_number="B-SMALL",
        item_id=item.id,
        quantity=10.0,
        initial_quantity=10.0,
        received_date=today,
        expiry_date=today + timedelta(days=10),
        status="active",
        cost_per_unit=80.0
    )
    db_session.add(b)
    db_session.commit()

    # Request 25 kg -> should allocate 10 kg and record 15 kg shortfall
    res = issue_stock_fefo(db_session, item.id, 25.0, as_of_date=today)
    assert res.success is False
    assert res.issued_quantity == 10.0
    assert res.shortfall == 15.0
    assert "Shortfall of 15.0 kg encountered" in res.explanation
