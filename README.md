<div align="center">

<img src=".github/assets/logo.svg" alt="" width="72">

# Lapse

**Know what expires before it breaks.**

![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![Express 5](https://img.shields.io/badge/Express-5-000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-13aa52?style=flat-square&logo=mongodb&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0b1120?style=flat-square&logo=tailwindcss&logoColor=38bdf8)

**[Live demo](https://lapse-flame.vercel.app)** · **[GitHub](https://github.com/suryansh04/lapse)** · **[API](https://lapse-api.onrender.com/health)** · **[API docs](docs/api.md)**

</div>

## What it does

Every team depends on things that quietly expire: website certificates, domain names, API keys, software licences and cloud credits. When one is missed, a website goes down or a service stops working.

Lapse is one shared list of these things. You add each one with its expiry date and an owner. Lapse shows what expires soon, and reminds the owner in the app and by email before the date. If an item has no owner, every admin gets the reminder. Lapse stores only names and dates, never the secret values.

**Try it:** open the [live demo](https://lapse-flame.vercel.app) and click **Log in as demo user** (`demo@lapse.dev` / `lapse-demo-7xr3fl`).

> [!NOTE]
> The API is hosted on Render's free plan, which sleeps after 15 minutes without traffic. The first request can take **up to a minute** while it starts up; the login page shows a message while it waits. After that, the app is fast.

<p align="center">
  <img src=".github/assets/dashboard.webp" alt="The dashboard: counts by status and a 90-day runway of what expires next" width="100%">
</p>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/items.webp" alt="The items list with status filters, search and a days-left bar on each row">
      <h3>One list, sorted by risk</h3>
      Each item is <b>Expired</b>, <b>Critical</b> (7 days or less), <b>Warning</b> (30 days or less) or <b>OK</b>. Search, filter and sort; the filters stay in the URL, so a view can be shared.
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/detail.webp" alt="An item page with status, expiry, owner, details and the change history">
      <h3>Renewals with a history</h3>
      Record a renewal in one step, with a note such as an order number. Every change shows who made it and when.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/assets/new-item.webp" alt="The Add item form with alert days and the certificate check">
      <h3>Reminders that reach a person</h3>
      Choose when to be reminded: 60, 30, 14, 7 or 1 day before. The owner gets an in-app alert and an email.
    </td>
    <td width="50%" valign="top">
      <img src=".github/assets/dark.webp" alt="The dashboard in dark mode">
      <h3>Certificates check themselves</h3>
      Lapse can read a website certificate's real expiry date. With the daily check on, it updates the date after a renewal.
    </td>
  </tr>
</table>

Also: team management for admins, dark mode, and layouts for phone, tablet and desktop.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/architecture-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/assets/architecture-light.svg">
  <img alt="How Lapse works: the React app calls the Express API with a JWT; the API stores data in MongoDB Atlas; once a day a scheduler calls POST /job-runs, and the API reads SSL certificates and sends email alerts" src=".github/assets/architecture-light.svg" width="100%">
</picture>

- **App:** a React app that calls the API at `/api/v1` with a login token (JWT).
- **API:** Express, in layers: route → controller → service → model. Every input is checked, and every error has the same shape.
- **Daily job:** a [GitHub Actions schedule](.github/workflows/daily-job.yml) calls the API once a day to check certificates and send reminders.
- **Safe writes:** a retried request never creates a copy, and two people can't overwrite each other's edits.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Vite, Tailwind CSS 4, shadcn/ui, TanStack Query, axios |
| Backend | Node.js, Express 5, Mongoose, Zod, JWT, bcryptjs, Helmet, Nodemailer, express-rate-limit |
| Database | MongoDB Atlas |
| Quality | 132 backend tests, 52 frontend tests, ESLint, Prettier, GitHub Actions CI |
| Hosting | Vercel (app), Render (API), MongoDB Atlas (database) |

## Setup and run

You need Node.js 22.12+ and a MongoDB database (a free [Atlas](https://www.mongodb.com/atlas) cluster works).

**1. API** (http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env    # then fill in the values below
npm run seed:admin      # creates the first admin
npm run seed:demo       # optional: sample items
npm run dev
```

**2. App** (http://localhost:5173), in a second terminal

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

| Setting | Value |
| --- | --- |
| `MONGODB_URI` | Your connection string, with the database name: `...mongodb.net/lapse?...` |
| `JWT_SECRET`, `JOB_SECRET` | Two different random strings: `openssl rand -hex 32` |
| `CLIENT_ORIGIN` | `http://localhost:5173` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin account |
| `SMTP_*` (optional) | Email settings. Without them, reminders are in-app only. |
| `VITE_API_URL` (frontend) | `http://localhost:4000/api/v1` |

**Tests:** `npm test` in each folder.

**Deploy:** Atlas for the database, Render for `backend` (`npm start`), Vercel for `frontend`, and a `JOB_SECRET` secret in GitHub for the daily job.

## Known limitations

| Area | Limitation |
|---|---|
| Sessions | A login lasts 1 day. Logging out or changing the password does not end other sessions. |
| Accounts | There is no sign-up and no password reset. An admin creates accounts. |
| Access | Everyone sees all items and can edit them. Only archive, restore and user management are admin-only. |
| Alerts | The check runs once a day, so a reminder can arrive up to a day late. The live demo sends no emails (no SMTP). |
| Hosting | The free server sleeps when idle, so the first request can take up to a minute. |

## Built with Code0

I used the Code0 VS Code extension for 5 tasks. For each one I wrote a clear spec, reviewed Code0's plan before it changed anything, then read every changed line and ran the tests myself.

| # | Task | Code0 agent | Result |
| --- | --- | --- | --- |
| 1 | Item database model and indexes | Code-Zero | Done. I added missing size limits and asked for index tests. |
| 2 | Renewal endpoint with a version check | Code-Zero | Done. Code0 also found a bug: replayed requests lost their version header. |
| 3 | Unit tests for the status rules | Test Writer | Done. A mutation test proved the tests catch off-by-one errors. |
| 4 | Fix a failing idempotency test | Bug Hunter | Code0 found that replayed responses leaked the password hash. Fixed, with a test. |
| 5 | Item table and filter components | Code-Zero | Done. My own screenshots found 2 layout bugs (360 and 768 px), which I fixed. |

**What I learned:** Code0 is good at finding the root cause of a bug and says clearly what it did not check. It still missed some project rules and layout problems that tests can't see, so I treated its output as a first draft and reviewed it. Full log: [docs/code0-log.md](docs/code0-log.md).
