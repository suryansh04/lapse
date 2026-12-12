<div align="center">

<img src=".github/assets/logo.svg" alt="" width="72">

# Lapse

**Know what expires before it breaks.**

![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0b1120?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Express 5](https://img.shields.io/badge/Express-5-000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-13aa52?style=flat-square&logo=mongodb&logoColor=white)
![Node.js 22+](https://img.shields.io/badge/Node.js-22+-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white)

**[Live demo](https://lapse-flame.vercel.app)** · **[Features](#features)** · **[How it works](#how-it-works)** · **[Run locally](#run-locally)** · **[Code0](#built-with-code0)**

</div>

<br>

Lapse is a team tracker for things that expire: SSL certificates, domains, API keys, licences and cloud credits. Each item has an owner. Lapse shows what expires next and emails the owner before it does. It stores only names and dates, never the secret values.

**Try it:** [lapse-flame.vercel.app](https://lapse-flame.vercel.app). Click **Log in as demo user**, or use `demo@lapse.dev` / `lapse-demo-7xr3fl`. The API runs on a free plan that sleeps when idle, so the first request can take up to a minute.

<p align="center">
  <img src=".github/assets/dashboard.webp" alt="The dashboard: counts by status and a 90-day runway of what expires next" width="100%">
</p>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/items.webp" alt="The items list with status filters, search and a days-left bar on each row">
      <h3>One list, sorted by risk</h3>
      Every item gets a status from its expiry date: <b>Expired</b>, <b>Critical</b> (7 days or less), <b>Warning</b> (30 days or less) or <b>OK</b>. Search, filter by status, type or owner, and sort. Filters stay in the URL, so you can share a view.
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/detail.webp" alt="An item page with status, expiry, owner, details and the change history">
      <h3>Renew with a history</h3>
      Renew an item in one step and add a note, such as an order number. Every change goes into the item's history: who did it and when.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/new-item.webp" alt="The Add item form with alert days and the certificate check">
      <h3>Alerts that reach a person</h3>
      Choose when to alert: 60, 30, 14, 7 or 1 day before expiry. The owner gets an email and an in-app alert. An item without an owner alerts every admin, so nothing is missed.
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/dark.webp" alt="The dashboard in dark mode">
      <h3>SSL certificates check themselves</h3>
      For a certificate, Lapse can read the real expiry date from the website. Turn on the daily check, and Lapse updates the date when the certificate is renewed.
    </td>
  </tr>
</table>

Also: admins add and deactivate team members, dark mode, and a layout that works on phones, tablets and desktops.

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

1. **App.** The React app calls the API at `/api/v1` with a login token (JWT). TanStack Query caches the data and refreshes it after each change.
2. **API.** Each request goes through one path: route → controller → service → model. Zod checks every input and rejects unknown fields. One error handler sends every error in the same format.
3. **Daily job.** A [GitHub Actions schedule](.github/workflows/daily-job.yml) calls `POST /api/v1/job-runs` once a day with a secret key. The job reads SSL certificates, finds items that reached an alert day, and sends the emails. It runs only once per day, even if it is called twice.
4. **Safe changes.** Create requests accept an `Idempotency-Key`, so a retry does not make a second copy. Updates send `If-Match` with the item's `ETag`, so two people cannot overwrite each other's change. Rate limits protect the login and the API.

The full API design is in [docs/api.md](docs/api.md). The diagram source is [architecture.excalidraw](.github/assets/architecture.excalidraw) (open it at [excalidraw.com](https://excalidraw.com)).

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Vite, Tailwind CSS 4, shadcn/ui (Radix), TanStack Query, axios |
| Backend | Node.js, Express 5, Mongoose, Zod, JWT, bcryptjs, Helmet, Nodemailer, express-rate-limit |
| Database | MongoDB Atlas |
| Tests and quality | Node test runner + mongodb-memory-server (121 tests), Vitest + Testing Library (40 tests), ESLint, Prettier, GitHub Actions |
| Hosting | Vercel (frontend), Render (API) |

## Run locally

**You need:** Node.js 22.12 or later, and a MongoDB database (a free [Atlas](https://www.mongodb.com/atlas) cluster works). SMTP is optional: without it, Lapse sends in-app alerts only.

**1. Backend.**

```bash
cd backend
npm install
cp .env.example .env        # fill in the values below
npm run seed:admin          # makes the first admin from ADMIN_* values
npm run seed:demo           # optional: sample items for a demo
npm run dev                 # http://localhost:4000
```

| Variable | What it is |
| --- | --- |
| `MONGODB_URI` | Your MongoDB connection string |
| `JWT_SECRET`, `JOB_SECRET` | Two long random strings, for example from `openssl rand -hex 32` |
| `CLIENT_ORIGIN` | The frontend URL, for CORS: `http://localhost:5173` |
| `SMTP_*`, `MAIL_FROM` | Your email server. Leave empty to turn email off. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin, used only by `seed:admin` |

**2. Frontend.**

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:4000/api/v1
npm run dev                 # http://localhost:5173
```

To show a demo login on the login page (for evaluators), set `VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD` to an existing account. Leave them empty to hide it.

**3. Daily job (optional).** Run the alerts and certificate check by hand:

```bash
curl -X POST http://localhost:4000/api/v1/job-runs -H "X-Job-Secret: <your JOB_SECRET>"
```

**Tests.** Run `npm test`, `npm run lint` and `npm run format:check` in `backend/` and in `frontend/`. CI runs the same checks on every push.

**Deploy.** Connect the repository to Render with `backend` as the root folder (start command `npm start`), and to Vercel with `frontend` as the root folder. Then add the `JOB_SECRET` repository secret on GitHub, so the [daily job workflow](.github/workflows/daily-job.yml) can call `POST /api/v1/job-runs`.

## Project structure

```
backend/
  src/
    modules/            one folder per resource: routes, controller, service, model
                        (items, users, sessions, activities, notifications,
                         dashboard, jobRuns, sslCertificates)
    middleware/         auth, validation, idempotency, rate limits, errors
    utils/              shared helpers (errors, pagination, ETag)
  tests/                API and unit tests
frontend/
  src/
    pages/              dashboard, items, item, add and edit, alerts, team, settings
    components/
      layout/           sidebar, top bar, alerts menu
      items/            table, filters, form, runway, renew dialog, history
      ui/               shadcn/ui components
    api/                TanStack Query hooks, one file per resource
    lib/                HTTP client, status rules, date formats
docs/
  api.md                API design
  code0-log.md          how I used Code0
```

## Built with Code0

I used the Code0 VS Code extension for 5 tasks. For each one, I gave a clear spec and reviewed Code0's plan before it changed any code. Then I read every changed line and ran the tests myself.

| # | Task | Agent | What happened |
| --- | --- | --- | --- |
| 1 | Item model and indexes | Code-Zero | Done. I added missing size limits and asked for index tests. |
| 2 | Renewal endpoint with ETag check | Code-Zero | Done. Code0 also found a real bug: a replayed request lost its `ETag`. |
| 3 | Status rule unit tests | Test Writer | Done. I proved the tests work by breaking the code on purpose (a mutation test). |
| 4 | Fix a failing idempotency test | Bug Hunter | Code0 found that replays leaked the password hash. Fixed in one place, with a test. |
| 5 | `ItemTable` and `ItemFilters` | Code-Zero | Done. My screenshots found 2 layout bugs at 360 and 768 px, and I fixed them. |

**What I learned:** Code0 is strong at finding root causes, and it said clearly what it did not check. It still missed project rules (formatting, `async/await`) and layout problems that tests cannot see. I treat its output as a good first draft that I must review and test.

The full record, with prompts, mistakes and checks, is in [docs/code0-log.md](docs/code0-log.md).

## Credits

The dashboard layout is based on the [Astrix dashboard](https://ui.watermelon.sh/dashboard/astrix-dashboard) by Watermelon UI (MIT licence), converted from TypeScript to JavaScript.
