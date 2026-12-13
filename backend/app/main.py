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
from backend.app.services.expiry_scheduler import scan_and_generate_alerts

# Import all routers
from backend.app.api import (
    auth, items, batches, fefo, consumption, wastage,
    menu, forecasts, reorders, alerts, impact, reports, admin, dashboard
)

# Background scheduler setup for daily automated expiry checks
scheduler = BackgroundScheduler()

def scheduled_daily_scan():
    db = SessionLocal()
    try:
        scan_and_generate_alerts(db)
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

    # Auto-seed initial demo dataset if database is newly initialized
    db = SessionLocal()
    try:
        from backend.app.models.inventory import Item
        if db.query(Item).count() == 0:
            from backend.app.services.seed_data import seed_database
            seed_database(db, force_reset=False)
    except Exception as e:
        print(f"Auto-seed check notice: {e}")
    finally:
        db.close()

    # Seed initial administrator if credentials are configured in environment or .env
    if os.getenv("INITIAL_ADMIN_PASSWORD"):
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

# CORS setup - Explicit origins & regex for credentials: 'include' support
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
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

@app.get("/")
def root():
    return {
        "system": settings.PROJECT_NAME,
        "department": settings.DEPARTMENT,
        "academic_year": settings.ACADEMIC_YEAR,
        "status": "operational",
        "docs": "/docs"
    }

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "kitcheniq-backend"}
