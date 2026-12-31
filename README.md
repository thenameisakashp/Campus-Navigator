# Campus Navigator

Your Campus. Every Corner. One Destination.

An intelligent campus exploration, navigation & discovery platform.

## Tech Stack
- Frontend: React + Vite + Tailwind CSS + Framer Motion + Leaflet
- Backend: Flask + SQLAlchemy + Flask-JWT-Extended
- Database: SQLite (dev) / PostgreSQL (prod)

## Quick Start (Windows PowerShell)

### Backend
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```
Backend runs on http://localhost:5000

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
Frontend runs on http://localhost:5173

## Seed Demo Data
```powershell
# From project root
PYTHONPATH=. python backend/seed.py
```

## Phase 6.7 Features
- **Audit Logging & Admin Activity Monitoring** — append-only logs for authentication events (login/failure/logout/refresh), user management (create/update/toggle/delete), campus management, and all building/floor/room/department/facility mutations with verification logging.
- Role-based access: Admin/Super Admin can view logs; Admins are campus-scoped; students denied.
- Sensitive data redaction (passwords/tokens/secrets never stored).
- Audit endpoints: list, detail, stats, and CSV/xlsx/pdf export.
- Frontend: Audit Logs page with filters, pagination, details modal, stats, and export (nav: SYSTEM > Audit Logs).

## Phase 5 Features

- Campus Events System with real API integration
- Event registration (register/cancel/seats/deadline enforcement)
- Campus Memories Gallery (masonry grid, likes, comments)
- Student submissions with admin moderation
- Event venue + map integration
- Admin event management (CRUD, cancel, publish/unpublish)
- Admin gallery moderation (approve/reject with reasons)
- Notifications system
- Role-based authorization (Student/Faculty/Admin)

## Running Tests
```powershell
# Backend
python -m pytest tests/test_auth.py -v

# Frontend
cd frontend
npm run build
```
