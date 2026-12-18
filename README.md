# FinSight – Smart Expense & Financial Analytics Platform

FinSight is a full-stack fintech expense tracking, budgeting, ML categorization, statistical forecasting, and AI financial assistant platform built with **React + TypeScript + Tailwind CSS**, **Node.js + Express + Prisma**, **PostgreSQL**, and a **Python FastAPI + Pandas + Scikit-learn** analytics service.

---

## Key Features

- **Authentication & Security**: Registration, login, logout, bcrypt password hashing, JWT access tokens + hashed refresh token rotation with reuse detection, forgot/reset password flow, profile management, CORS, Helmet, and rate limiting.
- **Dynamic Financial Dashboard**: Live PostgreSQL calculations for Total Balance, Monthly Income, Monthly Expenses, Net Savings, Savings Rate, Budget Utilization, Recent Transactions, and 4 interactive Recharts visualizations with 5 date presets (`This Week`, `This Month`, `Last Month`, `Last 3 Months`, `Custom Range`).
- **Expense & Income Management**: Full CRUD, search, filter by category/type/date/payment method, sorting, pagination, and custom user categories alongside 12 default expense categories.
- **ML Auto-Categorization**: Python Scikit-learn (`TfidfVectorizer` + `LogisticRegression`) + keyword baseline service that predicts categories with confidence scores and retrains from user corrections saved in `categorization_feedback`.
- **Budget Management**: Monthly overall and category-level caps with live progress bars and alerts at **80% (Warning)**, **100% (Reached)**, and **>100% (Exceeded)**.
- **Python Financial Analytics & Forecasting**:
  - Pandas/NumPy monthly income, expense, and savings trends, category breakdown, average daily spend, MoM comparisons, payment method distribution, and top merchants.
  - Scikit-learn `IsolationForest` + Z-score anomaly detection for unusual spending spikes.
  - Scikit-learn `Ridge` regression monthly & category forecasting with uncertainty bounds and explicit statistical disclaimers.
- **AI Financial Assistant**: Monthly narrative summaries and natural-language Q&A backed by optional OpenAI/Gemini integration with a built-in **deterministic fallback** (runs 100% free locally). Clearly separates **Calculated Facts** from **AI Interpretations** and enforces guardrails against investment/loan/tax advice.
- **Reports & Exports**: Monthly and annual structured financial reports downloadable as **PDF** (`PDFKit`) or **CSV**.

---

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the system diagram, folder structure, and normalized 7-table PostgreSQL schema (`users`, `transactions`, `categories`, `budgets`, `financial_insights`, `categorization_feedback`, `refresh_tokens`).

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 20+
- Python 3.11+
- PostgreSQL 15+ (or Docker Desktop)

### 1. Environment Configuration
```bash
cp .env.example .env
cp .env.example backend/.env
```
Update `DATABASE_URL` and JWT secrets in `.env` and `backend/.env`.

### 2. Start with Docker Compose (Recommended)
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000/api`
- Swagger API Docs: `http://localhost:4000/api/docs`
- Python Analytics Service: `http://localhost:8000/health`

Run migrations and seed demo data inside the backend container (or locally against Postgres):
```bash
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed
```

### 3. Manual Local Setup (Without Docker)

#### Database & Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

#### Python Analytics Service
```bash
cd analytics-service
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Demo Credentials
After running `npm run prisma:seed`:
- **Email**: `demo@finsight.app`
- **Password**: `DemoPass@123`

---

## Testing
```bash
# Backend API & Authorization Tests (Vitest + Supertest)
cd backend && npm test

# Frontend UI & Validation Tests (Vitest + React Testing Library)
cd frontend && npm test

# Python ML, Analytics, Forecasting & AI Guardrails Tests (Pytest)
cd analytics-service && pytest
```

---

## API Documentation
- Interactive Swagger UI: `GET /api/docs`
- OpenAPI 3.0 JSON: `GET /api/docs.json`
- Postman Collection: [`docs/FinSight_Postman_Collection.json`](./docs/FinSight_Postman_Collection.json)

---

## Production Deployment Guide

1. **PostgreSQL (Managed – Neon / Supabase / Render PostgreSQL)**:
   - Provision a PostgreSQL instance and obtain `DATABASE_URL`.
   - Run `npx prisma migrate deploy` and optionally `npm run prisma:seed`.
2. **Python Analytics Service (Render or Railway)**:
   - Root directory: `analytics-service`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Env vars: `ANALYTICS_INTERNAL_API_KEY`, optional `OPENAI_API_KEY` / `GEMINI_API_KEY`.
3. **Node.js Backend (Render or Railway)**:
   - Root directory: `backend`
   - Build command: `npm ci && npx prisma generate && npm run build`
   - Start command: `npx prisma migrate deploy && npm start`
   - Env vars: `NODE_ENV=production`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`, `ANALYTICS_SERVICE_URL`, `ANALYTICS_INTERNAL_API_KEY`.
4. **Frontend (Vercel)**:
   - Root directory: `frontend`
   - Build command: `npm run build`, Output directory: `dist`
   - Env vars: `VITE_API_BASE_URL=https://<your-backend-domain>/api`

---

## Screenshots (Placeholders)
- `[Dashboard Overview – Light & Dark Themes]`
- `[Expenses & Auto-Categorization Modal]`
- `[Budgets & Threshold Alerts]`
- `[Python Analytics, Anomalies & Next-Month Forecast]`
- `[AI Financial Assistant & PDF/CSV Reports]`
