# Village Data Collection System — DataSync Pro (MERN Monorepo)

A production-ready **three-application monorepo** for collecting personal, family, and business information from village residents (public form) and managing/reviewing submissions (admin dashboard), with a shared REST API backend and MongoDB persistence.

## Architecture

```
                 ┌────────────────────┐
                 │   frontend (:5173) │
                 │  Public User Form  │
                 └─────────┬──────────┘
                           │ HTTP /api
                           ▼
                 ┌────────────────────┐
                 │   backend (:5000)  │
                 │  Express + Mongo   │
                 └─────────┬──────────┘
                           │
                           ▼
                 ┌────────────────────┐
                 │  MongoDB Database  │
                 └─────────▲──────────┘
                           │ HTTP /api
                 ┌─────────┴──────────┐
                 │ admin-panel (:5174)│
                 │  Admin Dashboard   │
                 └────────────────────┘
```

All three apps run independently with their own `package.json`, `.env`, and dev cycles. Public and admin use separate origins; only the backend talks to the database.

## What's Included

### frontend/ — Public User Application (port **5173**)
- Mobile-first 7-step form flow: **Personal → Address → Family Members → Business/Work → Children → Additional → Review & Submit**
- Success confirmation page with Submission ID
- Form validation (name + mobile required, email/mobile regex)
- Submits to `POST /api/family/submit` (public endpoint, rate-limited)
- **Contains no admin code, no admin routes, no admin tokens** — safe to ship publicly.

### admin-panel/ — Admin Dashboard (port **5174**)
- Admin login at `/login` (JWT-based auth, bcrypt password hashing)
- **Dashboard** — Total Records, Today's Submissions, Business Owners, Professionals / Children counts, Recent Submissions table
- **Excel round trip** — download all family records, preview `.xlsx` / `.xls` updates, and confirm additions or updates from the dashboard
- **Records** — search, state/city/occupation/business-type filters, pagination, CSV + Excel export
- **Record Detail** — collapsible sections for Personal, Address, Family, Business, Children, Additional info; status badge
- **Analytics** — bar charts (Recharts) for by-State, by-City, by-Occupation
- Protected routes: unauthenticated visits to `/dashboard`, `/families`, `/analytics` redirect to `/login`
- Logout button (clears token + redirect)

### backend/ — Express REST API (port **5000**)
- **Public**
  - `POST /api/family/submit` — create a family submission record (rate-limited; family-member mobile numbers are **not** required to be unique)
  - `GET  /api/health` — service status + DB connection check
- **Public accounts** (`/api/users`) — the app's own user accounts
  - `POST /api/users/register` — create an account; the mobile number is normalized to E.164 and must be unique across accounts
  - `POST /api/users/login` — sign in; returns a user JWT (`typ: 'user'`)
  - `GET  /api/users/me` — read the signed-in profile
  - `PUT  /api/users/me` — update the signed-in profile (keeping your own number is always allowed)
- **Admin auth**
  - `POST /api/admin/login` — returns JWT (rate-limited)
- **Admin protected** (all require JWT via `Authorization: Bearer <token>`)
  - `GET    /api/admin/dashboard/stats` — dashboard cards + charts data
  - `GET    /api/admin/families` — paginated list with search + filters
  - `GET    /api/admin/families/:id` — single record full detail
  - `PUT    /api/admin/families/:id` — update a record
  - `DELETE /api/admin/families/:id` — delete a record (requires `admin`/`superadmin` role)
  - `GET    /api/admin/export` — full filtered row set for client-side Excel/CSV/PDF generation
  - `GET    /api/export/excel` — download all records in a round-trip workbook (or an empty-data template)
  - `POST   /api/import/excel/preview` — validate and preview an `.xlsx` / `.xls` workbook without saving
  - `POST   /api/import/excel/confirm` — apply a validated preview, matching existing records by `submissionId`
