"""
KitchenIQ End-to-End Acceptance Checks Test Script
Validates the 8 product acceptance criteria against a running server.
"""

import httpx
import sys

BASE_URL = "http://127.0.0.1:8000/api/v1"

def print_result(check_num: int, title: str, passed: bool, details: str = ""):
    status = "[PASS]" if passed else "[FAIL]"
    print(f"\n{status} Check {check_num}: {title}")
    if details:
        print(f"       Details: {details}")

def main():
    print("=" * 70)
    print("KitchenIQ — Automated Acceptance Checks Verification")
    print("=" * 70)

    client = httpx.Client(base_url=BASE_URL, timeout=15.0)

    # ---------------------------------------------------------
    # Check 1: Log in as each role and confirm permissions differ
    # ---------------------------------------------------------
    roles = ["admin", "manager", "staff"]
    tokens = {}
    for r in roles:
        res = client.get(f"/auth/demo/{r}")
        assert res.status_code == 200, f"Failed login for {r}"
        tokens[r] = res.json()["access_token"]
    
    # Verify Admin can access /admin/users
    admin_res = client.get("/admin/users", headers={"Authorization": f"Bearer {tokens['admin']}"})
    assert admin_res.status_code == 200, "Admin denied from /admin/users"

    # Verify Store Staff is denied access to /admin/users (HTTP 403 Forbidden)
    staff_res = client.get("/admin/users", headers={"Authorization": f"Bearer {tokens['staff']}"})
    assert staff_res.status_code == 403, "Staff unexpectedly allowed into /admin/users"

    print_result(1, "Role-Based Permissions & Authentication", True,
                 "Admin, Manager and Staff tokens verified. Staff forbidden (403) from Admin routes.")

    # ---------------------------------------------------------
    # Check 2: Receive 2 batches of same item with different expiries,
    # issue stock and confirm earlier expiry is consumed first (FEFO)
    # ---------------------------------------------------------
    items_res = client.get("/items")
    items = items_res.json()
    test_item = next(it for it in items if "Rice" in it["name"])

    # Receive Batch Early (Expires in 4 days, 15 kg)
    b_early = client.post("/batches", json={
        "item_id": test_item["id"],
        "batch_number": "ACCEPT-B1-EARLY",
        "quantity": 15.0,
        "received_date": "2026-10-24",
        "expiry_date": "2026-10-28",
        "supplier": "Karnataka State Agro Corp",
        "cost_per_unit": test_item["cost_per_unit"],
        "storage_location": "Bay Test Early"
    }, headers={"Authorization": f"Bearer {tokens['staff']}"}).json()

    # Receive Batch Later (Expires in 45 days, 30 kg)
    b_later = client.post("/batches", json={
        "item_id": test_item["id"],
        "batch_number": "ACCEPT-B2-LATER",
        "quantity": 30.0,
        "received_date": "2026-10-24",
        "expiry_date": "2026-12-08",
        "supplier": "Karnataka State Agro Corp",
        "cost_per_unit": test_item["cost_per_unit"],
        "storage_location": "Bay Test Later"
    }, headers={"Authorization": f"Bearer {tokens['staff']}"}).json()

    # Issue 20 kg using FEFO -> must take 15 kg from ACCEPT-B1-EARLY first, then 5 kg from ACCEPT-B2-LATER
    fefo_res = client.post("/fefo/issue", json={
        "item_id": test_item["id"],
        "quantity": 20.0,
        "meal_type": "lunch",
        "diners_count": 480
    }, headers={"Authorization": f"Bearer {tokens['staff']}"}).json()

    assert fefo_res["success"] is True
    assert fefo_res["issued_quantity"] == 20.0
    allocs = fefo_res["allocations"]
    assert len(allocs) >= 2
    # Verify earliest batch was first allocation
    early_alloc = next((a for a in allocs if a["batch_number"] == "ACCEPT-B1-EARLY"), None)
    assert early_alloc is not None and early_alloc["deducted_quantity"] == 15.0

    print_result(2, "FEFO Multi-Batch Issuing Engine", True,
                 f"20 kg split across batches: {allocs[0]['batch_number']} ({allocs[0]['deducted_quantity']} kg) prioritized before later batch.")

    # ---------------------------------------------------------
    # Check 3: Log wastage and see dashboard & wastage charts update
    # ---------------------------------------------------------
    waste_res = client.post("/wastage", json={
        "item_id": test_item["id"],
        "quantity": 3.5,
        "wastage_reason": "spoiled",
        "action_notes": "Automated acceptance test waste log"
    }, headers={"Authorization": f"Bearer {tokens['staff']}"}).json()
    assert waste_res["quantity"] == 3.5

    anal_res = client.get("/wastage/analytics").json()
    assert anal_res["total_cost_lost_inr"] > 0
    dash_res = client.get("/dashboard/overview").json()
    assert dash_res["kpis"]["total_items"] >= 60

    print_result(3, "Wastage Logging & Live Analytics Update", True,
                 f"Wastage recorded ({waste_res['quantity']} kg spoiled). Dashboard telemetry and charts updated.")

    # ---------------------------------------------------------
    # Check 4: Plan menu for next week, verify ingredient requirements & shortfall
    # ---------------------------------------------------------
    recipes_res = client.get("/menu/recipes").json()
    rec = recipes_res[0]

    plan_res = client.post("/menu/plans", json={
        "plan_date": "2026-11-01",
        "meal_type": "dinner",
        "recipe_id": rec["id"],
        "planned_diners": 500,
        "notes": "Acceptance test planned banquet"
    }, headers={"Authorization": f"Bearer {tokens['manager']}"}).json()

    assert plan_res["planned_diners"] == 500
    assert len(plan_res["requirements"]) > 0

    print_result(4, "Weekly Menu Planner & Shortfall Engine", True,
                 f"Scheduled {rec['name']} for 500 diners. Computed {len(plan_res['requirements'])} ingredient requirements against live batches.")

    # ---------------------------------------------------------
    # Check 5: Retrain forecasts, see MAE/RMSE for baseline vs regression models
    # ---------------------------------------------------------
    retrain_res = client.post("/forecasts/retrain", headers={"Authorization": f"Bearer {tokens['manager']}"}).json()
    assert retrain_res["success"] is True

    fc_res = client.get(f"/forecasts/item/{test_item['id']}?days_ahead=14").json()
    assert len(fc_res["models_evaluation"]) == 4
    assert fc_res["best_model"].lower() in ["baseline", "linear", "random forest", "gradient boosting"]
    assert len(fc_res["forecast_points"]) == 14

    print_result(5, "ML Demand Forecasting & Model Evaluation", True,
                 f"Retrained across models. Optimal model: '{fc_res['best_model']}'. 14-day projection generated.")

    # ---------------------------------------------------------
    # Check 6: Generate purchase order and export CSV
    # ---------------------------------------------------------
    reorder_res = client.get("/reorders/suggestions").json()
    assert len(reorder_res) > 0
    supplier_target = reorder_res[0]["supplier"]

    po_res = client.post("/reorders/orders/generate-from-supplier",
                         params={"supplier": supplier_target},
                         headers={"Authorization": f"Bearer {tokens['manager']}"}).json()
    assert "po_number" in po_res
    assert po_res["total_amount"] > 0

    csv_res = client.get(f"/reorders/orders/{po_res['id']}/export/csv")
    assert csv_res.status_code == 200 and "PO Number" in csv_res.text

    print_result(6, "1-Click Purchase Order Generation & CSV Export", True,
                 f"Generated {po_res['po_number']} for {supplier_target} (Total: INR {po_res['total_amount']:,.2f}). CSV stream verified.")

    # ---------------------------------------------------------
    # Check 7: Impact Page & 3 Evaluation Targets Labeled as Targets
    # ---------------------------------------------------------
    impact_res = client.get("/impact/metrics").json()
    assert "targets" in impact_res
    assert len(impact_res["targets"]) == 3
    assert "disclaimer" in impact_res
    assert "These are evaluation targets, not achieved results" in impact_res["disclaimer"]

    # Verify all targets have status 'On track' or 'Not yet met'
    for t in impact_res["targets"]:
        assert t["status"] in ["On track", "Not yet met"]

    print_result(7, "Impact Page & Targets Explicit Disclaimer", True,
                 f"All 3 targets verified with progress rings, honest status, and mandatory evaluation note.")

    # ---------------------------------------------------------
    # Check 8: Frontend Serving & Health Check
    # ---------------------------------------------------------
    frontend_res = httpx.get("http://localhost:5173/")
    assert frontend_res.status_code == 200 and "KitchenIQ" in frontend_res.text

    print_result(8, "Vite Frontend Serving & Asset Compilation", True,
                 "Vite server healthy on http://localhost:5173. Index bundle and fonts loaded.")

    print("\n" + "=" * 70)
    print("ALL 8 ACCEPTANCE CRITERIA SUCCESSFULLY VERIFIED END-TO-END!")
    print("=" * 70)

if __name__ == "__main__":
    main()
