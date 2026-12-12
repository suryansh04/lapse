# Code0 Log

How I used the Code0 VS Code extension to build Lapse.

**My process:** one clear task at a time, with the spec from [api.md](api.md). Code0 plans first; I review the plan, ask for changes, then approve. After it edits, I read every changed line and run the tests, ESLint and Prettier myself. Nothing is committed until I have read and tested it.

| # | Task | Agent | Result | Commit |
|---|---|---|---|---|
| 1 | Item model and indexes | Code-Zero | 7 tests pass | [`a08a08a`](https://github.com/suryansh04/lapse/commit/a08a08a) |
| 2 | Renewal endpoint with ETag check | Code-Zero | 8 tests pass, found a replay bug | [`c94feb3`](https://github.com/suryansh04/lapse/commit/c94feb3), [`0bcf846`](https://github.com/suryansh04/lapse/commit/0bcf846) |
| 3 | Status rule unit tests | Test Writer | 8 tests pass, proved by a mutation test | [`156c49c`](https://github.com/suryansh04/lapse/commit/156c49c) |
| 4 | Password hash leak in idempotent replays | Bug Hunter | Fixed, with a regression test | [`f8af072`](https://github.com/suryansh04/lapse/commit/f8af072) |
| 5 | `ItemTable` and `ItemFilters` | Code-Zero | 7 tests pass, I fixed 2 layout bugs | [`4abbd22`](https://github.com/suryansh04/lapse/commit/4abbd22) |

---

## 1. Item model and indexes

**Task:** the Mongoose model for items in `backend/src/modules/items/item.model.js`, in the same pattern as `user.model.js`. I gave every field, limit and default, `versionKey: 'version'`, and 3 indexes, including a unique partial index on `{ type, identifier }` for active items only.

**How Code0 helped:** the plan matched the spec, with 2 good choices: `alertDays` defaults through a function (so items never share one array), and `autoCheck` is a plain nested object (so it has no `_id`). It also warned that the shared `toJSON` hides `version`, so the ETag code must read it from the document.

**What I checked and changed:**
- Its plan had no size limits. I added a 2048-character limit on `renewalUrl` and a maximum of 5 `alertDays`, with tests that `[0]` and `[366]` fail.
- I asked for the index checks as a permanent test file, not a one-time check.
- I tested the partial index on MongoDB 8.3 (in memory): it blocks duplicates, allows reuse after archive, and allows many items with no identifier.
- Code0 ran ESLint but not Prettier, so both files failed the format check. It fixed them when I asked.

**Result:** the database itself enforces the duplicate-item rule, and 7 tests cover the model.

## 2. Renewal endpoint with ETag check

**Task:** `POST /api/v1/items/{itemId}/renewals` with `{ newExpiresAt, note? }`. Rules: 409 for an archived item, 400 if the new date is not later, 412 for a stale `If-Match`, and `Idempotency-Key` support. I named the helpers to reuse.

**How Code0 helped:** it reused the existing helpers, so there is no second copy of the version or save logic. Its 8 tests check the database, not only the response. It also found a real bug outside the task: a replayed idempotent response had no `ETag` header (this affected `POST /items` too).

**What I checked:**
- The order of the checks (404, 412, 409, 400), so a client with old data gets 412 first.
- That validation runs before idempotency, so a bad body does not hold a key.
- The follow-up fix: the idempotency record now stores the `ETag` and replays it. A new test fails without the fix.

**Result:** renewals are safe to retry and cannot overwrite a newer change. 102 of 102 tests passed.

## 3. Status rule unit tests

**Task:** unit tests for `getItemStatus` and `buildStatusFilter`, with a fixed `now`, cases 1 ms on each side of 0, 7 and 30 days, and a check that the MongoDB filter agrees with `getItemStatus`.

**How Code0 helped:** 8 tests, and a small `matchesRange` helper that applies `$lt`, `$lte`, `$gt` and `$gte` like MongoDB, so the filter is tested without a database. The agreement test checks 12 dates against all 4 statuses.

**What I checked:** a mutation test. I changed `$lte` to `$lt` in the critical range: the agreement test failed. I undid it: all 8 passed. Code0 had not run this itself, because the plan did not allow source changes, and it said so.

**Result:** the list filter and the status badge cannot disagree without a failing test.

## 4. Password hash leak in idempotent replays

**Task:** a failing test, "replays the first response and creates only one user". A probe showed that the replay also sent `passwordHash` and `_id`. I gave Code0 the file, the test and the symptom, and asked for the cause and the smallest fix.

**How Code0 helped:** it found the root cause. The middleware stored the live Mongoose document, so `toJSON` (which renames `_id` and removes `passwordHash`) never ran. It also saw the security impact: for 24 hours, replays sent the bcrypt hash, and the hash was stored in the database. The fix stores `JSON.parse(JSON.stringify(body))`, exactly what the client first got, and it covers every idempotent route.

**What I checked and changed:**
- I had Code0 replace an old `.catch().finally()` chain with `async/await`, as our code rules require.
- I added checks that neither the replay nor the stored record contains `passwordHash`.
- I confirmed that `res.json` still returns `res` at once.

**Result:** replays match the first response exactly, and the hash is never sent or stored. The fix was made before the first commit, so it is part of `f8af072`.

## 5. ItemTable and ItemFilters

**Task:** the 2 components that the dashboard and items pages already imported, styled like the Watermelon Astrix toolbar. I gave the exact props, the API fields, the components to reuse, a 300 ms search delay and the tests to write.

**How Code0 helped:**
- A table with fixed columns, loading skeletons and an empty state.
- A toolbar with a delayed search, status buttons with counts and `aria-pressed`, and Type, Owner and Sort menus.
- 7 tests.
- It found that Prettier was checking the build output, and it said clearly that it had not checked the layout.

**What I checked and changed:**
- Screenshots at 360, 768 and 1280 px found 2 bugs:
  - At 768 px the open sidebar left too little room, so the "OK" button was cut off.
  - At 360 px the menu labels were cut off.
- I switched the toolbar to container queries and put the menus in 2 columns on narrow screens.
- I added `frontend/.prettierignore`.

**Result:** the toolbar works at all 3 sizes. 34 of 34 frontend tests passed.

---

## Lessons

- **Where Code0 helped most:** finding root causes, and seeing the security risk behind a test that looked like a small shape problem.
- **Where I had to correct it:** missing size limits, formatting, the `async/await` rule, and layout at real screen sizes (unit tests cannot see layout).
- **My rule:** Code0 output is a strong first draft. I check it against the spec and the project rules, and I test it, before I accept it.