- Security: Helmet, CORS allow-list, Mongo sanitization, bcrypt, JWT, express-rate-limit, mongoose validation + unique indexes
- DB models: `Family` (submissions), `Admin` (dashboard users), `User` (public accounts), `FamilyKey` (optional key-based gating)
- On startup, the backend removes a legacy unique index on the main mobile number so it does not block later submissions using that number.
- Seed scripts: `seed:admin` — creates first superadmin from `.env`
- Migration scripts: `migrate:mobile`, `migrate:mobile:apply`
- Tests: run `npm test` from `backend/` (Node's built-in runner; DB-backed tests connect to `TEST_MONGO_URI` and auto-skip when no database is reachable)

## Prerequisites

- Node.js 20.11+ (the suite runs with `--test-concurrency=1`; Node 18 reached end-of-life in April 2025).
- A MongoDB deployment. **MongoDB Atlas recommended** — it is already a replica set and requires no extra infrastructure.

## Quick Start (3 terminals)

```bash
# ── Terminal 1: Backend ─────────────────────────────────────────
cd backend
cp .env.example .env   # then fill in MONGO_URI + JWT_SECRET (Windows: copy .env.example .env)
npm install
npm run seed:admin   # one-time: creates admin@example.com / ChangeMe123!
npm run dev          # → http://localhost:5000

# ── Terminal 2: Public Frontend ─────────────────────────────────
cd frontend
npm install
npm run dev          # → http://localhost:5173

# ── Terminal 3: Admin Panel ─────────────────────────────────────
cd admin-panel
npm install
npm run dev          # → http://localhost:5174
```

Then:
- Visit **http://localhost:5173** → fill out the 7-step form → submit → get a Submission ID.
- Visit **http://localhost:5174/login** → sign in with admin creds → dashboard shows your new submission.

## Production Builds

```bash
cd frontend    && npm run build   # -> dist/ (deploy static)
cd admin-panel && npm run build   # -> dist/ (deploy static)
cd backend     && npm start       # deploy Node host: Render, Railway, Fly.io, etc.
```

Frontend + Admin panel can be hosted on Vercel/Netlify as static sites. Backend needs a Node host.

For production, copy `backend/.env.example` to the backend host's environment settings,
and copy the frontend and admin-panel `.env.example` files to `.env.production` locally or
configure the same values in the hosting provider. Production startup rejects placeholder
JWT secrets, localhost CORS origins, and missing MongoDB configuration.

Run `npm run seed:admin` once from `backend` with the production database configured, then
remove the seed password from the host environment. Existing seeded admins are backfilled
with `SEED_ADMIN_MOBILE` if their mobile number is missing.

## Environment Variables

### `backend/.env`
The authoritative list lives in [`backend/.env.example`](backend/.env.example). Core values:

```
PORT=5000
NODE_ENV=development
HOST=0.0.0.0
MONGO_URI=mongodb://localhost:27017/family_business_db
# Optional: override Node's DNS servers for Atlas SRV lookup timeouts (comma-separated IP addresses)
# MONGO_DNS_SERVERS=1.1.1.1,8.8.8.8
JWT_SECRET=replace_this_with_a_long_random_string_at_least_32_chars
JWT_EXPIRES_IN=8h
USER_JWT_EXPIRES_IN=30d
CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174
DEFAULT_PHONE_COUNTRY=IN
SEED_ADMIN_NAME=Super Admin
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=ChangeMe123!
SEED_ADMIN_MOBILE=9876543210
```

- `CLIENT_ORIGIN` is a **comma-separated** list. In production set it to your real public-facing and admin-facing domains.
- `DEFAULT_PHONE_COUNTRY` is the country assumed when a mobile number is entered **without** an explicit `+` country code (default `IN`). Numbers that already start with `+` are never reinterpreted.
- If local startup reports `querySrv ETIMEOUT` or `querySrv ECONNREFUSED` for Atlas, add `MONGO_DNS_SERVERS=1.1.1.1,8.8.8.8` to `backend/.env` and restart the backend. If it persists, check your network, VPN, or firewall DNS settings.
- **Rotate `JWT_SECRET`** and change the seeded admin password before going live. Remove `SEED_ADMIN_PASSWORD` from the host environment after first run.

### `frontend/.env`
```
VITE_API_URL=http://localhost:5000/api
```

### `admin-panel/.env`
```
VITE_API_URL=http://localhost:5000/api
```

All `.env` files are gitignored. Never commit them.

## Mobile number uniqueness (accounts)

Every **account** (`User`, and seeded `Admin` users) has a unique mobile number. This is enforced twice:

1. **Application layer** — `backend/utils/phone.js` normalizes input with `libphonenumber-js` to E.164 before comparing or saving, so `9876543210`, `09876543210`, `+91 98765 43210` and `+919876543210` are all treated as the same number. The controller pre-checks for an existing owner **and** catches duplicate-key errors (code `11000`) to close the race between two simultaneous registrations.
2. **Database layer** — a unique MongoDB index on `users.mobileNumber` (and `admins.mobileNumber`) is the final guard.

Behaviour:
- Registering or updating to a number owned by **another** account returns **HTTP 409** with the exact message `This mobile number is already registered. Please use a different mobile number.` and code `MOBILE_TAKEN`. The rest of the form data is left intact on the client.
- A user updating their profile **may keep their own** number; only another account's number is rejected.
- Family-member mobile numbers inside a submission (`Family.familyMembers[].mobileNumber`) are **not** unique — only accounts are.
- Unparseable numbers are rejected with HTTP 400 before uniqueness is checked.

### Duplicate mobile resolution

The migration script **never deletes, merges or overwrites** data. It reports first:

```bash
cd backend
npm run migrate:mobile            # dry run — prints duplicate groups (exit code 2 if any found)
npm run migrate:mobile:apply      # normalize stored values to E.164 + create the unique indexes
# add --normalize-only to normalise without creating the index:
# node scripts/migrateMobileUniqueness.js --apply --normalize-only
```

If the dry run reports duplicates, resolve them **manually** first (decide which account keeps the number, ask the owner to change the other, or correct a mistyped digit). The script refuses to create the unique index while duplicates remain, so it cannot silently drop data.

## Deploying to Render

1. **Backend (Web Service)**
   - Root directory `backend`, build `npm install`, start `npm start`.
   - Add all `backend/.env` values (except `SEED_ADMIN_PASSWORD` after the first deploy) as environment variables.
   - Set `NODE_ENV=production`, a strong `JWT_SECRET`, and `CLIENT_ORIGIN` = your deployed frontend + admin-panel URLs (comma-separated).
2. **Frontend and Admin panel (Static Sites)**
   - Root directories `frontend` / `admin-panel`, build `npm install && npm run build`, publish directory `dist`.
   - Set `VITE_API_URL=https://<your-backend-host>/api` at build time.
3. **First deploy checklist**
   - Run `npm run migrate:mobile` (dry run) → resolve any duplicates → `npm run migrate:mobile:apply` to create the unique indexes.
   - Run `npm run seed:admin` once, then remove `SEED_ADMIN_PASSWORD` from the host environment.

### Rollback
- **Code** — On Render, use *Deploys → Rollback* to redeploy the previous successful build (or revert the commit and redeploy).
- **Unique index** — To reverse the mobile change, drop the `mobileNumber_1` unique index on `users`/`admins` in Atlas. Running the app without it removes the duplicate-number guarantee, so only do this if a bad index blocks writing.

## Testing checklist

### Automated — `cd backend && npm test`

Tests run with Node's built-in runner. Files run one at a time (`--test-concurrency=1`) because the DB-backed files share a single Atlas cluster; DB-backed tests connect to `TEST_MONGO_URI` and auto-skip when no database is reachable.

| # | Scenario | Covered by |
| --- | --- | --- |
| 1 | Mobile numbers are normalized to E.164 and validated | `phone.test.js` |
| 2 | Account mobile numbers are unique (409 on duplicates) | `mobileUniqueness.test.js` |
| 3 | The Excel round-trip download/preview/confirm still works | `excelTransfer.test.js` |
| 4 | The admin download workbook is exactly one `Family Records` sheet | `excelTransfer.test.js` |
| 5 | The existing project UI builds cleanly | `cd admin-panel && npm run build` |

## Troubleshooting

**Excel round trip**

- **A preview shows unexpected additions** — additions are matched to existing records by `submissionId`. Rows without a matching id are treated as new; confirm the workbook came from the same database before applying.
- **The upload is rejected** — the import is limited to 5 MB and 5,000 records. Split larger files.

## Project Structure

```
project-root/
├── frontend/                 Public user-facing Vite + React app  → port 5173
│   ├── src/
│   │   ├── components/       MobileShell, StepDots, formPrimitives, FamilyMemberForm
│   │   ├── pages/            FamilyForm (7 steps), Review, Success
│   │   ├── services/         api.js (axios, no admin-token logic)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.cjs
│   └── vite.config.js
│
├── admin-panel/              Admin dashboard Vite + React app    → port 5174
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/       StatCard, StatusBadge, EmptyState, LoadingState, ChartCard, Icons
│   │   │   ├── layout/       AdminHeader, AdminSidebar
│   │   │   ├── AdminLayout.jsx, ProtectedRoute.jsx
│   │   │   ├── ExcelImportDialog.jsx, FamilyEditForm.jsx
│   │   ├── pages/            AdminLogin, AdminDashboard, FamiliesTable, FamilyDetail,
│   │   │                     AdminAnalytics, AddAdmin, OccupationList, StudentsTable
│   │   ├── hooks/            useAuth
│   │   ├── services/         api.js (axios, JWT interceptor, 401 → /login)
│   │   ├── utils/            exportUtils (Excel/CSV/PDF)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.cjs
│   └── vite.config.js
│
├── backend/                  Express + MongoDB REST API          → port 5000
│   ├── config/               db.js (mongoose connect)
│   ├── controllers/          familyController.js, adminController.js, excelController.js,
│   │                         userController.js
│   ├── middleware/           auth.js (admin JWT + requireRole), userAuth.js, rateLimiter.js, errorHandler.js
│   ├── models/               Family.js, Admin.js, User.js, FamilyKey.js
│   ├── routes/               familyRoutes.js, adminRoutes.js, userRoutes.js, excelRoutes.js,
│   ├── services/
│   │   ├── excelTransfer.js          dashboard round-trip import/export
│   │   ├── familyExport.js           admin download workbook build
│   │   ├── familySheet.js            shared "Family Records" sheet builder
│   │   ├── familyWorkbook.js         shared workbook → XLSX Buffer (admin download)
│   │   ├── familyRecordSerializer.js
│   │   ├── mobileUniqueness.js       audit / normalize / create unique indexes
│   │   └── removeLegacyMobileNumberIndex.js
│   ├── scripts/              migrateMobileUniqueness.js
│   ├── test/                 phone.test.js, mobileUniqueness.test.js, excelTransfer.test.js,
│   │                         helpers/db.js
│   ├── utils/                generateKey.js, phone.js (E.164)
│   ├── seed/                 seedAdmin.js, createTestKeys.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
```

## Notes & Intentional Simplifications

- Existing CSV/PDF and family-table exports remain unchanged. The dashboard round-trip Excel workbook is generated server-side; its import parser accepts `.xlsx` and `.xls`.
- The dashboard's round-trip workbook uses Mongo field paths as headers; `familyMembers` and `children.list` are JSON-array cells. The upload is limited to 5 MB and 5,000 records. Blank optional cells are ignored unless “Clear optional fields” is selected; omitted records are never deleted.
- The **"Edit Record"** button on the admin record detail is a visual placeholder matching the mockups. The backend endpoint `PUT /api/admin/families/:id` already exists and is fully functional — wire up an edit form on the frontend when you're ready.
- Admin roles are modeled (`superadmin`, `admin`, `viewer`). Role-gated today: `DELETE /api/admin/families/:id` (`admin`, `superadmin`). Extend `requireRole` onto `PUT` / `GET /export` etc. as your policy requires.
- Family Key gating (one unique key per submission) is implemented backend-side in the models and a seed script, but the admin key-generation UI hasn't been wired up. Use `node backend/seed/createTestKeys.js 5` or add a `POST /api/admin/keys` endpoint.
