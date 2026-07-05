# Hexa Assess

A futuristic-yet-classic assessment platform: admins build a categorized, multi-difficulty question
bank (with Excel bulk upload) and configurable assessment templates; assessees take timed, randomized
exams; admins get a leaderboard, dashboard, and per-attendee reports.

- **Backend**: Django 6 + Django REST Framework, JWT auth, SQLite (default) or Azure SQL via env config.
- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS v4, TanStack Query, Zustand, React Router, Recharts.

## Architecture at a glance

```
backend/
  config/            Django project settings (env-driven DB switch), urls, JWT config
  apps/
    accounts/         Custom User (role: ADMIN/ASSESSEE), AuthService boundary, JWT login/refresh/me
    assessments/      Topic, Question, AnswerOption models + Excel bulk upload (dry-run then commit)
    exams/            AssessmentTemplate, ExamSession lifecycle, question-selection + scoring services
    reporting/        Leaderboard, dashboard, attendee-report endpoints (portable ORM aggregation)
frontend/
  src/
    api/              Typed axios client, authClient (auth boundary), React Query hooks per domain
    store/             Zustand auth store (persisted to localStorage)
    pages/admin/       Questions, bulk upload, topics, templates, dashboard, leaderboard, attendees
    pages/exam/         Exam start, timed question player, results
    components/         Layout/nav, protected route guard, shared UI primitives
```

### Auth is isolated for a future Azure AD swap

All login/token logic goes through two single choke points:

- Backend: `apps/accounts/services.py` — `AuthService.authenticate_local()` / `issue_tokens()`
- Frontend: `src/api/authClient.ts` — `login()` / `logout()` / `fetchMe()`

Every other module calls only through these. Swapping to Azure AD / MSAL later means replacing the
insides of these two files — no other call site changes.

### Database is switchable via environment only

`DB_ENGINE=sqlite` (default) needs zero setup. Setting `DB_ENGINE=mssql` and filling in the
`DB_*` variables points the same codebase at a managed Azure SQL database via `mssql-django` +
`pyodbc` — no code changes, no infra provisioning included in this repo.

## Prerequisites

- Python 3.12+
- Node.js 20+
- (Only for Azure SQL) [Microsoft ODBC Driver 18 for SQL Server](https://learn.microsoft.com/sql/connect/odbc/download-odbc-driver-for-sql-server)

## Backend setup

```bash
cd backend
python -m venv venv
./venv/Scripts/activate        # Windows; use `source venv/bin/activate` on macOS/Linux
pip install -r requirements.txt
cp .env.example .env           # defaults to DB_ENGINE=sqlite, works with no edits
python manage.py migrate
python manage.py seed_demo_data   # creates demo admin/assessee users, topics, ~600 questions, a template
python manage.py runserver 8000
```

Seeded accounts:

| Role      | Username    | Password       |
|-----------|-------------|----------------|
| Admin     | `admin`     | `Admin@12345`  |
| Assessee  | `assessee1` | `Assessee@12345` |

Run backend tests:

```bash
pytest
```

### Switching to Azure SQL

Edit `backend/.env`:

```
DB_ENGINE=mssql
DB_NAME=hexa_assess
DB_USER=hexa_admin
DB_PASSWORD=...
DB_HOST=your-server.database.windows.net
DB_PORT=1433
DB_ODBC_DRIVER=ODBC Driver 18 for SQL Server
```

Then `python manage.py migrate` against the Azure SQL database and restart the server. No other
code changes are required — reporting queries use only portable Django ORM aggregation
(`annotate`/`values`/`Avg`/`Count`), not raw SQL.

## Frontend setup

```bash
cd frontend
npm install
npm run dev -- --port 5173
```

The dev server proxies `/api` to `http://127.0.0.1:8000`, so both servers must be running. Open
`http://localhost:5173`.

## Using the app

1. Log in as `admin` to reach the admin console:
   - **Topics** — add/view question dimensions.
   - **Questions** — filter/search the bank, create/edit a question (exactly 3 of 4+ options must be
     marked correct).
   - **Bulk Upload** — download the `.xlsx` template, fill it in, validate (dry run) before committing.
   - **Templates** — configure total questions, minimum topic spread, duration, difficulty mix
     (must sum to 100), and scoring rules (points awarded per 0–3 correct options selected).
   - **Dashboard / Leaderboard / Attendees** — metrics, rankings, and a full attendee list drilling
     into a question-by-question review of any submitted session.
2. Log in as `assessee1` (or any ASSESSEE user) to reach **Start Assessment**, launch a template, answer
   the timed, randomized question set (autosaved per question, no penalty for wrong extra selections),
   submit, and view the scored result breakdown.

The exam countdown is enforced server-side (`expires_at` fixed at session start) — the frontend timer
is a display only; refreshing or manipulating the client clock cannot extend the exam.

## Configuration reference

`backend/.env` (see `.env.example`):

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | Django signing key |
| `DEBUG` | Django debug mode |
| `ALLOWED_HOSTS` | Django allowed hosts |
| `CORS_ALLOWED_ORIGINS` | Origins allowed to call the API (defaults include the Vite dev server) |
| `DB_ENGINE` | `sqlite` or `mssql` |
| `DB_NAME`/`DB_USER`/`DB_PASSWORD`/`DB_HOST`/`DB_PORT`/`DB_ODBC_DRIVER` | Only used when `DB_ENGINE=mssql` |

Per-template settings (admin-editable in **Templates**, no code changes needed):

- `total_questions` (default 60), `min_topics` (default 8), `duration_minutes` (default 90)
- `difficulty_mix` — percentages per COMPLEX/MEDIUM/EASY, must sum to 100 (default 30/30/40)
- `scoring_rules` — points awarded for 0/1/2/3 correct options selected (default 0 / 0.3 / 0.6 / 1.0),
  with no penalty for also selecting an incorrect option
