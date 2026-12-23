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

From the repository root, install backend dependencies, make a private environment file, and open it for editing:

```powershell
cd sweety-backend
npm install
Copy-Item .env.example .env
notepad .env
```

Set `DATABASE_URL` to the `sweety` database and `TEST_DATABASE_URL` to `sweety_test`. Replace `replace_me` with your local PostgreSQL password and set `JWT_SECRET` to a long private value. Keep `.env` local; it is ignored by Git. The other values in `.env.example` are suitable local defaults.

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

Open a second terminal at the repository root:

```powershell
cd sweety-frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

## Demo login

The backend seed account is:

- Email: `demo@sweety.app`
- Password: `demo1234`

The current frontend still uses local demo authentication and its mock Login accepts `sweety123`. It is not wired to the backend JWT flow yet; see Notes below.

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

- `APP_TIMEZONE` defaults to `Asia/Kolkata`; the backend uses it to decide what “today” means.
- Registration requires a password of at least 8 characters, matching the existing frontend form.
- PostgreSQL stores time slots as integers 0–3; the API uses the four readable slot strings listed above.
- API dates are plain `YYYY-MM-DD` strings. The database stores them as PostgreSQL `DATE` values and the API returns the same string format.
- The frontend currently uses local demo authentication and browser-stored mock readings. It does not store or send the backend JWT, and its mock Login password is `sweety123`, while the backend seed password is `demo1234`. The custom-range report request also does not send a token. Therefore the existing frontend is not yet fully integrated with this backend; backend protected endpoints correctly require authentication.
- With more time, I would connect the existing frontend authentication and reading/report services to the API, then verify the integrated flow in a browser. I would also add deployment configuration and security review for production use.
