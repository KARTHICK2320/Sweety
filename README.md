# Sweety – Blood Glucose Tracker

Sweety is a full-stack demonstration project for the Kenpath Junior Full Stack Developer assignment. It records glucose readings by date and time slot and summarizes them in Daily, Month-to-date, Previous Month, and custom date-range reports.

## Technology stack

- Frontend: React, JavaScript, Vite, React Router, CSS, Lucide React
- Backend: Node.js, Express, PostgreSQL (`pg` with parameterized SQL), bcryptjs, JWT
- Tests: Node.js test runner and Vitest for the frontend; Jest and Supertest for the backend

For PowerShell commands to open and locate frontend components, see [the component command-line reference](./sweety-frontend/COMPONENT-CLI-REFERENCE.md).

## Prerequisites

- Node.js 20.19+ or 22.12+ (the frontend uses Vite 8)
- npm
- PostgreSQL running locally
- pgAdmin 4 or SQL Shell (psql) to create databases

## Create the PostgreSQL databases

Connect to your local PostgreSQL server in pgAdmin and open Query Tool while connected to the default `postgres` database. Create one application database and a separate test database:

```sql
CREATE DATABASE sweety;
CREATE DATABASE sweety_test;
```

The test suite clears data from `sweety_test` between tests. Do not point `TEST_DATABASE_URL` at a database whose data you need to keep.

## Configure and run the backend

Start the local PostgreSQL service before starting the API. Confirm that the `sweety` database has been initialized and seeded by following the database setup below.

From the repository root, install backend dependencies, make a private environment file, and open it for editing:

```powershell
cd sweety-backend
npm install
Copy-Item .env.example .env
notepad .env
```

Set `DATABASE_URL` to the `sweety` database and `TEST_DATABASE_URL` to `sweety_test`. Replace `replace_with_your_postgres_password` in both URLs with your local PostgreSQL password (URL-encode special characters if needed) and set `JWT_SECRET` to a long private value. Set `PORT=3000`, `CORS_ORIGIN=http://localhost:5173`, and `APP_TIMEZONE=Asia/Kolkata`. Keep `.env` local; it is ignored by Git.

On a fresh database, run `db:init` first. The seed script requires the `users` and `readings` tables created by that step; running `db:seed` before initialization fails with `relation "users" does not exist`.

Create the schema and seed the demo account and sample readings in this order:

```powershell
npm run db:init
npm run db:seed
```

Start the API server:

```powershell
npm run dev
```

The backend listens at `http://localhost:3000` by default. Keep this terminal open while using the API. Stop it with Ctrl+C.

## Install and run the frontend

Start the frontend after the backend in a second terminal at the repository root:

```powershell
cd sweety-frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend API URL defaults to `http://localhost:3000`; change `VITE_API_URL` in the local `.env` only if the backend is running elsewhere. Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

## Demo login

The backend seed account is:

- Email: `demo@sweety.app`
- Password: `demo1234`

The frontend uses the backend seed account and JWT login.

## API endpoints

Protected endpoints require `Authorization: Bearer <token>`. Dates are sent as `YYYY-MM-DD`. API errors use JSON `{ "message": "..." }`; unknown routes return a JSON 404.

| Method and path | Request / behavior | Success response |
|---|---|---|
| `POST /auth/register` | JSON `{name,email,password}`; password minimum is 8 characters | `201 {token,user:{id,name,email}}` |
| `POST /auth/login` | JSON `{email,password,remember?}` | `200 {token,user:{id,name,email}}` |
| `GET /health` | Public health check | `{status:"ok"}` |
| `GET /readings` | Protected; optional `date`, `from`, and `to` filters. With no pagination parameters it returns all matching user readings as a plain array. | `[{id,date,slot,value}]` |
| `GET /readings?page=1&limit=20` | Protected; optional filters also work. Limit range is 1–100; stable order is date descending, slot ascending, then ID ascending. | `{data:[...],page,limit,total,totalPages}` |
| `POST /readings` | Protected; JSON `{date,slot,value}` | `201 {id,date,slot,value}` |
| `PUT /readings/:id` | Protected; JSON `{date,slot,value}` | `200 {id,date,slot,value}` |
| `DELETE /readings/:id` | Protected | `204` with no response body |
| `GET /reports?date=YYYY-MM-DD` | Protected; date is optional and defaults to today in `APP_TIMEZONE`. | `{daily,monthToDate,previousMonth}` |
| `GET /reports/range?from=YYYY-MM-DD&to=YYYY-MM-DD` | Protected; inclusive dates, maximum 366 days. | `{from,to,highest,lowest,average,count,readings}` |

Reading and report data are scoped to the authenticated user. Reading slots are returned as `Morning (fasting)`, `After breakfast`, `After lunch`, or `After dinner`. Summary reports return `highest`, `lowest`, `average`, and `count`; empty periods have a zero count and null summary values.

## Tests and production build

Run frontend tests and create its production build from `sweety-frontend`:

```powershell
cd sweety-frontend
npm test
npm run build
```

Run backend integration and date-range tests from `sweety-backend` after configuring both database URLs:

```powershell
cd sweety-backend
npm test
```

Backend tests initialize the schema and clear tables in `sweety_test`; they do not use the `sweety` application database.

## Notes and assumptions

- Today's date is evaluated using `Asia/Kolkata` (`APP_TIMEZONE` defaults to `Asia/Kolkata`).
- Empty or whitespace-only glucose values return `"Please enter a glucose value."`.
- Any other invalid glucose value (including `39`, `601`, `120.5`, and `abc`) returns `"Value must be between 40 and 600 mg/dl."`. Valid values are whole numbers from `40` to `600` inclusive. Both frontend and backend enforce this same rule.
- Minimum password length enforced by backend registration validation is `8` characters (matching the frontend Register form).
- Reading slots are stored in PostgreSQL as integers `0` to `3` (`SMALLINT CHECK (slot BETWEEN 0 AND 3)`), while the API exchanges the four readable slot labels (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`).
- API dates are plain `YYYY-MM-DD` strings stored as PostgreSQL `DATE` values and returned in the same format.
- The frontend stores its JWT and user profile in `localStorage` only when “Remember me” is selected; otherwise it uses `sessionStorage`. Readings and reports are always loaded from the authenticated API, not stored in browser storage.
- The application is not currently deployed.
- With more time, the application could be hosted using managed PostgreSQL, along with deployment configuration and a production security review.

### Optional features implemented

- **Optional:** Pagination on `GET /readings` (`?page=&limit=`, limit `1–100`).
- **Optional:** Custom Period Report (`GET /reports/range?from=&to=`, inclusive date range up to 366 days).
- **Optional:** Month-to-date trend line chart rendered below the four Month-to-date statistics boxes.
- **Optional:** Remember Me login persistence (`localStorage` + 30-day JWT when checked; `sessionStorage` + 1-day JWT otherwise).
- **Optional:** Light and dark theme toggle.
- **Optional:** Time-of-day reading slot suggestions on the Readings form.
