<p>
  <img src="../frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="44" />
</p>

# KitchenIQ Operational User Guide

## Introduction
**KitchenIQ** is designed for institutional dining facilities (college hostels, hospitals, community kitchens) to optimize stock control, enforce First-Expired First-Out (FEFO) consumption, and predict future demand using scikit-learn machine learning algorithms.

---

## 1. Quick Demo Login & Roles
- **Admin (`admin@kitcheniq.edu` / `admin123`)**:
  - Full system configuration (lead times, alert windows).
  - User management.
  - Reset Demo Database button.
- **Kitchen Manager (`manager@kitcheniq.edu` / `manager123`)**:
  - Weekly menu planning and recipe management.
  - ML demand forecasting inspection and model retraining.
  - Purchase order generation and supplier PO exports.
  - Wastage root-cause analytics and SDG impact tracking.
- **Store Staff (`staff@kitcheniq.edu` / `staff123`)**:
  - Goods-In receipt (recording new batches with expiry dates).
  - FEFO stock issuing for daily meal services.
  - Daily "FEFO Pick List" viewing for warehouse running.
  - Logging food waste incidents.

---

## 2. Common Operational Workflows

### Flow A: Goods-In (Receiving New Supplies)
1. Click **"Goods-In"** or navigate to **Inventory Master**.
2. Select the item from the catalog (e.g. *Fresh Malai Paneer*).
3. The system pre-fills the preferred supplier, storage bay, and unit cost.
4. Input batch lot number (or use auto-generated ID), received quantity, and expiry date.
5. Click **"Record Goods-In"**. A stock transaction is logged and available stock increases immediately.

### Flow B: Issuing Stock with FEFO Rules
1. Navigate to **FEFO Engine** (`/app/fefo`).
2. Select the food item and enter the needed quantity.
3. Select the meal service (e.g., *Lunch*) and expected diners.
4. Click **"Simulate Allocation"** to preview which batches the engine selects. The engine automatically draws from the earliest expiring batch first and splits across subsequent batches if needed.
5. Click **"Execute Issue"**. Stock balances update and the audit trail is recorded.

### Flow C: Today's Menu Pick List for Kitchen Staff
1. Kitchen runners open **FEFO Engine → Today's Menu Pick List**.
2. The system aggregates all recipe ingredients needed for scheduled meals today.
3. Items are sequenced by storage bay and batch number. Runners can print the picking sheet or view it live on mobile/tablet.

### Flow D: ML Forecasting & Automated Reorders
1. Navigate to **Demand Forecast** (`/app/forecasts`).
2. Inspect the 14-day projection curve and confidence bounds.
3. View the **Model Comparison Matrix** to compare Baseline, Ridge, Random Forest, and Gradient Boosting MAE/RMSE scores.
4. Click **"Retrain Models"** to re-evaluate algorithms on latest consumption data.
5. Open **Reorders & POs** (`/app/reorders`) to view supplier-grouped purchase suggestions.
6. Click **"Generate Purchase Order"** to produce an official PO and export to CSV/print.

### Flow E: Reviewing Academic Evaluation Targets
1. Open **Evaluation Targets** (`/app/impact`).
2. Review progress on the 3 evaluation targets:
   - Target A: 30% fewer stock-out / overstock incidents
   - Target B: 95% reorder alert accuracy
   - Target C: 50% less stock-checking time
3. Read the visible academic research note: *"These are evaluation targets, not achieved results. They are checked by comparing the manual process with the system on recorded or simulated data."*
