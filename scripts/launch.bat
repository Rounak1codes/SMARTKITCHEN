@echo off
setlocal EnableDelayedExpansion
for %%I in ("%~dp0..") do set "PROJECT_ROOT=%%~fI"
cd /d "%PROJECT_ROOT%"

echo ========================================================
echo   Forkcast - Stock, expiry and demand forecasting
echo   Initializing local launcher...
echo ========================================================
echo.

:: 1. Detect Python executable
set "PY_CMD="

if exist "%PROJECT_ROOT%\.venv\Scripts\python.exe" (
    set "PY_CMD=%PROJECT_ROOT%\.venv\Scripts\python.exe"
    echo [OK] Using virtual environment: .venv
    goto :CHECK_FRONTEND
)

if exist "%PROJECT_ROOT%\python311\tools\python.exe" (
    set "PY_CMD=%PROJECT_ROOT%\python311\tools\python.exe"
    echo [OK] Using bundled runtime: python311
    goto :CHECK_FRONTEND
)

where python >nul 2>&1
if %errorlevel% equ 0 (
    echo [*] Creating virtual environment .venv...
    python -m venv "%PROJECT_ROOT%\.venv"
    if exist "%PROJECT_ROOT%\.venv\Scripts\python.exe" (
        "%PROJECT_ROOT%\.venv\Scripts\python.exe" -m pip install -r "%PROJECT_ROOT%\backend\requirements.txt"
        set "PY_CMD=%PROJECT_ROOT%\.venv\Scripts\python.exe"
        echo [OK] Virtual environment created successfully
        goto :CHECK_FRONTEND
    )
)

where py >nul 2>&1
if %errorlevel% equ 0 (
    echo [*] Creating virtual environment .venv via py launcher...
    py -3 -m venv "%PROJECT_ROOT%\.venv"
    if exist "%PROJECT_ROOT%\.venv\Scripts\python.exe" (
        "%PROJECT_ROOT%\.venv\Scripts\python.exe" -m pip install -r "%PROJECT_ROOT%\backend\requirements.txt"
        set "PY_CMD=%PROJECT_ROOT%\.venv\Scripts\python.exe"
        echo [OK] Virtual environment created successfully
        goto :CHECK_FRONTEND
    )
)

echo [ERROR] Python 3.10+ was not found on this system.
echo Please install Python from https://www.python.org/downloads/
echo Make sure to check "Add Python to PATH" during installation.
echo.
pause
exit /b 1

:CHECK_FRONTEND
echo.

:: 2. Check frontend dependencies
if not exist "%PROJECT_ROOT%\frontend\node_modules" (
    echo [*] Installing frontend dependencies with npm install...
    cd /d "%PROJECT_ROOT%\frontend"
    call npm install
    cd /d "%PROJECT_ROOT%"
    echo [OK] Frontend dependencies installed
)

:: 3. Start Backend in separate window
echo [*] Starting FastAPI Backend on http://localhost:8000
start "Forkcast Backend" cmd /k "cd /d "%PROJECT_ROOT%" && "%PY_CMD%" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

:: 4. Start Frontend in separate window
echo [*] Starting Vite Frontend on http://localhost:5173
start "Forkcast Frontend" cmd /k "cd /d "%PROJECT_ROOT%\frontend" && npm run dev -- --host 127.0.0.1 --port 5173"

:: 5. Open browser
echo [*] Opening browser to http://localhost:5173/ ...
ping 127.0.0.1 -n 4 >nul
start http://localhost:5173/

echo.
echo ========================================================
echo   Forkcast is running!
echo   - Web App:      http://localhost:5173/
echo   - Backend API:  http://localhost:8000/docs
echo ========================================================
echo.
echo Both servers are running in separate command windows.
echo Keep those windows open while using the app.
echo.
pause
