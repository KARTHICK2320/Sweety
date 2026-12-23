# Sweety API server

Node.js, Express and PostgreSQL backend for the Sweety Blood Glucose Tracker assignment. The API uses parameterized SQL through `pg`; it does not use an ORM.

## API contract found in the current frontend

| Method and URL | Request from the current React app | Response used by the current React app | Authentication |
|---|---|---|---|
| `POST /auth/register` | No request is made. Register currently creates a local demo session. | No response currently consumed. Backend contract below returns `{token,user:{id,name,email}}`. | Bearer token returned for subsequent requests |
| `POST /auth/login` | No request is made. Login currently checks the local demo credentials. | No response currently consumed. Backend contract below returns `{token,user}`. | Public |
| `GET /readings` | No request is made. Readings are loaded and saved by the browser `useReadings` hook. | The hook uses local storage objects with `id`, `date`, string `slot`, and numeric `value`. | Bearer token in the backend contract |
| `POST /readings`, `PUT /readings/:id`, `DELETE /readings/:id` | No request is made. The form submits to local callbacks. | No API response currently consumed. | Bearer token in the backend contract |
| `GET /reports?date=YYYY-MM-DD` | No request is made. Daily, Month-to-date and Previous Month reports are calculated from local readings. | Current cards use `highest`, `lowest`, `average`, `count`; the Daily card also lists readings. | Bearer token in the backend contract |
| `GET /reports/range?from=YYYY-MM-DD&to=YYYY-MM-DD` | This is the only API call currently made. It sends `Accept: application/json` and does not send `Authorization`. | Expects `{from,to,highest,lowest,average,count,readings}`. For non-2xx JSON responses it displays the `message` field; a 401 sends the user to Login. | The route requires a bearer token, so the unchanged current frontend receives 401 here |
| `GET /health` | No request is made by the frontend. | No response currently consumed. | Public |

The current frontend stores the signed-in demo user's display name and email in `localStorage` under `sweety-demo-user`; the default name is `Demo user`. It does not store a JWT or attach an authorization header. Reading data is stored under `sweety-mock-readings:<email>`. The reading form enforces an 8-character password on Register, so the backend uses the same minimum.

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

2. In this `sweety-backend` folder, copy `.env.example` to `.env`. Put your local PostgreSQL password into both connection URLs. Keep `TEST_DATABASE_URL` pointed at `sweety_test`, not `sweety`. Set a private random `JWT_SECRET`; do not commit `.env`.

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

- The API uses the frontend's string time-slot labels on the wire and integer slot IDs in PostgreSQL.
- Optional extra: pagination on GET /readings.
- Optional extra: custom date-range report (max 366 days).
- The React app in this workspace still uses local demo authentication and local readings, and does not send a bearer token. The backend therefore cannot replace those local paths without frontend changes. The one existing custom-range request also omits the token and will correctly receive 401. The frontend was kept unchanged as requested.
- The earlier HTML/JSON parse error came from the frontend calling a relative reports URL while Vite served the frontend and had no API proxy configured. Vite's SPA fallback returned `index.html` for that unknown API request. The backend routes here return JSON; a frontend API base/proxy and token wiring would be needed for an integrated run.
- The frontend's demo password is `sweety123`, while the requested backend seed password is `demo1234`; this is documented rather than changing frontend behavior.
- With more time, I would add rate limiting, structured request logging with secret redaction, and a frontend-auth integration after the frontend can be changed.
