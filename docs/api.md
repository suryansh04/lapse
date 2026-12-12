# Lapse API

- **Base URL:** `/api/v1`. JSON only, camelCase fields, ISO 8601 dates in UTC.
- **Auth:** `Authorization: Bearer <JWT>` on every route except `POST /sessions` and `POST /job-runs`. The job route needs `X-Job-Secret: <JOB_SECRET>`.
- **Responses:** success is `{ data, meta }`; errors are `{ error: { code, message, details? } }` (`details` only on validation errors).
- **Health check:** `GET /health` (outside `/api/v1`, no auth) returns `{ "data": { "status": "ok" } }` when the API is up.

## Endpoints

| Method | Route | Does | Success | Who |
|---|---|---|---|---|
| POST | `/sessions` | Log in, returns a JWT | 200 | Anyone |
| GET | `/users/me` | My profile | 200 | User |
| PATCH | `/users/me` | Change my name, email alerts or password | 200 | User |
| GET | `/users` | List users | 200 | User |
| POST | `/users` | Add a user | 201 | Admin |
| PATCH | `/users/{userId}` | Change name or role; `isActive` deactivates or reactivates | 200 | Admin |
| GET | `/items` | List items | 200 | User |
| POST | `/items` | Add an item | 201 | User |
| GET | `/items/{itemId}` | One item | 200 | User |
| PATCH | `/items/{itemId}` | Change an item; `{ "archived": false }` restores one (admin) | 200 | User |
| DELETE | `/items/{itemId}` | Archive (soft delete) | 204 | Admin |
| POST | `/items/{itemId}/renewals` | Renew | 201 | User |
| GET | `/items/{itemId}/activities` | Item history | 200 | User |
| GET | `/users/me/notifications` | My alerts | 200 | User |
| PATCH | `/users/me/notifications/{notificationId}` | Mark an alert read (`{ "read": true }`) | 200 | User |
| GET | `/ssl-certificates/{domain}` | Read a site's live certificate expiry | 200 | User |
| GET | `/dashboard` | `statusCounts`, `unownedCount`, `totalCount`, and `upcoming`: the next 5 active items not yet expired | 200 | User |
| POST | `/job-runs` | Daily job: SSL check, alerts, emails | 200 | Secret |

Creates return **201** with a `Location` header. `POST /sessions` and `POST /job-runs` return **200**, because a token and a job run are not stored resources with a URL. Deletes return **204**.

Actions are resources, not verbs: renewing is `POST /items/{itemId}/renewals`, logging in is `POST /sessions`. Children nest one level under their parent (`/items/{itemId}/activities`).

## Business rules

- **Status** is calculated on every read, never stored:

  | Status | Rule |
  |---|---|
  | `expired` | `expiresAt < now` |
  | `critical` | `now <= expiresAt <= now + 7 days` |
  | `warning` | `now + 7 days < expiresAt <= now + 30 days` |
  | `ok` | `expiresAt > now + 30 days` |

