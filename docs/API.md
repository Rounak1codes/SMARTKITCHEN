<p>
  <img src="../frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="44" />
</p>

# KitchenIQ REST API Reference

Base URL: `http://127.0.0.1:8000/api/v1`  
Interactive OpenAPI Swagger Docs: `http://127.0.0.1:8000/docs`

---

## 1. Authentication (`/auth`)
- `POST /auth/login`: Authenticate with email & password, returns JWT token.
- `GET /auth/demo/{role}`: 1-click token for demo roles (`admin`, `manager`, `staff`).
- `GET /auth/me`: Profile of currently authenticated user.

## 2. Inventory Items (`/items`)
- `GET /items`: List catalog items with filters (`category`, `status_filter`, `search`, `sort_by`).
- `POST /items`: Register new item (Admin / Kitchen Manager).
- `GET /items/{id}`: Detailed item profile and active batch list.
- `PUT /items/{id}`: Update item attributes.
- `DELETE /items/{id}`: Soft delete item (Admin).
- `GET /items/export/csv`: Stream full inventory catalog as CSV.
- `POST /items/import/csv`: Bulk import inventory items.

## 3. Batches & Expiry (`/batches`)
- `GET /batches`: List all batches with optional item/status filtering.
- `POST /batches`: Record Goods-In stock receipt.
- `GET /batches/expiring-board`: Categorized Kanban board (≤3 days, ≤7 days, ≤14 days).

## 4. FEFO Engine (`/fefo`)
- `POST /fefo/preview`: Simulate batch allocation breakdown without committing.
- `POST /fefo/issue`: Execute stock deduction from earliest-expiring batches.
- `GET /fefo/pick-list`: Generate sequential bin pick list for today's menu.

## 5. Consumption & Wastage (`/consumption`, `/wastage`)
- `GET /consumption`: Historical consumption ledger.
- `POST /consumption`: Log meal consumption with diners count.
- `GET /consumption/summary`: Aggregate metrics by meal service.
- `GET /wastage`: Historical waste logs.
- `POST /wastage`: Record food loss incident with root cause.
- `GET /wastage/analytics`: Multi-dimensional analytics by reason, item, and week.

## 6. Menu Planner (`/menu`)
- `GET /menu/recipes`: Recipe catalog with ingredients per diner.
- `POST /menu/recipes`: Create new institutional recipe.
- `GET /menu/plans`: Weekly schedule with automated live stock shortfall calculations.
- `POST /menu/plans`: Schedule planned meal.
- `DELETE /menu/plans/{id}`: Remove planned meal.

## 7. Demand Forecasting (`/forecasts`)
- `GET /forecasts/item/{item_id}`: 14-day projection with Baseline, Ridge, RF, and GBR metrics.
- `GET /forecasts/summary`: Dashboard summary of top items.
- `POST /forecasts/retrain`: Retrain ML models across all catalog items.

## 8. Reorders & Purchasing (`/reorders`)
- `GET /reorders/suggestions`: Supplier-grouped purchase suggestions using lead-time formula.
- `GET /reorders/orders`: List generated Purchase Orders.
- `POST /reorders/orders`: Create custom Purchase Order.
- `POST /reorders/orders/generate-from-supplier`: 1-click PO generator for vendor items.
- `GET /reorders/orders/{id}/export/csv`: Export Purchase Order CSV.

## 9. Alerts & Impact (`/alerts`, `/impact`)
- `GET /alerts`: Notification feed with severity filtering.
- `GET /alerts/count`: Unread notification badge count.
- `POST /alerts/{id}/read`: Mark alert as read.
- `POST /alerts/scan`: Trigger immediate background expiry scan.
- `GET /impact/metrics`: Comparison of Manual vs Smart system against the 3 evaluation targets.
