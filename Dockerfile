# Multi-stage Dockerfile for KitchenIQ
# Stage 1: Build Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --prefer-offline
COPY frontend/ ./
RUN npm run build

# Stage 2: Backend & Final Image
FROM python:3.11-slim
WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

# Install runtime dependencies and security utilities
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Create dedicated non-root user
RUN useradd -m -u 10001 -s /bin/bash kitcheniq

# Layer caching: copy and install Python runtime dependencies first
COPY backend/requirements.txt ./backend/
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy backend application code, brand assets, and compiled frontend assets
COPY backend/ ./backend/
COPY ml/ ./ml/
COPY frontend/assets/brand/ ./frontend/assets/brand/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

LABEL org.opencontainers.image.title="KitchenIQ" \
      org.opencontainers.image.description="Smart Kitchen Inventory & FEFO Dispatch" \
      org.opencontainers.image.vendor="KitchenIQ Operations" \
      org.opencontainers.image.icon="/brand/icon-512.png"

# Setup data directory and set permissions for non-root user
RUN mkdir -p /app/data && chown -R kitcheniq:kitcheniq /app

# Initialize demo database under app ownership
RUN python -m backend.app.services.seed_data

USER kitcheniq

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8000/api/health || exit 1

CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
