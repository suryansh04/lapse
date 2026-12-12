# Code0 Log

This log records the tasks where I used the Code0 VS Code extension during the build of Lapse.

## Summary

| # | Task | Area | Agent | Result |
|---|------|------|-------|--------|
| 1 | Item model and indexes | Database integration | Code-Zero | Done. 7 tests pass. |
| 2 | `POST /items/{itemId}/renewals` with ETag check | API | Code-Zero | Done. 8 tests pass. Found a replay bug. |
| 3 | `item.status.js` unit tests | Testing | Test Writer | Done. 8 tests pass. Proved by a mutation test. |
| 4 | Password hash leak in idempotent replays | Debugging | Bug Hunter | Fixed. 45 of 45 tests pass. |
| 5 | `ItemTable` and `ItemFilters` | Component | Code-Zero | Done. 7 tests pass. I fixed 2 layout bugs found in screenshots. |

## How I used Code0

- I gave Code0 one clear task at a time, with the spec from `docs/api.md` and the design.
- Code0 makes a plan first. I reviewed each plan and asked for changes before I approved it.
- After Code0 changed the code, I read every changed line and ran the tests, ESLint and Prettier myself.
- I did not commit any Code0 output that I had not read and tested.

---

## Task 1: Item model and indexes

- **Area:** Database integration
- **Agent:** Code-Zero
- **Goal:** Create the Mongoose model for items, with validation, defaults and indexes.
- **Prompt:** Create `server/src/modules/items/item.model.js` in the same pattern as `user.model.js`. I gave all fields, limits and defaults, `versionKey: 'version'`, and three indexes, including a unique partial index on `{ type, identifier }` for active items only.
- **Code0 output:**
  - A plan that matched the spec.
  - Two good choices: `alertDays` default as a function, so two items never share one array; `autoCheck` as a plain nested object, so it has no `_id`.
  - It found a risk: the shared `toJSON` hides `version`, so the ETag code must read `item.version` from the document.
- **What I changed:**
  - I asked for a size limit on `renewalUrl` (2048 characters) and a maximum of 5 values in `alertDays`.
  - I asked for the index checks to be a permanent test file (`tests/item.model.test.js`), not a one-time check.
  - I asked for tests that `alertDays: [0]` and `alertDays: [366]` fail.
- **Code0 mistakes:**
  - The first plan had no size limits on `renewalUrl` and `alertDays`.
  - It ran ESLint but not Prettier. Both new files failed the Prettier check, and one comment was longer than 100 characters.
- **How I verified:**
  - I tested the partial index filter `{ archivedAt: null, identifier: { $type: 'string' } }` on MongoDB 8.3 (in memory). It blocks duplicates, allows reuse after archive, and allows many items with no identifier.
  - I read both files line by line against the spec.
  - I ran `npm test`, `npx eslint .` and `npx prettier --check .`. Prettier failed, Code0 fixed it, and all checks passed.
