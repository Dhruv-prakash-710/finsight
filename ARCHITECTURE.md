# FinSight – System Architecture & Design Blueprint

## 1. System Architecture

FinSight follows a clean 3-tier microservices-oriented architecture with strict user data isolation:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Client (React + Vite + TS)                      │
│  Tailwind CSS · shadcn/ui · Recharts · TanStack Query · React Hook Form│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / REST + JWT Bearer
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  Node.js / Express / TypeScript API                    │
│  Auth (JWT + Refresh Rotation) · Zod Validation · Prisma ORM · Swagger │
│  Rate Limiting · CORS · CSV / PDF Report Generator · AI Guardrails     │
└──────────────────┬───────────────────────────────────┬─────────────────┘
                   │ Prisma (TCP/SQL)                  │ HTTP + Internal Key
                   ▼                                   ▼
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│        PostgreSQL 16+            │  │   Python FastAPI Analytics/ML    │
│  7 Normalized Tables             │  │  Pandas · NumPy · Scikit-learn   │
│  DECIMAL(12,2) Monetary Storage  │  │  Auto-Categorizer · Forecasting  │
│  Strict User Foreign Keys        │  │  Anomaly Detection · AI Fallback │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

### Key Architectural Principles
1. **Single Data Gatekeeper**: Only the Node.js API connects directly to PostgreSQL via Prisma. Every query scopes records by `req.user.id` derived from a verified JWT access token.
2. **Stateless Compute Offload**: The Python FastAPI service receives strictly sanitized, single-user transaction payloads from the Node.js API (never raw credentials or cross-user tables) to perform Pandas/NumPy aggregations, Scikit-learn categorization, IsolationForest anomaly detection, Ridge/trend forecasting, and AI insight generation.
3. **Refresh Token Rotation**: Refresh tokens are hashed (SHA-256) in `refresh_tokens` with a `family_id`. Reuse of a revoked refresh token revokes the entire token family.
4. **Monetary Precision**: All monetary amounts are stored as PostgreSQL `DECIMAL(12, 2)`.
5. **AI Safety & Transparency**:
   - External LLM calls (OpenAI/Gemini) are optional; deterministic analytical fallback works offline with zero paid keys.
   - Responses explicitly separate **Calculated Facts** from **AI-Generated Interpretations**.
   - Guardrails block investment, loan, and tax advice.

---

## 2. Folder Structure

```
finance-management-system/
├── .env.example
├── .gitignore
├── ARCHITECTURE.md
├── DEVELOPMENT.md
├── README.md
├── docker-compose.yml
├── docs/
│   └── FinSight_Postman_Collection.json
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── validators/
│   │   └── utils/
│   └── tests/
├── analytics-service/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── schemas.py
│   │   ├── services/
│   │   │   ├── categorizer.py
│   │   │   ├── analytics.py
│   │   │   ├── forecasting.py
│   │   │   └── ai_assistant.py
│   └── tests/
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css
        ├── api/
        ├── components/
        │   ├── ui/
        │   ├── layout/
        │   └── charts/
        ├── context/
        ├── hooks/
        ├── pages/
        ├── types/
        └── utils/
```

---

## 3. PostgreSQL Database Schema (7 Core Tables)

1. **`users`**: `id`, `email` (unique), `password_hash`, `full_name`, `currency`, `monthly_income_goal` (`DECIMAL(12,2)`), `reset_token_hash`, `reset_token_expires_at`, `created_at`, `updated_at`.
2. **`categories`**: `id`, `user_id` (nullable FK -> `users.id`), `name`, `type` (`EXPENSE` | `INCOME`), `color`, `icon`, `is_default`, `created_at`, `updated_at`. Unique `(user_id, name, type)`.
3. **`transactions`**: `id`, `user_id` (FK -> `users.id`), `category_id` (FK -> `categories.id`), `title`, `amount` (`DECIMAL(12,2)`), `type` (`INCOME` | `EXPENSE`), `description`, `transaction_date`, `payment_method`, `merchant_name`, `ai_predicted_category`, `ai_confidence` (`DECIMAL(5,4)`), `created_at`, `updated_at`. Indexed on `(user_id, transaction_date)` and `(user_id, category_id)`.
4. **`budgets`**: `id`, `user_id` (FK -> `users.id`), `category_id` (nullable FK -> `categories.id` for overall monthly budget), `month`, `year`, `amount` (`DECIMAL(12,2)`), `created_at`, `updated_at`. Unique `(user_id, category_id, month, year)`.
5. **`financial_insights`**: `id`, `user_id` (FK -> `users.id`), `insight_type`, `period_label`, `title`, `facts_json`, `interpretation`, `recommendations_json`, `model_used`, `created_at`.
6. **`categorization_feedback`**: `id`, `user_id` (FK -> `users.id`), `transaction_id` (nullable FK -> `transactions.id`), `input_text`, `merchant_name`, `predicted_category`, `predicted_confidence` (`DECIMAL(5,4)`), `corrected_category`, `created_at`.
7. **`refresh_tokens`**: `id`, `user_id` (FK -> `users.id`), `token_hash` (unique), `family_id`, `expires_at`, `revoked_at`, `replaced_by_token_hash`, `created_at`.

---

## 4. Development Roadmap

- **Stage 1**: Workspace scaffolding, docs, env & Docker layout
- **Stage 2**: Prisma schema, PostgreSQL migrations & realistic demo seed data
- **Stage 3**: Node.js Express TypeScript API (Auth, CRUD, Budgets, Validation, Swagger)
- **Stage 4**: Python FastAPI Analytics/ML service (Categorization, Pandas Analytics, Anomaly Detection, Forecasting, AI Assistant)
- **Stage 5**: Backend integration of Python service, Reports (PDF/CSV), AI endpoints
- **Stage 6**: React + Vite + Tailwind + shadcn/ui + Recharts frontend application
- **Stage 7**: Automated test suites (Vitest/RTL, Supertest, Pytest)
- **Stage 8**: Docker Compose, Vercel/Render/Railway deployment config, Postman collection & README
