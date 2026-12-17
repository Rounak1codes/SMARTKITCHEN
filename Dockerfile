# Multi-stage Dockerfile for Forkcast
# Stage 1: Build Frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --prefer-offline
COPY frontend/ ./
RUN npm run build

# Stage 2: Backend & Final Image
FROM python:3.11-slim
WORKDIR /app

# The database lives in /app/data, which docker-compose mounts as a volume so
# customer data survives rebuilds and restarts.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    ENVIRONMENT=production \
    DATABASE_URL=sqlite:////app/data/kitcheniq.db

# Install runtime dependencies and security utilities
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Create dedicated non-root user
RUN useradd -m -u 10001 -s /bin/bash kitcheniq

# Layer caching: copy and install Python runtime dependencies first
COPY backend/requirements.txt ./backend/
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy backend application code, brand assets, and compiled frontend assets
COPY alembic.ini ./
COPY backend/ ./backend/
COPY ml/ ./ml/
COPY scripts/seed_admin.py ./scripts/seed_admin.py
COPY frontend/assets/brand/ ./frontend/assets/brand/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

LABEL org.opencontainers.image.title="Forkcast" \
      org.opencontainers.image.description="Stock, expiry and demand forecasting for institutional kitchens" \
      org.opencontainers.image.vendor="Forkcast" \
      org.opencontainers.image.icon="/brand/icon-512.png"

# Setup data directory and set permissions for non-root user.
# No data is baked into the image: migrations build the schema on first start, and the
# first admin comes from INITIAL_ADMIN_* (or demo data if SEED_DEMO_DATA=true).
RUN mkdir -p /app/data && chown -R kitcheniq:kitcheniq /app

USER kitcheniq

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8000/api/health || exit 1

CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
