from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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
    # Startup: ensure tables exist
    Base.metadata.create_all(bind=engine)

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
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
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
