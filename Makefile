.PHONY: setup dev test seed build clean

PYTHON := python311/tools/python.exe

setup:
	@echo "Installing backend dependencies..."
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
	@echo "Backend will start at http://localhost:8000"
	@echo "Frontend will start at http://localhost:5173"
	@powershell -Command "Start-Process powershell -ArgumentList '-NoExit', '-Command', '& \"$(PYTHON)\" -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000'"
	cd frontend && npm run dev

build:
	@echo "Building production bundles..."
	cd frontend && npm run build
