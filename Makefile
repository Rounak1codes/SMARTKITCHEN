.PHONY: setup dev test seed build clean

# Detect Python executable dynamically across Windows, macOS, and Linux
ifeq ($(OS),Windows_NT)
    PYTHON ?= $(shell if exist .venv\Scripts\python.exe (echo .venv\Scripts\python.exe) else (if exist python311\tools\python.exe (echo python311\tools\python.exe) else (echo python)))
else
    PYTHON ?= $(shell if [ -f .venv/bin/python ]; then echo .venv/bin/python; else echo python3; fi)
endif

setup:
	@echo "Setting up backend dependencies..."
	$(PYTHON) -m pip install -r backend/requirements.txt
	@echo "Installing frontend dependencies..."
	cd frontend && npm install
	@echo "Setup completed successfully!"

seed:
	@echo "Seeding database with 60+ Indian institutional kitchen items and 180-day history..."
	$(PYTHON) -m backend.app.services.seed_data

test:
	@echo "Running pytest unit tests..."
	$(PYTHON) -m pytest backend/tests -v

dev:
	@echo "Starting KitchenIQ servers..."
	@echo "Backend starting on http://localhost:8000"
	@echo "Frontend starting on http://localhost:5173"
ifeq ($(OS),Windows_NT)
	@powershell -Command "Start-Process powershell -ArgumentList '-NoExit', '-Command', '& \"$(PYTHON)\" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload'"
	cd frontend && npm run dev
else
	@bash ./scripts/launch.sh
endif

build:
	@echo "Building production bundles..."
	cd frontend && npm run build
