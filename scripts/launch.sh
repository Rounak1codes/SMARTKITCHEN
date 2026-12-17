#!/usr/bin/env bash
# ========================================================
#   Forkcast - Cross-Platform Launch Script (macOS / Linux)
# ========================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$SCRIPT_DIR"

echo "========================================================"
echo "  Forkcast - Stock, expiry and demand forecasting"
echo "  Initializing macOS/Linux launcher..."
echo "========================================================"
echo ""

# 1. Setup Python virtual environment
if [ -f "$SCRIPT_DIR/.venv/bin/python" ]; then
    PY_CMD="$SCRIPT_DIR/.venv/bin/python"
    echo "[OK] Using existing virtual environment (.venv)"
else
    if command -v python3 >/dev/null 2>&1; then
        echo "[*] Creating Python virtual environment in .venv..."
        python3 -m venv "$SCRIPT_DIR/.venv"
        "$SCRIPT_DIR/.venv/bin/python" -m pip install --upgrade pip
        "$SCRIPT_DIR/.venv/bin/python" -m pip install -r "$SCRIPT_DIR/backend/requirements.txt"
        PY_CMD="$SCRIPT_DIR/.venv/bin/python"
        echo "[OK] Virtual environment configured successfully"
    else
        echo "[ERROR] python3 not found. Please install Python 3.10+."
        exit 1
    fi
fi

# 2. Check frontend dependencies
if [ ! -d "$SCRIPT_DIR/frontend/node_modules" ]; then
    echo "[*] Installing frontend dependencies (npm install)..."
    cd "$SCRIPT_DIR/frontend"
    npm install
    cd "$SCRIPT_DIR"
    echo "[OK] Frontend dependencies installed"
fi

# Function to clean up background servers on exit
cleanup() {
    echo ""
    echo "[*] Shutting down Forkcast servers..."
    kill "$BACKEND_PID" 2>/dev/null || true
    kill "$FRONTEND_PID" 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# 3. Start Backend
echo "[*] Starting FastAPI Backend on http://localhost:8000 ..."
"$PY_CMD" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!

# 4. Start Frontend
echo "[*] Starting Vite Frontend on http://localhost:5173 ..."
(cd "$SCRIPT_DIR/frontend" && npm run dev -- --host 127.0.0.1 --port 5173) &
FRONTEND_PID=$!

# 5. Open browser
sleep 3
if command -v open >/dev/null 2>&1; then
    open "http://localhost:5173/"
elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "http://localhost:5173/"
fi

echo ""
echo "========================================================"
echo "  Forkcast is running!"
echo "  - Web App:      http://localhost:5173/"
echo "  - Backend API:  http://localhost:8000/docs"
echo "  (Press Ctrl+C to stop all servers)"
echo "========================================================"
echo ""

wait

