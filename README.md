<div align="center">

<img src=".github/assets/logo.svg" alt="" width="72">

# Lapse

**Know what expires before it breaks.**

![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0b1120?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Express 5](https://img.shields.io/badge/Express-5-000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-13aa52?style=flat-square&logo=mongodb&logoColor=white)

**[Live demo](https://lapse-flame.vercel.app)** · **[Features](#features)** · **[How it works](#how-it-works)** · **[Run locally](#run-locally)** · **[Limitations](#known-limitations)** · **[Code0](#built-with-code0)**

</div>

<br>

Lapse is a team tracker for things that expire: SSL certificates, domains, API keys, licences and cloud credits. Items have owners, and Lapse alerts the owner (or every admin, if an item has none) before it expires. It stores names and dates only, never secret values.

**Try it:** open [lapse-flame.vercel.app](https://lapse-flame.vercel.app) and click **Log in as demo user** (`demo@lapse.dev` / `lapse-demo-7xr3fl`). The API runs on a free plan that sleeps when idle, so the first request can take up to a minute.

<p align="center">
  <img src=".github/assets/dashboard.webp" alt="The dashboard: counts by status and a 90-day runway of what expires next" width="100%">
</p>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/items.webp" alt="The items list with status filters, search and a days-left bar on each row">
      <h3>One list, sorted by risk</h3>
      Each item gets a status from its expiry date: <b>Expired</b>, <b>Critical</b> (7 days or less), <b>Warning</b> (30 days or less) or <b>OK</b>. Search, filter and sort; the filters stay in the URL, so a view can be shared.
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/detail.webp" alt="An item page with status, expiry, owner, details and the change history">
      <h3>Renewals with a history</h3>
      Renew in one step and add a note, such as an order number. Every change is recorded: what changed, who changed it and when.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/new-item.webp" alt="The Add item form with alert days and the certificate check">
      <h3>Alerts that reach a person</h3>
      Pick when to alert: 60, 30, 14, 7 or 1 day before expiry. The owner gets an in-app alert and an email. Items with no owner alert every admin.
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/dark.webp" alt="The dashboard in dark mode">
      <h3>SSL certificates check themselves</h3>
      Lapse can read a certificate's real expiry date from the website. With the daily check on, it updates the date when the certificate is renewed.
    </td>
  </tr>
</table>

Also: team management for admins, dark mode, and a layout for phones, tablets and desktops.

<details>
<summary>On a phone</summary>
<br>
<img src=".github/assets/mobile.webp" alt="The items list on a 390px phone screen" width="320">
</details>

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/architecture-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/architecture-light.svg">
  <img alt="How Lapse works: the React app calls the Express API with a JWT; the API stores data in MongoDB Atlas; once a day a scheduler calls POST /job-runs, and the API reads SSL certificates and sends email alerts" src=".github/assets/architecture-light.svg" width="100%">
</picture>

- **App:** React calls the API at `/api/v1` with a JWT. TanStack Query caches the data and refreshes it after each change.
- **API:** every request goes route → controller → service → model. Zod validates all input and rejects unknown fields; one error handler formats every error.
- **Daily job:** a [GitHub Actions schedule](.github/workflows/daily-job.yml) calls `POST /api/v1/job-runs` with a secret key. It checks SSL certificates, creates due alerts and sends emails, and runs at most once per UTC day.
- **Safe writes:** creates accept an `Idempotency-Key`, so a retry never makes a copy. Updates send `If-Match` with the item's `ETag`, so two people can't overwrite each other. Rate limits protect login and the API.

Full API reference: [docs/api.md](docs/api.md). Diagram source: [architecture.excalidraw](.github/assets/architecture.excalidraw).

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Vite, Tailwind CSS 4, shadcn/ui (Radix), TanStack Query, axios |
| Backend | Node.js, Express 5, Mongoose, Zod, JWT, bcryptjs, Helmet, Nodemailer, express-rate-limit |
| Database | MongoDB Atlas |
| Quality | 130 backend tests (Node test runner + mongodb-memory-server), 44 frontend tests (Vitest + Testing Library), ESLint, Prettier, GitHub Actions CI |
| Hosting | Vercel (frontend), Render (API), Atlas (database); the API and database both run in Singapore |

## Run locally

You need Node.js 22.12+ and a MongoDB database (a free [Atlas](https://www.mongodb.com/atlas) cluster works).

**API** (http://localhost:4000):

```bash
cd backend
npm install
cp .env.example .env    # fill in the values below
npm run seed:admin      # creates the first admin from ADMIN_* in .env
npm run seed:demo       # optional: sample items
npm run dev
```

**App** (http://localhost:5173), in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

| `backend/.env` | Value |
| --- | --- |
| `MONGODB_URI` | Your connection string, with the database name: `...mongodb.net/lapse?...` |
| `JWT_SECRET`, `JOB_SECRET` | Two different random strings: `openssl rand -hex 32` |
| `CLIENT_ORIGIN` | `http://localhost:5173` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin (used by `seed:admin` only) |
| `SMTP_*`, `MAIL_FROM` | Optional. Without them, alerts are in-app only. |

| `frontend/.env` | Value |
| --- | --- |
| `VITE_API_URL` | `http://localhost:4000/api/v1` |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` | Optional. Shows a demo login on the login page. |

**Checks:** `npm test`, `npm run lint` and `npm run format:check` in both folders. CI runs them, plus the frontend build, on pushes to `main` and on pull requests.

**Run the daily job by hand:**

```bash
curl -X POST http://localhost:4000/api/v1/job-runs -H "X-Job-Secret: <JOB_SECRET>"
```

## Deploy

1. **Atlas:** a free cluster in the same region as the API. Allow access from anywhere (`0.0.0.0/0`), because Render's free plan has no fixed IP. Then run `seed:admin` (and `seed:demo`) locally with `MONGODB_URI` set to this cluster.
2. **Render:** a web service with root `backend`, start command `npm start`, and the `backend/.env` values (`NODE_ENV=production`; no `ADMIN_*` needed).
3. **Vercel:** a project with root `frontend` and the `frontend/.env` values. Then set `CLIENT_ORIGIN` on Render to the Vercel URL.
4. **GitHub:** add the `JOB_SECRET` repository secret, and point the URL in [daily-job.yml](.github/workflows/daily-job.yml) at your API.

## Known limitations

| Area | Limitation |
|---|---|
| Sessions | A login token stays valid for its full lifetime (1 day by default). Logging out or changing the password does not end other sessions. The token is kept in `localStorage`. |
| Accounts | There is no sign-up and no password reset. An admin creates accounts, and a forgotten password needs a new account. |
| Access | Every user sees all items and users, and any user can edit any item. Only archive, restore and user management are admin-only. There are no teams. |
| Alerts | The job runs once a day (02:30 UTC), so an alert can arrive up to a day after its threshold. Without SMTP settings, only in-app alerts work; the live demo has no SMTP. |
| Hosting | The free Render plan sleeps when idle, so the first request can take up to a minute. GitHub pauses scheduled workflows after 60 days without commits. |

## Project structure

```
backend/
  src/modules/      one folder per resource: routes, controller, service, model
  src/middleware/   auth, validation, idempotency, rate limits, errors
  src/utils/        shared helpers: errors, pagination, ETag
  scripts/          seed:admin and seed:demo
  tests/            API and unit tests
frontend/
  src/pages/        dashboard, items, item, add/edit, alerts, team, settings, login
  src/components/   layout, item table, filters, forms, shadcn/ui
  src/api/          TanStack Query hooks, one file per resource
  src/lib/          HTTP client, status rules, formatting
docs/
  api.md            API reference
  code0-log.md      how Code0 was used
```

## Built with Code0

I used the Code0 VS Code extension for 5 tasks. For each one I gave a clear spec, reviewed Code0's plan before any edit, then read every changed line and ran the tests myself.

| # | Task | Agent | Outcome |
| --- | --- | --- | --- |
| 1 | Item model and indexes | Code-Zero | Done. I added missing size limits and asked for index tests. |
| 2 | Renewal endpoint with ETag check | Code-Zero | Done. Code0 also found a bug: replayed requests lost their `ETag`. |
| 3 | Status rule unit tests | Test Writer | Done. A mutation test proved the tests catch off-by-one errors. |
| 4 | Fix a failing idempotency test | Bug Hunter | Code0 found that replays leaked the password hash. Fixed with a test. |
| 5 | `ItemTable` and `ItemFilters` | Code-Zero | Done. My screenshots found 2 layout bugs (360 and 768 px), which I fixed. |

**Takeaway:** Code0 is strong at finding root causes and says clearly what it did not check. It still missed project rules and layout problems that tests can't see, so I treat its output as a first draft. Details: [docs/code0-log.md](docs/code0-log.md).
