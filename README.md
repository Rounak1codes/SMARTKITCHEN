<p align="center">
  <img src="frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="56" />
</p>

# KitchenIQ

Inventory, expiry and demand-forecasting software for institutional kitchens: hostel messes, school and college canteens, corporate cafeterias and hospital kitchens.

Kitchens that run on paper registers and spreadsheets run out of staples, over-buy perishables, and throw away older stock that got pushed behind newer deliveries. KitchenIQ tracks every delivery as a batch with its own expiry date, tells staff which batch to use first, forecasts what the kitchen will need, and suggests what to order and when.

## Features

- **Batch-level stock**: each delivery is tracked with received date, expiry date, supplier, cost and storage bay.
- **FEFO issuing**: "first-expired, first-out" pick lists mapped to storage bays, so older stock is used first.
- **Menu planning**: weekly menus by meal service, with ingredient shortfalls flagged before the day arrives.
- **Demand forecasting**: 7- and 14-day forecasts per ingredient. A baseline, Ridge regression, Random Forest and Gradient Boosting are compared per item and the most accurate is used.
- **Reorder suggestions**: `order = forecast demand × lead time + safety stock − usable stock`, grouped by supplier into purchase orders with CSV export.
- **Expiry alerts and wastage log**: a daily scan raises near-expiry and expired alerts, and every write-off is recorded with a reason and cost.
- **Multi-tenant accounts**: each customer is an organization with its own isolated data. Anyone can start a new kitchen at `/signup`; administrators invite their team with single-use codes that carry the role.
- **Roles and audit trail**: administrator, kitchen manager and store staff roles, and an audit log of sensitive actions.

## Tech stack

| Layer | Stack |
|---|---|
| Backend | Python 3.11, FastAPI, SQLAlchemy 2, APScheduler |
| Forecasting | scikit-learn, pandas |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Recharts |
| Data | PostgreSQL in production, SQLite for local development; schema managed by Alembic |

## Run locally

Requires Python 3.11+ and Node.js 22+.

**One command (Windows):** run `scripts\launch.ps1` (or `scripts\launch.bat`). It sets up dependencies, starts both servers and opens http://localhost:5173. macOS/Linux: `./scripts/launch.sh`.

**Manually:**

```bash
cp .env.example .env                 # then edit; defaults work for local development
python -m venv .venv && .venv/Scripts/activate   # macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --port 8000 --reload

# second terminal
cd frontend && npm install && npm run dev
```

Open http://localhost:5173. In development an empty database is filled with a demo kitchen (60 items, 180 days of history) and these logins:

| Role | Email | Password |
|---|---|---|
| Administrator | admin@kitcheniq.edu | admin123 |
| Kitchen manager | manager@kitcheniq.edu | manager123 |
| Store staff | staff@kitcheniq.edu | staff123 |

The demo data lives in its own "Demo Kitchen" organization and is **never** loaded in production unless `SEED_DEMO_DATA=true` is set. Only the demo kitchen can be reset from Settings.

## How tenant isolation works

Every customer-owned table has an `organization_id`. After login, `get_current_user` binds the request's database session to the user's organization, and two SQLAlchemy session events ([backend/app/core/tenancy.py](backend/app/core/tenancy.py)) then add `organization_id = <tenant>` to every query, update and delete, and stamp new rows. A write into another organization raises an error. `backend/tests/test_tenancy.py` checks isolation through real HTTP requests and fails if any API route is reachable without logging in.

API reference: http://localhost:8000/docs

## Deploy with Docker

Compose runs two containers: PostgreSQL, and the app, which serves both the API and the web app on port 8000.

1. Create `.env` with at least:
   ```bash
   SECRET_KEY=...                  # python -c "import secrets; print(secrets.token_urlsafe(48))"
   POSTGRES_PASSWORD=...           # letters and digits only (it goes into a URL)
   INITIAL_ADMIN_EMAIL=you@yourkitchen.com
   INITIAL_ADMIN_PASSWORD=...      # 10+ chars, upper, lower, digit, symbol
   ```
2. `docker compose up -d --build`
3. Open http://your-server:8000 and sign in as the admin. Put the server behind HTTPS (e.g. Caddy or nginx) before real use.

The database lives in the `kitcheniq_pgdata` volume, so it survives rebuilds. Back it up with `docker compose exec db pg_dump -U kitcheniq kitcheniq > backup.sql`. The app refuses to start in production without a strong `SECRET_KEY`. The first admin is created once and never reset on restart; to reset a forgotten admin password, run `python scripts/seed_admin.py` inside the container.

All settings are listed in [.env.example](.env.example).

## Database changes

The app runs pending [Alembic](https://alembic.sqlalchemy.org) migrations every time it starts, so deploying a new version updates the schema by itself. A SQLite database from before Alembic is adopted automatically, after a backup copy is saved next to it (`*.pre-alembic-backup`).

To change the schema, edit the models, then generate a migration and read it before committing:

```bash
alembic revision --autogenerate -m "add supplier phone"
```

`backend/tests/test_migrations.py` fails if the migrations and the models ever disagree.

## Tests

```bash
make test                      # or: python -m pytest
cd frontend && npm test && npm run build
```

Tests use in-memory SQLite by default. To run them on PostgreSQL, set `TEST_DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/kitcheniq_test` (an empty database; the tests wipe it). CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the backend on both, plus the frontend checks and a Docker Compose smoke test.

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [User guide](docs/USER_GUIDE.md)
- [API notes](docs/API.md)
- [Brand guide](docs/brand.md)
