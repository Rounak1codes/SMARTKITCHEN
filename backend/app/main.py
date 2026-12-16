import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from apscheduler.schedulers.background import BackgroundScheduler

from backend.app.core.config import settings
from backend.app.core.database import Base, engine, SessionLocal
from backend.app.core.tenancy import set_tenant
import backend.app.models  # noqa: F401  (register every table before create_all)
from backend.app.models.organization import Organization
from backend.app.services.expiry_scheduler import scan_and_generate_alerts

# Import all routers
from backend.app.api import (
    auth, items, batches, fefo, consumption, wastage,
    menu, forecasts, reorders, alerts, impact, reports, admin, dashboard
)

# Background scheduler setup for daily automated expiry checks
scheduler = BackgroundScheduler()

def scheduled_daily_scan():
    """Run the expiry/stock scan once per active organization, each in its own scope."""
    db = SessionLocal()
    try:
        org_ids = [row.id for row in db.query(Organization.id).filter(Organization.is_active == True)]  # noqa: E712
        for org_id in org_ids:
            set_tenant(db, org_id)
            try:
                scan_and_generate_alerts(db)
            except Exception as e:
                db.rollback()
                print(f"Expiry scan failed for organization {org_id}: {e}")
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure tables exist and migrations are applied
    Base.metadata.create_all(bind=engine)
    try:
        from backend.app.core.migrations import run_migrations
        run_migrations()
    except Exception as e:
        print(f"Migration notice: {e}")

    # Load the demo kitchen into an empty database. Off by default in production,
    # because the demo data includes logins with well-known passwords.
    if settings.seed_demo_data:
        db = SessionLocal()
        try:
            if db.query(Organization).count() == 0:
                from backend.app.services.seed_data import seed_database
                seed_database(db)
        except Exception as e:
            print(f"Auto-seed check notice: {e}")
        finally:
            db.close()

    # Create the first administrator from INITIAL_ADMIN_* if that account doesn't exist yet.
    # Only creates, never resets: running scripts/seed_admin.py by hand resets the password.
    admin_email = (os.getenv("INITIAL_ADMIN_EMAIL") or "").strip().lower()  # same normalisation as seed_admin
    if os.getenv("INITIAL_ADMIN_PASSWORD") and admin_email:
        db = SessionLocal()
        try:
            from backend.app.models.user import User
            admin_missing = db.query(User).filter(User.email == admin_email).first() is None
        finally:
            db.close()
        if admin_missing:
            try:
                from scripts.seed_admin import seed_admin
                seed_admin()
            except Exception as e:
                print(f"Admin seed notice: {e}")

    try:
        scheduler.add_job(scheduled_daily_scan, "interval", hours=24, id="daily_expiry_scan")
        scheduler.start()
    except Exception as e:
        print(f"Scheduler notice: {e}")
    yield
    # Shutdown
    try:
        scheduler.shutdown()
    except Exception:
        pass

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Institutional Kitchen Inventory Management System with FEFO engine, ML demand forecasting, and automated reorders.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None
)

_BRAND_DIR = Path(__file__).resolve().parents[2] / "frontend" / "assets" / "brand"
if _BRAND_DIR.exists():
    app.mount("/brand", StaticFiles(directory=str(_BRAND_DIR)), name="brand")


@app.get("/favicon.ico", include_in_schema=False)
def backend_favicon_ico():
    ico_path = _BRAND_DIR / "favicon.ico"
    if ico_path.exists():
        return FileResponse(str(ico_path), media_type="image/x-icon")
    return HTMLResponse(status_code=204)


@app.get("/favicon.svg", include_in_schema=False)
def backend_favicon_svg():
    svg_path = _BRAND_DIR / "favicon.svg"
    if svg_path.exists():
        return FileResponse(str(svg_path), media_type="image/svg+xml")
    return HTMLResponse(status_code=204)


@app.get("/docs", include_in_schema=False)
def custom_swagger_ui_html():
    favicon = "/brand/favicon-32.png" if _BRAND_DIR.exists() else "/favicon.ico"
    resp = get_swagger_ui_html(
        openapi_url=app.openapi_url or "/openapi.json",
        title=f"{app.title} — API Docs",
        swagger_favicon_url=favicon,
    )
    logo_html = (
        '<div style="background:#fbf3e8;border-bottom:1px solid #e0c8b8;padding:12px 24px;'
        'display:flex;align-items:center;gap:12px;font-family:system-ui,-apple-system,sans-serif;">'
        '<img src="/brand/logo.svg" width="32" height="32" alt="KitchenIQ" style="display:block;" />'
        '<span style="font-weight:700;font-size:18px;color:#3b2415;letter-spacing:-0.02em;">'
        'Kitchen<span style="color:#7c4d2e;font-weight:800;">IQ</span></span>'
        '<span style="font-size:12px;color:#726257;margin-left:4px;">REST API Reference</span>'
        '</div>'
    )
    body = resp.body.decode("utf-8").replace("<body>", f"<body>{logo_html}", 1)
    return HTMLResponse(content=body, status_code=resp.status_code)


@app.get("/redoc", include_in_schema=False)
def custom_redoc_html():
    favicon = "/brand/favicon-32.png" if _BRAND_DIR.exists() else "/favicon.ico"
    return get_redoc_html(
        openapi_url=app.openapi_url or "/openapi.json",
        title=f"{app.title} — ReDoc",
        redoc_favicon_url=favicon,
    )

# CORS: the bundled frontend is same-origin and needs no CORS. Extra origins come
# from CORS_ORIGINS; any localhost port is allowed outside production for dev servers.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=None if settings.is_production else r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Enterprise Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    if settings.is_production:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

# Register routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(items.router, prefix=settings.API_V1_STR)
app.include_router(batches.router, prefix=settings.API_V1_STR)
app.include_router(fefo.router, prefix=settings.API_V1_STR)
app.include_router(consumption.router, prefix=settings.API_V1_STR)
app.include_router(wastage.router, prefix=settings.API_V1_STR)
app.include_router(menu.router, prefix=settings.API_V1_STR)
app.include_router(forecasts.router, prefix=settings.API_V1_STR)
app.include_router(reorders.router, prefix=settings.API_V1_STR)
app.include_router(alerts.router, prefix=settings.API_V1_STR)
app.include_router(impact.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(dashboard.router, prefix=settings.API_V1_STR)

@app.get("/api")
def api_root():
    return {"system": settings.PROJECT_NAME, "status": "operational", "docs": "/docs"}

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "kitcheniq-backend"}


# Serve the built React app (frontend/dist) from the same origin, so one container
# runs the whole product. Must stay last: the catch-all hands unknown paths to the
# client-side router. In development Vite serves the frontend instead.
_DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (_DIST_DIR / "index.html").exists():
    from fastapi import HTTPException

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        candidate = (_DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and candidate.is_relative_to(_DIST_DIR):
            return FileResponse(str(candidate))
        return FileResponse(str(_DIST_DIR / "index.html"))
