<p align="center">
  <img src="frontend/assets/brand/logo-wordmark.svg" alt="KitchenIQ" height="56" />
</p>

# KitchenIQ — Smart Kitchen Inventory & Demand Forecasting System

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB.svg?style=flat&logo=react)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC.svg?style=flat&logo=tailwind-css)](https://tailwindcss.com)
[![Scikit-Learn](https://img.shields.io/badge/ML-Scikit--Learn-F7931E.svg?style=flat&logo=scikit-learn)](https://scikit-learn.org)
[![SDG](https://img.shields.io/badge/SDG-12%20%7C%202%20%7C%209-E5243B.svg?style=flat)](https://sdgs.un.org)

> **Academic Project Context**  
> **Course**: Environmental Studies (EVS) Project, 2026-27  
> **Institution**: BMS Institute of Technology & Management (BMSIT&M), Bengaluru  
> **Department**: Dept. of Computer Science and Business Systems (CSBS)  
> **Guide**: **Prof. Pradeep Kumar GM**, Assistant Professor, Dept. of CSBS, BMSIT&M  
> **Team Members**:  
> - **Priyanshu Shekhar** (1BY24CB042)  
> - **Rohit Kumar Yadav** (1BY24CB048)  
> - **Rounak Samanta** (1BY24CB049)  
> - **Mohd Umair Faiyaz** (1BY24CB027)  

---

## Problem & Solution Overview

### The Problem
Manual stock tracking in paper registers and spreadsheets causes:
1. **Stock Shortages**: Inability to predict spikes in student/diner attendance leads to last-minute stock-outs.
2. **Excessive Procurement**: Over-purchasing perishable dairy and fresh produce without lead-time demand buffers.
3. **Expired Food Waste**: Absence of lot-level tracking results in older batches spoiling behind newer deliveries.
4. **Labor-Intensive Stock Audits**: Staff spend 18+ hours per week manually tallying dusty ledger entries.

### The KitchenIQ Solution
A web-based intelligent system that:
- Records stock at the **batch level** with received dates and expiry timestamps.
- Prioritizes near-expiry supplies with a strict **First-Expired, First-Out (FEFO)** issuing engine.
- Generates a **FEFO Pick List** mapped to physical storage bays for today's menu.
- Forecasts ingredient demand 7 to 14 days ahead using machine learning (**Baseline vs. Ridge Linear Regression vs. Random Forest vs. Gradient Boosting**).
- Computes automated purchase suggestions:  
  $$\text{Suggested Order} = (\text{Forecast Demand} \times \text{Lead Time}) + \text{Safety Buffer} - \text{Usable Stock}$$
- Tracks food loss against **UN Sustainable Development Goals** (SDG 12, SDG 2, SDG 9).

---

## Evaluation Targets

> [!NOTE]  
> **Academic Evaluation Notice**: These are evaluation targets, not achieved results. They are checked by comparing the manual process with the system on recorded or simulated data.

1. **Target A**: **30% fewer stock-out / overstock incidents** through predictive lead-time reordering.
2. **Target B**: **95% reorder alert accuracy** matching projected shortfall events over vendor lead times.
3. **Target C**: **50% less stock-checking time** replacing physical register audits with digital lot inspections.

---

## Quick Start & Running Locally

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and `npm`

---

### Option 1: 1-Click Launch (Recommended for Any Laptop)

#### Windows:
Run **`scripts\launch.bat`** (or **`scripts\launch.ps1`**) from the project folder.  
*(Automatically detects/creates a Python virtual environment, installs missing dependencies, auto-seeds the SQLite database on first launch, starts both servers, and opens your browser to http://localhost:5173).*

#### macOS / Linux:
```bash
chmod +x scripts/launch.sh
./scripts/launch.sh
```
*(Handles virtualenv creation, installs npm dependencies, starts both services, and opens the default browser).*

---

### Option 2: Using Makefile
```bash
# 1. Setup Python & Node dependencies
make setup

# 2. (Optional) Run automated unit test suite
make test

# 3. Start local development servers
make dev
```

---

### Option 3: Manual Terminal Setup (Any OS)

**1. Backend (Terminal 1):**
```bash
# Create and activate virtual environment
python3 -m venv .venv

# Windows:
# .venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
*(The database automatically creates and seeds with 60 items, batches, and demo users on its first run).*

**2. Frontend (Terminal 2):**
```bash
cd frontend
npm install
npm run dev
```

**3. Open in Browser:** [http://localhost:5173](http://localhost:5173)

---

### Option 4: Docker Container
```bash
docker compose up --build
```
Access the application container at `http://localhost:8000`.

### URLs
- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
  - Public Academic Showcase Landing Page: `/`
  - Hero Dashboard: `/app/dashboard`
  - FEFO Issuing Terminal & Pick List: `/app/fefo`
  - Weekly Menu Planner & Shortfall Detector: `/app/menu`
  - ML Demand Forecasting: `/app/forecasts`
  - Reorders & PO Generation: `/app/reorders`
  - Expiry Kanban: `/app/expiry`
  - Evaluation Targets & SDG Impact: `/app/impact`
- **Backend API & Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

### Pre-Seeded Demo Accounts
Switch accounts with 1 click in the sidebar or login via `/login`:
- **Admin**: `admin@kitcheniq.edu` / `admin123`
- **Kitchen Manager**: `manager@kitcheniq.edu` / `manager123`
- **Store Staff**: `staff@kitcheniq.edu` / `staff123`

---

## References (IEEE Format)
- [1] S. Nahmias, "Perishable inventory theory: A review," *Operations Research*, vol. 30, no. 4, pp. 680–708, 1982.
- [2] F. Karaesmen, A. Scheller-Wolf, and B. Deniz, "Managing perishable and aging inventories: Review and future research directions," in *Planning Production and Inventories in the Extended Enterprise*. New York, NY, USA: Springer, 2011, pp. 393–436.
- [3] R. J. Hyndman and G. Athanasopoulos, *Forecasting: Principles and Practice*, 3rd ed. Melbourne, Australia: OTexts, 2021.
- [4] L. Breiman, "Random forests," *Machine Learning*, vol. 45, no. 1, pp. 5–32, 2001.
- [5] United Nations Environment Programme, *Food Waste Index Report 2021*. Nairobi, Kenya: UNEP, 2021.
- [6] F. Pedregosa et al., "Scikit-learn: Machine learning in Python," *J. Mach. Learn. Res.*, vol. 12, pp. 2825–2830, 2011.
- [7] W. McKinney, "Data structures for statistical computing in Python," in *Proc. 9th Python in Science Conf.*, 2010, pp. 56–61.
- [8] United Nations General Assembly, "Transforming our world: The 2030 Agenda for Sustainable Development," A/RES/70/1, 2015.