- **Dates:** a plain date (`2027-03-15`) means the end of that day in UTC.
- **Identifiers:** for `ssl_certificate` and `domain` they must be domain names, stored in lowercase. One active item per `type` + `identifier`.
- **Auto-check:** `autoCheck.enabled` is allowed only for an `ssl_certificate` with an identifier.
- **Owners:** must be active users. Deactivating a user unassigns their items, and unowned items alert every admin; reactivating does not give the items back. A deactivated user gets 401, even with a valid token.
- **Emails** are stored in lowercase. Login and new users ignore letter case and spaces around the email.
- **Admins** cannot change their own role or active state.
- **Passwords:** 8 characters minimum, 72 bytes maximum (bcrypt's limit). To change one, send `{ currentPassword, newPassword }` together.
- **Archived items** must be restored before they can be changed (409 `ITEM_ARCHIVED`). Send `{ "archived": false }` on its own; it returns 409 `DUPLICATE_ITEM` if an active item with the same type and identifier exists.
- **History** actions: `created`, `updated`, `renewed`, `owner_changed`, `archived`, `restored`, `auto_detected`. `actor: null` means the daily job made the change.

## Safe retries and concurrent edits

**Idempotency-Key** (optional, on `POST /items`, `POST /users`, `POST /items/{itemId}/renewals`): a UUID, or any 8–100 letters, digits, `-` and `_`. Any other format returns 400.

| Case | Result |
|---|---|
| New key | Runs the request. Only a 2xx response is stored, for 24 hours. |
| Same key, same body | Replays the stored status, body, `Location` and `ETag`, with `Idempotent-Replayed: true` |
| Same key, different body | 422 `IDEMPOTENCY_KEY_REUSED` |
| Same key, first request still running | 409 `REQUEST_IN_PROGRESS` |
| First request failed | The key is freed, so the client can fix the body and retry |

`POST /job-runs` uses the UTC date as its key, so the job runs at most once per day; a second call replays the first result.

**ETag / If-Match:** `GET`, `PATCH` and the `POST` routes (create, renew) for one item return `ETag: "<version>"`. Every change raises the version, including changes by the daily job. Send `If-Match` on `PATCH /items/{itemId}` and on renewals; if the item changed since you read it, the API returns 412. `GET`, `PATCH` and `DELETE` are idempotent: sending the same values again changes nothing.

## Lists

**Pages** for `/items` and `/users`: `?page=2&limit=20` returns `meta: { page, limit, total, totalPages }`.
**Cursors** for activities and notifications (they only grow, newest first): `?cursor=...&limit=20` returns `meta: { nextCursor, hasMore }`. Notifications also return `meta.unreadCount`.
`limit` defaults to 20, maximum 100.

`/items` query parameters:

| Parameter | Example | Notes |
|---|---|---|
| `sort` | `-expiresAt` | `expiresAt` (default), `name` (ignores letter case), `createdAt`; `-` means descending |
| `status` | `critical,warning` | Comma means OR |
| `type` | `ssl_certificate,domain` | Comma means OR |
| `owner` | `me` | `me`, `unowned` or a user ID |
| `q` | `acme` | Searches name, identifier and provider |
| `expiresAfter`, `expiresBefore` | `2027-01-31` | Dates |
| `includeArchived` | `true` | Default `false` |

`/users` is sorted by name (ignoring letter case) and takes `isActive=true|false`; notifications take `unread=true`. **Any unknown parameter returns 400**, on every route.

## Rate limits

| Route | Limit | Counted per |
|---|---|---|
| `POST /sessions` | 5 failed logins per 15 min | IP + email |
| `GET /ssl-certificates/{domain}` | 10 per min | User |
| Other writes | 60 per min | User |
| Other reads | 300 per min | User |
| `POST /job-runs` | 2 per UTC day | Day |

Responses carry `RateLimit-*` headers; over the limit, the API returns 429 with `Retry-After`. The counters live in memory, so they assume one API instance.

## Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request data is not valid",
    "details": [{ "field": "body.expiresAt", "message": "Invalid input" }]
  }
}
```

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid body, parameter or JSON |
| 400 | `INVALID_CURRENT_PASSWORD` | Wrong current password |
| 400 | `SELF_UPDATE_NOT_ALLOWED` | Admin changing their own role or active state |
| 400 | `DOMAIN_NOT_ALLOWED` | Domain points to a private network (SSRF guard) |
| 401 | `UNAUTHENTICATED` | Missing, invalid or expired token, or wrong job secret |
| 403 | `FORBIDDEN` | Admin only |
| 404 | `NOT_FOUND` | Unknown resource or route |
| 409 | `DUPLICATE_ITEM` | Active item with the same type and identifier exists |
| 409 | `ITEM_ARCHIVED` | Restore the item first |
| 409 | `EMAIL_TAKEN` | Email already in use |
| 409 | `REQUEST_IN_PROGRESS` | Same Idempotency-Key still running |
| 409 | `DUPLICATE_KEY` | A unique index blocked a race |
| 412 | `PRECONDITION_FAILED` | `If-Match` is out of date |
| 413 | `PAYLOAD_TOO_LARGE` | Body over 100 KB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Unreadable charset or compression |
| 422 | `IDEMPOTENCY_KEY_REUSED` | Same key, different body |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected error (details only in the server log) |
| 502 | `SSL_LOOKUP_FAILED` | Domain not found, or no answer within 5 seconds |
