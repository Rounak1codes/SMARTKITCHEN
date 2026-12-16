import random
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from typing import Optional
from backend.app.core.database import SessionLocal
from backend.app.core.security import get_password_hash
from backend.app.core.tenancy import get_tenant, set_tenant
from backend.app.models.organization import Organization
from backend.app.models.user import User
from backend.app.models.invite_code import InviteCode
from backend.app.models.forecast import ForecastRun, ItemForecast
from backend.app.models.purchase_order import PurchaseOrder, PurchaseOrderItem
from backend.app.models.inventory import Item, Batch
from backend.app.models.transaction import StockTransaction
from backend.app.models.menu import Recipe, RecipeIngredient, MenuPlan
from backend.app.models.alert import SystemAlert
from backend.app.models.settings import SystemSetting
from backend.app.services.expiry_scheduler import scan_and_generate_alerts

# Suppliers
SUPPLIERS = [
    "Karnataka State Agro Corp",
    "KMF Nandini Dairy Federation",
    "Deccan Spices & Grains Trading",
    "Hoysala Fresh Farms & Produce",
    "Heritage Oil & Provisions",
    "Bangalore Wholesale Mandi",
]

# 60 Institutional Kitchen Items across Indian Kitchen Categories
ITEMS_CATALOG = [
    # Grains & Staples (10)
    ("Sona Masoori Rice", "GRAIN-01", "grain", "kg", 200.0, 80.0, 3, "Karnataka State Agro Corp", "Dry Store A - Bay 1", 52.0, 180),
    ("Basmati Rice", "GRAIN-02", "grain", "kg", 80.0, 30.0, 3, "Karnataka State Agro Corp", "Dry Store A - Bay 1", 85.0, 180),
    ("Whole Wheat Flour (Atta)", "GRAIN-03", "grain", "kg", 180.0, 70.0, 2, "Karnataka State Agro Corp", "Dry Store A - Bay 2", 38.0, 90),
    ("Maida (Refined Flour)", "GRAIN-04", "grain", "kg", 50.0, 20.0, 2, "Karnataka State Agro Corp", "Dry Store A - Bay 2", 42.0, 90),
    ("Sooji / Rava (Semolina)", "GRAIN-05", "grain", "kg", 60.0, 25.0, 2, "Karnataka State Agro Corp", "Dry Store A - Bay 3", 46.0, 90),
    ("Poha (Flattened Rice)", "GRAIN-06", "grain", "kg", 50.0, 20.0, 2, "Karnataka State Agro Corp", "Dry Store A - Bay 3", 44.0, 90),
    ("Rice Flour", "GRAIN-07", "grain", "kg", 40.0, 15.0, 2, "Karnataka State Agro Corp", "Dry Store A - Bay 3", 45.0, 90),
    ("Vermicelli (Seviyan)", "GRAIN-08", "grain", "kg", 30.0, 10.0, 2, "Bangalore Wholesale Mandi", "Dry Store A - Bay 4", 55.0, 120),
    ("Ragi Flour (Finger Millet)", "GRAIN-09", "grain", "kg", 40.0, 15.0, 3, "Karnataka State Agro Corp", "Dry Store A - Bay 4", 48.0, 90),
    ("Rolled Oats", "GRAIN-10", "grain", "kg", 25.0, 10.0, 3, "Bangalore Wholesale Mandi", "Dry Store A - Bay 4", 95.0, 180),

    # Pulses & Legumes (10)
    ("Toor Dal (Pigeon Pea)", "PULSE-01", "pulse", "kg", 120.0, 50.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 1", 145.0, 180),
    ("Moong Dal (Yellow Split)", "PULSE-02", "pulse", "kg", 80.0, 35.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 1", 115.0, 180),
    ("Chana Dal (Bengal Gram)", "PULSE-03", "pulse", "kg", 90.0, 40.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 2", 88.0, 180),
    ("Urad Dal (Black Gram)", "PULSE-04", "pulse", "kg", 75.0, 30.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 2", 125.0, 180),
    ("Masoor Dal (Red Lentil)", "PULSE-05", "pulse", "kg", 60.0, 25.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 3", 92.0, 180),
    ("Kabuli Chana (Chickpeas)", "PULSE-06", "pulse", "kg", 70.0, 30.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 3", 110.0, 180),
    ("Kala Chana (Brown Chickpeas)", "PULSE-07", "pulse", "kg", 50.0, 20.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 4", 82.0, 180),
    ("Rajma (Red Kidney Beans)", "PULSE-08", "pulse", "kg", 60.0, 25.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 4", 135.0, 180),
    ("Green Moong Whole", "PULSE-09", "pulse", "kg", 40.0, 15.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 5", 105.0, 180),
    ("White Peas (Vatana)", "PULSE-10", "pulse", "kg", 35.0, 15.0, 3, "Deccan Spices & Grains Trading", "Dry Store B - Rack 5", 75.0, 180),

    # Dairy & Perishables (8)
    ("Pasteurized Cow Milk", "DAIRY-01", "dairy", "L", 120.0, 40.0, 1, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf A", 54.0, 3),
    ("Fresh Curd / Yogurt", "DAIRY-02", "dairy", "kg", 80.0, 30.0, 1, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf B", 62.0, 4),
    ("Fresh Malai Paneer", "DAIRY-03", "dairy", "kg", 45.0, 15.0, 1, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf C", 380.0, 5),
    ("Cooking Butter", "DAIRY-04", "dairy", "kg", 20.0, 8.0, 2, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf D", 460.0, 45),
    ("Pure Desi Ghee", "DAIRY-05", "dairy", "kg", 25.0, 10.0, 3, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf D", 580.0, 120),
    ("Fresh Cream", "DAIRY-06", "dairy", "L", 15.0, 5.0, 1, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf C", 210.0, 10),
    ("Cheese Blocks", "DAIRY-07", "dairy", "kg", 12.0, 4.0, 2, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf D", 450.0, 60),
    ("Buttermilk", "DAIRY-08", "dairy", "L", 50.0, 20.0, 1, "KMF Nandini Dairy Federation", "Dairy Chiller - Shelf A", 28.0, 3),

    # Vegetables & Fresh Produce (12)
    ("Potatoes (Jyoti)", "VEG-01", "vegetable", "kg", 150.0, 50.0, 2, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 1", 32.0, 15),
    ("Red Onions", "VEG-02", "vegetable", "kg", 160.0, 60.0, 2, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 2", 38.0, 20),
    ("Hybrid Tomatoes", "VEG-03", "vegetable", "kg", 110.0, 40.0, 1, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 3", 28.0, 6),
    ("Green Chilies", "VEG-04", "vegetable", "kg", 15.0, 5.0, 1, "Hoysala Fresh Farms & Produce", "Veg Rack 1", 65.0, 7),
    ("Fresh Ginger", "VEG-05", "vegetable", "kg", 20.0, 8.0, 2, "Hoysala Fresh Farms & Produce", "Veg Rack 1", 120.0, 14),
    ("Garlic Cloves (Peeled)", "VEG-06", "vegetable", "kg", 25.0, 10.0, 2, "Hoysala Fresh Farms & Produce", "Veg Rack 2", 180.0, 20),
    ("Fresh Coriander Leaves", "VEG-07", "vegetable", "kg", 12.0, 4.0, 1, "Hoysala Fresh Farms & Produce", "Veg Rack 3", 45.0, 4),
    ("Curry Leaves", "VEG-08", "vegetable", "kg", 6.0, 2.0, 1, "Hoysala Fresh Farms & Produce", "Veg Rack 3", 50.0, 5),
    ("Green Cabbage", "VEG-09", "vegetable", "kg", 60.0, 20.0, 2, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 4", 26.0, 10),
    ("Carrots (Orange)", "VEG-10", "vegetable", "kg", 50.0, 20.0, 2, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 4", 42.0, 10),
    ("French Beans", "VEG-11", "vegetable", "kg", 40.0, 15.0, 1, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 5", 58.0, 6),
    ("Green Cauliflower", "VEG-12", "vegetable", "kg", 45.0, 15.0, 1, "Hoysala Fresh Farms & Produce", "Veg Cold Bin 5", 35.0, 7),

    # Oils & Fats (5)
    ("Refined Sunflower Oil", "OIL-01", "oil", "L", 120.0, 45.0, 3, "Heritage Oil & Provisions", "Oil Storage Bay 1", 118.0, 180),
    ("Mustard Oil", "OIL-02", "oil", "L", 50.0, 20.0, 3, "Heritage Oil & Provisions", "Oil Storage Bay 1", 145.0, 180),
    ("Refined Groundnut Oil", "OIL-03", "oil", "L", 40.0, 15.0, 3, "Heritage Oil & Provisions", "Oil Storage Bay 2", 165.0, 180),
    ("Coconut Oil (Cooking)", "OIL-04", "oil", "L", 25.0, 10.0, 3, "Heritage Oil & Provisions", "Oil Storage Bay 2", 210.0, 180),
    ("Vanaspati (Hydrogenated)", "OIL-05", "oil", "kg", 20.0, 8.0, 3, "Heritage Oil & Provisions", "Oil Storage Bay 3", 102.0, 180),

    # Spices & Seasonings (10)
    ("Iodized Crystal Salt", "SPICE-01", "spice", "kg", 100.0, 40.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 1", 18.0, 365),
    ("Turmeric Powder (Haldi)", "SPICE-02", "spice", "kg", 30.0, 10.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 1", 160.0, 365),
    ("Kashmiri Red Chili Powder", "SPICE-03", "spice", "kg", 35.0, 12.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 1", 240.0, 240),
    ("Coriander Powder (Dhania)", "SPICE-04", "spice", "kg", 30.0, 10.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 2", 150.0, 240),
    ("Cumin Seeds (Jeera)", "SPICE-05", "spice", "kg", 25.0, 8.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 2", 340.0, 365),
    ("Mustard Seeds (Rai)", "SPICE-06", "spice", "kg", 20.0, 8.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 2", 95.0, 365),
    ("Garam Masala Powder", "SPICE-07", "spice", "kg", 20.0, 6.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 3", 380.0, 240),
    ("Sambhar Powder", "SPICE-08", "spice", "kg", 30.0, 10.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 3", 260.0, 240),
    ("Rasam Powder", "SPICE-09", "spice", "kg", 20.0, 8.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 3", 250.0, 240),
    ("Black Pepper Whole", "SPICE-10", "spice", "kg", 15.0, 5.0, 3, "Deccan Spices & Grains Trading", "Spice Rack Row 4", 580.0, 365),

    # Beverages & Sweeteners (5)
    ("Refined Sugar", "BEV-01", "condiment", "kg", 150.0, 50.0, 3, "Bangalore Wholesale Mandi", "Pantry Bay 1", 44.0, 365),
    ("Tea Leaves (CTC Premium)", "BEV-02", "beverage", "kg", 40.0, 15.0, 3, "Bangalore Wholesale Mandi", "Pantry Bay 1", 280.0, 240),
    ("Filter Coffee Powder", "BEV-03", "beverage", "kg", 25.0, 10.0, 3, "Bangalore Wholesale Mandi", "Pantry Bay 2", 420.0, 180),
    ("Tamarind Paste / Pulp", "BEV-04", "condiment", "kg", 30.0, 10.0, 3, "Bangalore Wholesale Mandi", "Pantry Bay 2", 140.0, 180),
    ("Jaggery (Gur) Cubes", "BEV-05", "condiment", "kg", 35.0, 12.0, 3, "Bangalore Wholesale Mandi", "Pantry Bay 2", 65.0, 180),
]

# Recipes and ingredients per diner
RECIPES_DATA = [
    {
        "name": "Dal Tadka & Steamed Rice",
        "category": "lunch",
        "description": "Slow-cooked Toor Dal tempered with cumin, garlic and ghee, served with Sona Masoori Rice",
        "ingredients": [
            ("Sona Masoori Rice", 0.12),
            ("Toor Dal (Pigeon Pea)", 0.045),
            ("Red Onions", 0.025),
            ("Hybrid Tomatoes", 0.025),
            ("Pure Desi Ghee", 0.008),
            ("Cumin Seeds (Jeera)", 0.002),
            ("Turmeric Powder (Haldi)", 0.0015),
            ("Iodized Crystal Salt", 0.006),
        ]
    },
    {
        "name": "Paneer Butter Masala & Phulkas",
        "category": "dinner",
        "description": "Rich tomato butter gravy with fresh paneer cubes and whole wheat flatbreads",
        "ingredients": [
            ("Whole Wheat Flour (Atta)", 0.11),
            ("Fresh Malai Paneer", 0.08),
            ("Hybrid Tomatoes", 0.06),
            ("Red Onions", 0.035),
            ("Cooking Butter", 0.012),
            ("Fresh Cream", 0.01),
            ("Refined Sunflower Oil", 0.008),
            ("Garam Masala Powder", 0.003),
            ("Kashmiri Red Chili Powder", 0.003),
            ("Iodized Crystal Salt", 0.006),
        ]
    },
    {
        "name": "Traditional Idli & Sambar",
        "category": "breakfast",
        "description": "Steamed fermented rice cakes with lentil vegetable sambar",
        "ingredients": [
            ("Rice Flour", 0.08),
            ("Urad Dal (Black Gram)", 0.035),
            ("Toor Dal (Pigeon Pea)", 0.03),
            ("Hybrid Tomatoes", 0.02),
            ("Sambhar Powder", 0.004),
            ("Curry Leaves", 0.001),
            ("Mustard Seeds (Rai)", 0.0015),
            ("Iodized Crystal Salt", 0.005),
        ]
    },
    {
        "name": "Vegetable Pulao & Raita",
        "category": "lunch",
        "description": "Fragrant basmati rice cooked with mixed vegetables, served with chilled seasoned curd",
        "ingredients": [
            ("Basmati Rice", 0.10),
            ("Potatoes (Jyoti)", 0.03),
            ("Carrots (Orange)", 0.025),
            ("French Beans", 0.02),
            ("Fresh Curd / Yogurt", 0.07),
            ("Refined Sunflower Oil", 0.012),
            ("Garam Masala Powder", 0.0025),
            ("Iodized Crystal Salt", 0.006),
        ]
    },
    {
        "name": "Chole Masala & Poori",
        "category": "lunch",
        "description": "Spiced Punjabi Kabuli Chana with fried whole wheat puffed bread",
        "ingredients": [
            ("Kabuli Chana (Chickpeas)", 0.065),
            ("Whole Wheat Flour (Atta)", 0.10),
            ("Refined Sunflower Oil", 0.025),
            ("Red Onions", 0.03),
            ("Hybrid Tomatoes", 0.03),
            ("Ginger Garlic Paste", 0.005),
            ("Garam Masala Powder", 0.003),
            ("Iodized Crystal Salt", 0.006),
        ]
    },
    {
        "name": "Evening Masala Chai & Poha",
        "category": "snacks",
        "description": "Tempered flattened rice with turmeric and onions, accompanied by hot spiced milk tea",
        "ingredients": [
            ("Poha (Flattened Rice)", 0.06),
            ("Potatoes (Jyoti)", 0.02),
            ("Red Onions", 0.02),
            ("Pasteurized Cow Milk", 0.08),
            ("Tea Leaves (CTC Premium)", 0.006),
            ("Refined Sugar", 0.015),
            ("Mustard Seeds (Rai)", 0.0015),
            ("Turmeric Powder (Haldi)", 0.001),
            ("Refined Sunflower Oil", 0.008),
        ]
    }
]

# Children before parents, so foreign keys hold while deleting.
_TENANT_MODELS_DELETE_ORDER = [
    ItemForecast, ForecastRun, PurchaseOrderItem, PurchaseOrder, MenuPlan, RecipeIngredient,
    Recipe, SystemAlert, StockTransaction, Batch, Item, SystemSetting, InviteCode, User,
]


def clear_organization_data(db: Session, organization_id: int) -> None:
    """Delete every row that belongs to one organization (the organization itself stays)."""
    for model in _TENANT_MODELS_DELETE_ORDER:
        db.query(model).filter(model.organization_id == organization_id).delete(synchronize_session=False)
    db.commit()


def seed_database(db: Session, organization: Optional[Organization] = None) -> Organization:
    """
    Fill one organization with the demo kitchen: users, 60+ catalog items, batches with
    varied expiries, recipes, menu plans and 180 days of transactions.
    Creates a new "Demo Kitchen" organization when none is given.
    """
    if organization is None:
        organization = Organization(name="Demo Kitchen", is_demo=True)
        db.add(organization)
        db.commit()
    previous_tenant = get_tenant(db)
    set_tenant(db, organization.id)
    try:
        _seed_demo_rows(db)
    finally:
        set_tenant(db, previous_tenant)
    return organization


def _seed_demo_rows(db: Session) -> None:
    print("Seeding demo user accounts...")
    users = [
        User(
            email="admin@kitcheniq.edu",
            name="Demo Administrator",
            hashed_password=get_password_hash("admin123"),
            role="admin",
            is_active=True
        ),
        User(
            email="manager@kitcheniq.edu",
            name="Demo Kitchen Manager",
            hashed_password=get_password_hash("manager123"),
            role="kitchen_manager",
            is_active=True
        ),
        User(
            email="staff@kitcheniq.edu",
            name="Demo Store Staff",
            hashed_password=get_password_hash("staff123"),
            role="store_staff",
            is_active=True
        )
    ]
    db.add_all(users)
    db.commit()

    print("Seeding 60+ Indian institutional kitchen items...")
    items_map = {}
    for (name, code, cat, unit, reorder, safety, lead, supp, loc, cost, shelf) in ITEMS_CATALOG:
        item = Item(
            name=name,
            code=code,
            category=cat,
            unit=unit,
            reorder_level=reorder,
            safety_stock=safety,
            lead_time_days=lead,
            preferred_supplier=supp,
            storage_location=loc,
            cost_per_unit=cost,
            shelf_life_days=shelf,
            is_active=True
        )
        db.add(item)
        db.flush()
        items_map[name] = item

    print("Seeding active inventory batches with diverse expiry windows...")
    today = date.today()
    batch_counter = 1001

    for i, (name, item) in enumerate(items_map.items()):
        # Decide batch profiles: some high turnover, some urgent, some safe
        shelf = item.shelf_life_days
        is_low = (i % 6 == 0)
        
        # Batch 1: Earlier expiry batch (e.g. 2-6 days left, ideal for FEFO test!)
        b1_days_left = max(2, min(shelf // 3, 5))
        b1_qty = round(item.reorder_level * (0.3 if is_low else 0.7), 1)
        b1_received = today - timedelta(days=shelf - b1_days_left)
        b1_expiry = today + timedelta(days=b1_days_left)

        b1 = Batch(
            batch_number=f"B-{batch_counter}",
            item_id=item.id,
            quantity=b1_qty,
            initial_quantity=b1_qty * 1.5,
            received_date=b1_received,
            expiry_date=b1_expiry,
            supplier=item.preferred_supplier,
            cost_per_unit=item.cost_per_unit,
            storage_location=item.storage_location,
            status="active"
        )
        db.add(b1)
        batch_counter += 1

        # Batch 2: Fresh batch (longer expiry, 15 - 90 days left)
        b2_days_left = max(12, int(shelf * 0.8))
        b2_qty = round(item.reorder_level * (0.4 if is_low else 1.2), 1)
        b2_received = today - timedelta(days=3)
        b2_expiry = today + timedelta(days=b2_days_left)

        b2 = Batch(
            batch_number=f"B-{batch_counter}",
            item_id=item.id,
            quantity=b2_qty,
            initial_quantity=b2_qty,
            received_date=b2_received,
            expiry_date=b2_expiry,
            supplier=item.preferred_supplier,
            cost_per_unit=item.cost_per_unit,
            storage_location=item.storage_location,
            status="active"
        )
        db.add(b2)
        batch_counter += 1

    db.commit()

    print("Seeding institutional recipes...")
    recipes_map = {}
    for r_data in RECIPES_DATA:
        recipe = Recipe(
            name=r_data["name"],
            category=r_data["category"],
            description=r_data["description"]
        )
        db.add(recipe)
        db.flush()
        recipes_map[recipe.name] = recipe

        for ing_name, qty_per_diner in r_data["ingredients"]:
            if ing_name in items_map:
                it = items_map[ing_name]
                ri = RecipeIngredient(
                    recipe_id=recipe.id,
                    item_id=it.id,
                    quantity_per_diner=qty_per_diner
                )
                db.add(ri)
    db.commit()

    print("Seeding weekly menu plan...")
    meal_sequence = [
        ("Traditional Idli & Sambar", "breakfast", 480),
        ("Dal Tadka & Steamed Rice", "lunch", 500),
        ("Evening Masala Chai & Poha", "snacks", 380),
        ("Paneer Butter Masala & Phulkas", "dinner", 490),
    ]

    for day_offset in range(0, 14):  # current week + next week
        plan_day = today + timedelta(days=day_offset)
        for r_name, meal_t, base_diners in meal_sequence:
            is_weekend = plan_day.weekday() in [5, 6]
            actual_diners = int(base_diners * (0.75 if is_weekend else 1.0))
            if r_name in recipes_map:
                mp = MenuPlan(
                    plan_date=plan_day,
                    meal_type=meal_t,
                    recipe_id=recipes_map[r_name].id,
                    planned_diners=actual_diners,
                    notes=f"Planned institutional meal ({'Weekend' if is_weekend else 'Weekday'})"
                )
                db.add(mp)
    db.commit()

    print("Seeding 180 days of realistic consumption & wastage transactions...")
    random.seed(42)
    start_date = today - timedelta(days=180)
    
    # Generate historical daily consumption for the core items
    for day_i in range(180):
        curr_d = start_date + timedelta(days=day_i)
        dow = curr_d.weekday()
        is_wknd = dow in [5, 6]
        diner_count = random.randint(340, 390) if is_wknd else random.randint(470, 520)

        # Generate daily consumption across major staple items
        for it_name in ["Sona Masoori Rice", "Whole Wheat Flour (Atta)", "Toor Dal (Pigeon Pea)",
                        "Pasteurized Cow Milk", "Hybrid Tomatoes", "Red Onions", "Refined Sunflower Oil",
                        "Potatoes (Jyoti)", "Fresh Malai Paneer", "Refined Sugar", "Tea Leaves (CTC Premium)"]:
            if it_name in items_map:
                item = items_map[it_name]
                base_qty = (item.reorder_level / 4.0) * (0.75 if is_wknd else 1.08)
                noise = random.uniform(0.9, 1.12)
                daily_consumed = round(base_qty * noise, 2)
                
                tx = StockTransaction(
                    transaction_type="issue_fefo",
                    item_id=item.id,
                    quantity=daily_consumed,
                    unit_cost=item.cost_per_unit,
                    total_cost=round(daily_consumed * item.cost_per_unit, 2),
                    meal_type=random.choice(["lunch", "dinner", "breakfast"]),
                    diners_count=diner_count,
                    action_notes="Historical FEFO meal consumption",
                    created_by="Staff Ledger",
                    transaction_date=curr_d
                )
                db.add(tx)

        # Occasional historical wastage (realistic causes)
        if day_i % 4 == 0:
            waste_item = random.choice([
                items_map["Hybrid Tomatoes"], items_map["Pasteurized Cow Milk"],
                items_map["Potatoes (Jyoti)"], items_map["Fresh Coriander Leaves"],
                items_map["Green Cabbage"], items_map["Fresh Malai Paneer"]
            ])
            waste_reason = random.choice(["expired", "spoiled", "over_prepared", "damaged", "handling_loss"])
            waste_qty = round(random.uniform(1.5, 6.0), 1)
            
            w_tx = StockTransaction(
                transaction_type="waste",
                item_id=waste_item.id,
                quantity=waste_qty,
                unit_cost=waste_item.cost_per_unit,
                total_cost=round(waste_qty * waste_item.cost_per_unit, 2),
                wastage_reason=waste_reason,
                action_notes=f"Recorded during kitchen audit: {waste_reason}",
                created_by="Quality Staff",
                transaction_date=curr_d
            )
            db.add(w_tx)

    db.commit()

    print("Seeding initial system settings & benchmarks...")
    settings_seed = [
        ("lead_time_buffer_days", "2", "Standard supplier delivery lead time buffer in days"),
        ("expiry_critical_window", "3", "Threshold in days for critical expiry alerts"),
        ("expiry_warning_window", "7", "Threshold in days for warning expiry alerts"),
        ("target_stockout_reduction", "30.0", "Evaluation target: Percentage reduction in stock-out incidents"),
        ("target_alert_accuracy", "95.0", "Evaluation target: Reorder alert accuracy threshold"),
        ("target_checking_time_reduction", "50.0", "Evaluation target: Reduction in manual stock-checking hours"),
    ]
    for k, v, desc in settings_seed:
        db.add(SystemSetting(setting_key=k, setting_value=v, description=desc))
    db.commit()

    print("Running initial expiry and threshold scan...")
    scan_and_generate_alerts(db)

    print("Database seeding completed successfully!")

if __name__ == "__main__":
    from backend.app.core.database import Base, engine
    import backend.app.models  # noqa: F401  (register every table)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
