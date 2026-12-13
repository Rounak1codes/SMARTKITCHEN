<p>
  <img src="../frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="44" />
</p>

# KitchenIQ System Architecture & Technical Specification

## 1. System Overview
**KitchenIQ** is a production-grade institutional kitchen inventory and demand forecasting platform developed for the **EVS Academic Project (2026-27)**, Dept. of Computer Science and Business Systems (CSBS), **BMS Institute of Technology & Management (BMSIT&M)**.

```mermaid
graph TD
    Client[React + TypeScript + Tailwind UI]
    Gateway[FastAPI REST API Gateway :8000]
    Auth[JWT & RBAC Security Module]
    FEFO[FEFO Issuing & Batch Engine]
    ML[Scikit-learn Forecasting Engine]
    Reorder[Lead-Time Reorder Suggester]
    Scheduler[APScheduler Expiry Background Daemon]
    DB[(SQLite / PostgreSQL Schema)]

    Client -->|HTTP / JSON JWT| Gateway
    Gateway --> Auth
    Gateway --> FEFO
    Gateway --> ML
    Gateway --> Reorder
    Scheduler -->|Scan Batches| DB
    FEFO -->|Read/Write Batches| DB
    ML -->|Read Consumption Ledger| DB
    Reorder -->|Compute Suggestions| DB
    Auth -->|Validate User & Role| DB
```

---

## 2. Core Subsystems

### A. First-Expired, First-Out (FEFO) Issuing Engine
- **Purpose**: Prevent perishable food waste by ensuring older batches are exhausted first.
- **Rule Set**:
  1. Filter out expired batches (`expiry_date < today`).
  2. Order active batches by `expiry_date ASC, received_date ASC`.
  3. Deduct requested quantity sequentially across multiple batches if necessary.
  4. Record an immutable audit log in `stock_transactions` with unit costs and rationale.
  5. Generate sequential **Pick Lists** mapped to warehouse/pantry bin locations.

### B. Machine Learning Demand Forecasting
- **Feature Pipeline**:
  - `day_of_week` (0-6)
  - `is_weekend` (Binary)
  - `diners` (Headcount)
  - `rolling_7d_avg` (Smoothed consumption)
  - `lag_1`, `lag_7` (Temporal autocorrelation)
- **Model Evaluation**:
  - Compares **Baseline (7d Moving Average)**, **Ridge Regression**, **Random Forest (50 trees)**, and **Gradient Boosting**.
  - Evaluated on chronological test partition using **MAE** and **RMSE**.
  - Automatically selects optimal algorithm per item and predicts 7-day and 14-day horizons with confidence intervals.

### C. Reorder & Purchasing Suggester
- **Reorder Formula**:
  $$\text{Suggested Order} = (\text{Forecast Demand} \times \text{Lead Time}) + \text{Safety Stock} - \text{Usable Stock}$$
- **Triggers**:
  - `Usable Stock <= Reorder Point` OR `Lead-Time Demand > Usable Stock`.
- Groups items by preferred supplier for 1-click Purchase Order generation and CSV export.

---

## 3. Database Schema (PostgreSQL-Ready)
- `users`: Operator accounts with roles (`admin`, `kitchen_manager`, `store_staff`).
- `items`: Master food catalog (grain, pulse, dairy, vegetable, oil, spice, beverage).
- `batches`: Lot tracking with quantity, received date, expiry date, supplier, and bin location.
- `stock_transactions`: Immutable double-entry ledger of goods received, FEFO issues, and wastage logs.
- `recipes` & `recipe_ingredients`: Dishes and ingredient quantities per diner.
- `menu_plans`: Weekly schedules by meal service (Breakfast, Lunch, Snacks, Dinner).
- `purchase_orders` & `purchase_order_items`: Vendor procurement orders.
- `system_alerts`: Real-time notification center warnings.