- **Result:** The model and 7 tests are in the project. The duplicate-item rule is enforced by the database, not only by code.
- **Commit:** [`a08a08a`](https://github.com/suryansh04/lapse/commit/a08a08a) feat: add item model and indexes

---

## Task 2: Renewal endpoint with ETag check

- **Area:** API
- **Agent:** Code-Zero
- **Goal:** Add `POST /api/v1/items/{itemId}/renewals`. The body is `{ newExpiresAt, note? }`.
- **Prompt:** I gave the rules: 409 `ITEM_ARCHIVED` for an archived item, 400 if the new date is not later than the current one, 412 for a stale `If-Match`, and `Idempotency-Key` support. I named the existing helpers to reuse (`findItemOrThrow`, `assertVersionMatches`, `saveItemChanges`, `logActivity`) and asked for a plan first.
- **Code0 output:**
  - `renewItem` in the service, `createRenewal` in the controller, the route, and `createRenewalSchema`.
  - It reused the helpers, so there is no duplicate version or save logic.
  - 8 tests in `tests/renewals.test.js`. They check the database (activity count, version), not only the response.
  - It found a real bug outside the task: a replayed `Idempotency-Key` response had no `ETag` header. This also affected `POST /items`.
- **What I checked:**
  - The order of the checks: 404, then 412, then 409, then 400. A client with old data gets 412 first.
  - The middleware order: validation runs before idempotency, so a bad body does not hold a key.
  - I ran `npm test` (102 of 102), `npx eslint .` and `npx prettier --check .`.
- **Follow-up fix (the replay bug):** The idempotency record now saves the `ETag` header and sends it again on a replay. I added a test check. Without the fix, this check fails. With the fix, all tests pass.
- **Code0 mistakes:** None found. It ran `prettier --write` itself this time.
- **Result:** Renewals work with optimistic locking and safe retries. A retried request now also gets the ETag, so the client can update the item without an extra GET.
- **Commit:** [`c94feb3`](https://github.com/suryansh04/lapse/commit/c94feb3) feat: add item renewal endpoint; follow-up fix [`0bcf846`](https://github.com/suryansh04/lapse/commit/0bcf846) fix: replay ETag header for idempotent requests

---

## Task 3: Status rule unit tests

- **Area:** Testing
- **Agent:** Test Writer
- **Goal:** Unit tests for `item.status.js`: `getItemStatus` and `buildStatusFilter`.
- **Prompt:** I asked for a fixed `now`, tests at the exact boundaries (1 ms before and after 0, 7 and 30 days), and a test that the MongoDB filter agrees with `getItemStatus` for many dates.
- **Code0 output:**
  - 8 tests in `tests/item.status.test.js`.
  - A small `matchesRange` helper that makes the same `$lt`/`$lte`/`$gt`/`$gte` checks as MongoDB, so the filter can be tested without a database.
  - The agreement test checks 12 dates against all 4 statuses. Each date must match only its own status range.
- **What I checked:**
  - **Mutation test:** I changed `$lte` to `$lt` in the critical range. The agreement test failed (7 pass, 1 fail). I undid the change, and all 8 passed. So the test finds a real off-by-one bug.
  - I ran `npm test` (110 of 110), ESLint and Prettier.
- **Code0 mistakes:** None. It did not run the mutation test because the plan did not allow source changes, and it told me so.
- **Result:** The status rules are locked. The list filter and the status badge cannot disagree without a failing test.
- **Commit:** [`156c49c`](https://github.com/suryansh04/lapse/commit/156c49c) test: add status rule unit tests

---

## Task 4: Password hash leak in idempotent replays

- **Area:** Debugging
- **Agent:** Bug Hunter
- **Goal:** Fix the failing test "replays the first response and creates only one user".
- **How the bug was found:** The test suite. A replayed `POST /api/v1/users` response had no `id`. A probe showed that the replay also sent `passwordHash` and `_id`.
- **Prompt:** I gave the file, the failing test and the symptom. I asked for the cause and the smallest fix.
- **Code0 output:**
  - Root cause: the idempotency middleware saved the live Mongoose document into a `Mixed` field. Mongoose saves the raw data, so the `toJSON` rules (`_id` to `id`, remove `passwordHash`) did not run. The replay sent this raw data.
  - It saw that this is a security leak: for 24 hours, a replay sent the bcrypt hash, and the hash was also stored in the `idempotencykeys` collection.
  - Fix: save `JSON.parse(JSON.stringify(body))`, which is exactly what the client got the first time. One change fixes every idempotent POST route.
- **What I changed:**
  - I asked Code0 to replace the `.catch().finally()` chain with `async/await`, because our code rules allow only `async/await`. (This chain was in the original code, not added by Code0.)
  - I asked for test checks that the replayed body **and** the saved database record have no `passwordHash`.
- **Code0 mistakes:** None in the diagnosis. The first fix kept the `.then`-style chain from the original code.
- **How I verified:**
  - Before the fix: I confirmed the leak with a probe that printed the fields of the stored record and the replay.
  - After the fix: the test checks the response and `IdempotencyKey.findOne().lean()`. `npm test` passed 45 of 45. ESLint and Prettier passed.
  - I checked that `res.json` must still return `res` at once, so `saveThenSend` correctly runs without `await`. Its own `try/catch` handles save errors.
- **Result:** Replays now match the first response exactly. The password hash is not sent or stored. A test stops this bug from coming back.
- **Commit:** [`f8af072`](https://github.com/suryansh04/lapse/commit/f8af072) feat: add idempotency keys and rate limiting (the fix was made before the first commit, so it is part of this commit)

---

## Task 5: ItemTable and ItemFilters

- **Area:** Component
- **Agent:** Code-Zero
- **Goal:** Write the 2 components that `ItemsPage` and `DashboardPage` already import, in the style of the Watermelon Astrix "Classification Queue" toolbar.
- **Prompt:** I gave the exact props (`{ items, isLoading, emptyMessage }` and `{ filters, statusCounts, onChange }`), the API fields, the shadcn components and helpers to reuse, the toolbar classes, a 300 ms search delay, and the tests to write. No new packages.
- **Code0 output:**
  - `ItemTable.jsx`: shadcn table with fixed column widths, 5 skeleton rows while loading, and an empty state.
  - `ItemFilters.jsx`: search with a 300 ms delay, a segmented status control with counts and `aria-pressed`, a status menu on small screens, and Type, Owner and Sort menus.
  - The search box also shows text that comes from the topbar search (through the URL). It does this during render, not in an effect.
  - 7 tests: table rows, the empty state and the skeleton rows; the status click, the counts, one `onChange` after 300 ms (fake timers) and an outside `q` change.
  - It found that `prettier --check .` failed on `frontend/dist/`, because `dist/` was only in the root `.gitignore`.
- **What I checked:**
  - The props match both pages. `items` is always an array, so `items.length` is safe.
  - I added `frontend/.prettierignore` (`dist/`, `coverage/`). CI runs the format check before the build, so CI did not have this problem.
  - I ran the app with sample data and took screenshots of the items page at 360, 768 and 1280 px.
- **Code0 mistakes (found in the screenshots):**
  - At 768 px the open sidebar leaves about 430 px for the toolbar. The status control needs about 440 px, so "OK" was cut off. Code0 used viewport breakpoints (`md:`).
  - At 360 px the 3 menus were in one row, so the labels were cut to "All typ…" and "Soone…".
  - Code0 told me it had not checked the layout, and it named these 2 places as risks.
- **What I changed:**
  - The toolbar now uses container queries (`@xl/toolbar:`), so the layout depends on the toolbar width, not the screen width. A narrow toolbar shows the status menu.
  - The 3 menus use 2 columns in a narrow toolbar, and Sort uses the full row.
- **How I verified:** New screenshots at 360, 768 and 1280 px show no cut text. `npm test` passed 34 of 34. ESLint, Prettier and `npm run build` passed.
- **Result:** The items list and the dashboard table work on all 3 screen sizes. The search does not send a request on every key.
- **Commit:** [`4abbd22`](https://github.com/suryansh04/lapse/commit/4abbd22) feat: add item table and filters (the layout fix is part of this commit)

---

## Lessons

- **Where Code0 helped most:** Finding the root cause of the replay bug, and seeing the security risk behind a test that looked like a small shape problem.
- **Where I had to correct it:** Missing size limits, formatting (Prettier), the project rule for `async/await`, and layout at real screen sizes (tests in jsdom do not show layout).
- **My rule:** Code0 output is a strong first draft. I review it against the spec and the project rules, and I test it before I accept it.
