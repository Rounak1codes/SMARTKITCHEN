# Forkcast - PowerShell Launcher
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Forkcast - Stock, expiry and demand forecasting" -ForegroundColor Cyan
Write-Host "  Initializing local launcher..." -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Detect Python
$PyCmd = $null
if (Test-Path "$ProjectRoot\.venv\Scripts\python.exe") {
    $PyCmd = "$ProjectRoot\.venv\Scripts\python.exe"
    Write-Host "[OK] Using virtual environment: .venv" -ForegroundColor Green
} elseif (Test-Path "$ProjectRoot\python311\tools\python.exe") {
    $PyCmd = "$ProjectRoot\python311\tools\python.exe"
    Write-Host "[OK] Using bundled runtime: python311" -ForegroundColor Green
} else {
    Write-Host "[*] Checking system Python..." -ForegroundColor Yellow
    $systemPy = Get-Command python -ErrorAction SilentlyContinue
    if ($systemPy) {
        $PyCmd = $systemPy.Source
    } else {
        Write-Error "Python 3.10+ was not found on this system."
    }
}

# 2. Check frontend dependencies
if (-not (Test-Path "$ProjectRoot\frontend\node_modules")) {
    Write-Host "[*] Installing frontend dependencies with npm install..." -ForegroundColor Yellow
    Push-Location "$ProjectRoot\frontend"
    npm install
    Pop-Location
    Write-Host "[OK] Frontend dependencies installed" -ForegroundColor Green
}

# 3. Start Backend in new process
Write-Host "[*] Starting FastAPI Backend on http://localhost:8000" -ForegroundColor Cyan
Start-Process cmd.exe -ArgumentList "/k", "cd /d `"$ProjectRoot`" && `"$PyCmd`" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

# 4. Start Frontend in new process
Write-Host "[*] Starting Vite Frontend on http://localhost:5173" -ForegroundColor Cyan
Start-Process cmd.exe -ArgumentList "/k", "cd /d `"$ProjectRoot\frontend`" && npm run dev -- --host 127.0.0.1 --port 5173"

# 5. Open browser
Write-Host "[*] Opening browser to http://localhost:5173/ ..." -ForegroundColor Cyan
Start-Sleep -Seconds 3
Start-Process "http://localhost:5173/"

Write-Host ""
Write-Host "========================================================" -ForegroundColor Green
Write-Host "  Forkcast is running!" -ForegroundColor Green
Write-Host "  - Web App:      http://localhost:5173/" -ForegroundColor White
Write-Host "  - Backend API:  http://localhost:8000/docs" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Green
Write-Host "Keep the command windows open while using the app."

