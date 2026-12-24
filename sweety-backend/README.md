# Sweety API server

Node.js, Express and PostgreSQL backend for the Sweety Blood Glucose Tracker assignment. The API uses parameterized SQL through `pg`; it does not use an ORM.

## Frontend integration

The React app uses this API for registration, login, readings, and reports. Protected calls send the JWT as a bearer token. `VITE_API_URL` defaults to `http://localhost:3000`; set backend `CORS_ORIGIN` to `http://localhost:5173` for the Vite development server. The frontend keeps the JWT and user profile in local storage only when “Remember me” is selected, and otherwise uses session storage. Reading data remains in PostgreSQL.

### Backend API responses

All dates use `YYYY-MM-DD`. Slot values in PostgreSQL are stored as `0` to `3`, but the API sends the frontend's exact slot names: `Morning (fasting)`, `After breakfast`, `After lunch`, and `After dinner`.

| Method and URL | Request | Success response | Auth |
|---|---|---|---|
| `POST /auth/register` | `{name,email,password}` | `201 {token,user:{id,name,email}}` | Public |
| `POST /auth/login` | `{email,password,remember?}` | `200 {token,user:{id,name,email}}` | Public |
| `GET /readings` | Optional `date`, `from`, `to`. Without `page` and `limit`, returns the user's readings as a plain array. | Plain array of `{id,date,slot,value}` | Required |
| `GET /readings?page=1&limit=20` | Optional pagination and date filters. Limit is at most 100. | `{data:[{id,date,slot,value}],page,limit,total,totalPages}` | Required |
| `POST /readings` | `{date,slot,value}` | `201 {id,date,slot,value}` | Required |
| `PUT /readings/:id` | `{date,slot,value}` | `200 {id,date,slot,value}` | Required |
| `DELETE /readings/:id` | None | `204` | Required |
| `GET /reports?date=YYYY-MM-DD` | `date` optional; defaults to today in `APP_TIMEZONE` | `{daily,monthToDate,previousMonth}`; each report has summary fields, and Daily includes readings | Required |
| `GET /reports/range?from=YYYY-MM-DD&to=YYYY-MM-DD` | Inclusive date range, maximum 366 days | `{from,to,highest,lowest,average,count,readings}` | Required |
| `GET /health` | None | `{status:"ok"}` | Public |

Every API error is JSON: `{ "message": "..." }`. Unknown routes return JSON 404. Reading and report queries always filter by the authenticated user ID.

## Local PostgreSQL setup on Windows

1. Install and start PostgreSQL locally. No Docker is needed. Open **SQL Shell (psql)** from the Start menu, connect as your PostgreSQL administrator, and create two separate databases:

   ```sql
   CREATE DATABASE sweety;
   CREATE DATABASE sweety_test;
   ```

   You can run these statements in pgAdmin's Query Tool connected to the default `postgres` database as well.

2. In this `sweety-backend` folder, copy `.env.example` to `.env`. Replace `replace_with_your_postgres_password` in both connection URLs with your local PostgreSQL password (URL-encode special characters if needed). Keep `TEST_DATABASE_URL` pointed at `sweety_test`, not `sweety`. Set `JWT_SECRET` to a long random private value, and keep `PORT=3000`, `CORS_ORIGIN=http://localhost:5173`, and `APP_TIMEZONE=Asia/Kolkata`. Do not commit `.env`.

3. From the `sweety-backend` folder, install packages, initialize the schema, then seed the database. **Always run `db:init` before `db:seed` on a fresh database.** The seed script inserts the demo user into the existing `users` table and does not create the schema itself.

   ```powershell
   npm install
   npm run db:init
   npm run db:seed
   ```

4. Start the server:

   ```powershell
   npm run dev
   ```

   It listens on `http://localhost:3000` by default. `CORS_ORIGIN` defaults to `http://localhost:5173`.

5. Run Jest and Supertest against the separate test database:

   ```powershell
   npm test
   ```

   Tests apply the schema and clear `users` and `readings` in `TEST_DATABASE_URL` before each test. Never point that variable at a database with data you want to keep.

## Seed account and endpoint check

`npm run db:seed` safely creates or refreshes the demo account `demo@sweety.app` with password `demo1234`, plus 45 days of sample readings.

In PowerShell, with the server running:

```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/login -ContentType 'application/json' -Body (@{ email = 'demo@sweety.app'; password = 'demo1234' } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod -Uri 'http://localhost:3000/readings?page=1&limit=20' -Headers $headers
Invoke-RestMethod -Uri 'http://localhost:3000/reports' -Headers $headers
```

## Notes and assumptions

- Today's date is evaluated using `Asia/Kolkata` (`APP_TIMEZONE` defaults to `Asia/Kolkata`).
- Empty or whitespace-only glucose values return `"Please enter a glucose value."`. Any other invalid glucose value (including `39`, `601`, `120.5`, and `abc`) returns `"Value must be between 40 and 600 mg/dl."`. Valid values are whole numbers from `40` to `600` inclusive. Both frontend and backend enforce this same rule.
- Minimum password length enforced by backend registration validation is `8` characters (matching the frontend Register form).
- The API uses the frontend's string time-slot labels on the wire and integer slot IDs `0` to `3` in PostgreSQL (`SMALLINT CHECK (slot BETWEEN 0 AND 3)`).
- Optional: pagination on `GET /readings` (`?page=&limit=`, limit `1–100`).
- Optional: custom date-range report (`GET /reports/range?from=&to=`, inclusive range up to 366 days).
- The React app sends API requests to `VITE_API_URL` (default `http://localhost:3000`) and expects the Vite origin `http://localhost:5173` in `CORS_ORIGIN` during local development.
- The frontend uses session storage by default and local storage when “Remember me” is selected. It does not persist reading data in browser storage.
- The old HTML response happened when Vite received an API request as a relative frontend URL and returned its SPA fallback. The configured absolute API base now sends those requests to Express.
- The application is not currently deployed. With more time, I would host it using managed PostgreSQL, add rate limiting, and add structured request logging with secret redaction.
