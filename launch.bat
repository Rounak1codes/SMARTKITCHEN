@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ========================================================
echo   KitchenIQ - Institutional Dining Operations
echo   Initializing cross-platform local launcher...
echo ========================================================
echo.

REM 1. Locate or create Python environment
set "PY_CMD="

if exist "%~dp0.venv\Scripts\python.exe" (
    set "PY_CMD=%~dp0.venv\Scripts\python.exe"
    echo [OK] Using virtual environment (.venv)
) else if exist "%~dp0python311\tools\python.exe" (
    set "PY_CMD=%~dp0python311\tools\python.exe"
    echo [OK] Using bundled runtime (python311)
) else (
    where python >nul 2>&1
    if !errorlevel! equ 0 (
        echo [*] Setting up virtual environment in .venv...
        python -m venv "%~dp0.venv"
        "%~dp0.venv\Scripts\python.exe" -m pip install --upgrade pip
        "%~dp0.venv\Scripts\python.exe" -m pip install -r "%~dp0backend\requirements.txt"
        set "PY_CMD=%~dp0.venv\Scripts\python.exe"
        echo [OK] Created and configured .venv successfully
    ) else (
        where py >nul 2>&1
        if !errorlevel! equ 0 (
            echo [*] Setting up virtual environment in .venv via py launcher...
            py -3 -m venv "%~dp0.venv"
            "%~dp0.venv\Scripts\python.exe" -m pip install --upgrade pip
            "%~dp0.venv\Scripts\python.exe" -m pip install -r "%~dp0backend\requirements.txt"
            set "PY_CMD=%~dp0.venv\Scripts\python.exe"
            echo [OK] Created and configured .venv successfully
        ) else (
            echo [ERROR] Python not found on this computer.
            echo Please install Python 3.10+ from https://www.python.org/downloads/
            pause
            exit /b 1
        )
    )
)

REM 2. Check frontend dependencies
if not exist "%~dp0frontend\node_modules" (
    echo [*] Installing frontend dependencies (npm install)...
    cd /d "%~dp0frontend"
    call npm install
    cd /d "%~dp0"
    echo [OK] Frontend dependencies installed
)

REM 3. Start Backend in separate window
echo [*] Starting FastAPI Backend on http://localhost:8000 ...
start "KitchenIQ Backend" cmd /k "cd /d "%~dp0" && "!PY_CMD!" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

REM 4. Start Frontend in separate window
echo [*] Starting Vite Frontend on http://localhost:5173 ...
start "KitchenIQ Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 127.0.0.1 --port 5173"

REM 5. Wait for servers to spin up and launch default browser
echo [*] Launching application in browser...
timeout /t 3 /nobreak >nul
start http://localhost:5173/

echo.
echo ========================================================
echo   KitchenIQ is running!
echo   - Web App:      http://localhost:5173/
echo   - Backend API:  http://localhost:8000/docs
echo ========================================================
echo.
pause
