# Lapse API Design

Version: v1
Base URL: `/api/v1`
Format: JSON. Field names use camelCase. Dates use ISO 8601 in UTC.
Auth: `Authorization: Bearer <JWT>` on all routes, except `POST /sessions` and `POST /job-runs`.
Job auth: `POST /job-runs` needs the header `X-Job-Secret: <JOB_SECRET>`.

---

## 1. Endpoints

| Method | Route | Function | Success | Access |
|---|---|---|---|---|
| POST | `/sessions` | Log in. Returns a JWT. | 200 | All |
| GET | `/users/me` | Get my profile | 200 | User |
| PATCH | `/users/me` | Change my settings or my password | 200 | User |
| GET | `/users` | List users | 200 | User |
| POST | `/users` | Add a user | 201 | Admin |
| PATCH | `/users/{userId}` | Change a user. `isActive: false` deactivates. `isActive: true` reactivates. | 200 | Admin |
| GET | `/items` | List items | 200 | User |
| POST | `/items` | Add an item | 201 | User |
| GET | `/items/{itemId}` | Get one item | 200 | User |
| PATCH | `/items/{itemId}` | Change an item. `archived: false` restores an archived item (admin only). | 200 | User |
| DELETE | `/items/{itemId}` | Archive an item (soft delete) | 204 | Admin |
| POST | `/items/{itemId}/renewals` | Renew an item | 201 | User |
| GET | `/items/{itemId}/activities` | Get the history of an item | 200 | User |
| GET | `/users/me/notifications` | Get my alerts | 200 | User |
| PATCH | `/users/me/notifications/{notificationId}` | Mark an alert as read | 200 | User |
| GET | `/ssl-certificates/{domain}` | Read the live SSL expiry date of a domain | 200 | User |
| GET | `/dashboard` | Get the status counts and the next items to expire | 200 | User |
| POST | `/job-runs` | Run the daily expiry check, email alerts and SSL check | 200 | Secret key |

When a user is deactivated, the owner of their items is set to `null`. These items show as "unowned", and all admins get their alerts. A deactivated user gets 401 on all requests, also with a token that is still valid.

### Request bodies with special rules

| Route | Body | Rule |
|---|---|---|
| `PATCH /users/me` | `{ "name", "emailAlerts" }` | Change the profile and settings |
| `PATCH /users/me` | `{ "currentPassword", "newPassword" }` | Change the password. `newPassword` must have a minimum of 8 characters and a maximum of 72 bytes (bcrypt reads only 72 bytes). If `currentPassword` is wrong, the server returns 400 `INVALID_CURRENT_PASSWORD`. |
| `PATCH /users/{userId}` | `{ "name", "role", "isActive" }` | Change a user. An admin cannot change their own `role` or `isActive`. |
| `PATCH /users/{userId}` | `{ "isActive": false }` | Deactivate. |
| `PATCH /users/{userId}` | `{ "isActive": true }` | Reactivate. Items do not get their old owner back. |
| `POST /items` | `{ "name", "type", "expiresAt", ... }` | `expiresAt` is a date (`2027-03-15`) or a date-time. A date is stored as the end of that day in UTC. For `ssl_certificate` and `domain`, `identifier` must be a domain name and is stored in lowercase. `autoCheck.enabled` is allowed only for `ssl_certificate` with an identifier. `owner` must be an active user. |
| `PATCH /items/{itemId}` | Any item field | Change an item. Sending the current values changes nothing and does not change the version. An archived item returns 409 `ITEM_ARCHIVED` until it is restored. |
| `PATCH /items/{itemId}` | `{ "archived": false }` | Restore an archived item. Admin only. Send it on its own. Returns 409 if an active item with the same `type` and `identifier` exists. |
| `PATCH /users/me/notifications/{notificationId}` | `{ "read": true }` | Mark as read. Sending it again has no other effect. |

---

## 2. Naming rules

- Use plural nouns for collections: `/items`, `/users`.
- Do not use verbs in routes. An action is a new resource:

| Action | Route |
|---|---|
| Log in | `POST /sessions` |
| Renew | `POST /items/{itemId}/renewals` |
| Deactivate a user | `PATCH /users/{userId}` with `{ "isActive": false }` |
| Mark an alert as read | `PATCH /users/me/notifications/{notificationId}` with `{ "read": true }` |
| Run the daily job | `POST /job-runs` |

- Nest a child resource under its parent. Use one level only: `/items/{itemId}/activities`.
- Do not nest when a query string is clearer, for example `/items?owner=unowned`.

---

## 3. Idempotency

| Method | Idempotent | How |
|---|---|---|
| GET | Yes | It only reads data. |
| PATCH | Yes | It sets fields to fixed values. It does not use increments. |
| DELETE | Yes | A second delete also returns 204, because the item stays archived. |
| POST | No. Made safe with a key. | The client sends an `Idempotency-Key` header (UUID v4). |

### Idempotency-Key

Applies to: `POST /items`, `POST /users`, `POST /items/{itemId}/renewals`, `POST /job-runs`.

| Case | Result |
|---|---|
| New key | The server runs the request. It saves the response only if the status is 2xx. |
| Same key, same body | The server sends back the saved response (status, body, `Location` and `ETag`) with the header `Idempotent-Replayed: true`. It does not create a copy. |
| Same key, different body | 422 `IDEMPOTENCY_KEY_REUSED` |
| Same key, first request still running | 409 `REQUEST_IN_PROGRESS` |
| First request failed (4xx or 5xx) | The key is freed. The client can fix the request and retry with the same key. |

- Key format: 8–100 characters (letters, digits, `-`, `_`). A UUID v4 is correct.
- The key is optional. Without it, the request runs as normal.
- The server keeps each key in the `idempotencykeys` collection for 24 hours (TTL index).
- For `POST /job-runs`, the server sets the key to the UTC date (`daily-YYYY-MM-DD`), so only one run occurs each day. A second call on the same day returns the saved 200 result with `Idempotent-Replayed: true`.

### Lost updates (ETag)

- `GET`, `POST` and `PATCH` on one item return an `ETag` header, which holds the item version, for example `"3"`.
- Each change to an item adds 1 to its version. This includes changes made by the daily job and by user deactivation.
- `PATCH /items/{itemId}` and `POST /items/{itemId}/renewals` can send `If-Match: <ETag>`.
- If the item changed after the client read it, the server returns 412.

---

## 4. Pagination

| Resource | Method | Reason |
|---|---|---|
| `/items`, `/users` | Page + limit | The data is small. The UI needs page numbers and a total. Users sort by many fields. |
| `/items/{itemId}/activities`, `/users/me/notifications` | Cursor | The data only grows and shows newest first. A cursor does not skip or repeat rows when new rows arrive. |

### Page + limit

Request: `GET /api/v1/items?page=2&limit=20`

```json
{
  "data": [],
  "meta": { "page": 2, "limit": 20, "total": 57, "totalPages": 3 }
}
```

### Cursor

Request: `GET /api/v1/users/me/notifications?cursor=eyJ0Ijo...&limit=20`

```json
{
  "data": [],
  "meta": { "nextCursor": "eyJ0Ijo...", "hasMore": true }
}
```

- The cursor is an opaque base64 value of `{ createdAt, _id }`.
- `limit`: the default is 20 and the maximum is 100.

---

## 5. Sorting and filtering

| Parameter | Example | Rule |
|---|---|---|
| `sort` | `sort=-expiresAt` | A minus sign means descending. Allowed fields: `expiresAt`, `name`, `createdAt`. Default: `expiresAt`. |
| `type` | `type=ssl_certificate,domain` | A comma means OR. |
| `status` | `status=critical,warning` | `expired`, `critical`, `warning` or `ok` |
| `owner` | `owner=me` | `me`, `unowned` or a user ID |
| `q` | `q=acme` | Search in `name`, `identifier` and `provider`. The server escapes regex characters. |
| `expiresAfter` | `expiresAfter=2026-12-01` | ISO date |
| `expiresBefore` | `expiresBefore=2027-01-31` | ISO date |
| `includeArchived` | `includeArchived=true` | The default is `false`. |

Example:

```
GET /api/v1/items?status=critical&type=ssl_certificate&owner=me&sort=expiresAt&page=1&limit=20
```

If a request has an unknown parameter or a bad value, the server returns 400.

### Notification parameters

| Parameter | Example | Rule |
|---|---|---|
| `unread` | `unread=true` | Return only alerts that are not read |

The response always includes `meta.unreadCount`, so the client can show the count on the bell:

```json
{
  "data": [],
  "meta": { "nextCursor": "eyJ0Ijo...", "hasMore": true, "unreadCount": 3 }
}
```

### Dashboard response

```json
{
  "data": {
    "statusCounts": { "expired": 1, "critical": 2, "warning": 3, "ok": 10 },
    "unownedCount": 2,
    "totalCount": 16,
    "upcoming": []
  }
}
```

`upcoming` holds the next 5 active items that have not expired yet, with their status.

### Activity actions

`created`, `updated`, `renewed`, `owner_changed`, `archived`, `restored`, `auto_detected`. An activity with `actor: null` was made by the system (the daily SSL check).

### Status rules

The server calculates the status. It does not store it.

| Status | Rule |
|---|---|
| `expired` | `expiresAt < now` |
| `critical` | `now <= expiresAt <= now + 7 days` |
| `warning` | `now + 7 days < expiresAt <= now + 30 days` |
| `ok` | `expiresAt > now + 30 days` |

---

## 6. Rate limiting

| Route | Limit | Key |
|---|---|---|
| `POST /sessions` | 5 per 15 min | IP + email |
| `GET /ssl-certificates/{domain}` | 10 per min | User |
| All other write requests | 60 per min | User |
| All other read requests | 300 per min | User |
| `POST /job-runs` | 2 per UTC day (resets at 00:00 UTC) | Secret key |

- Response headers: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.
- When the limit is reached, the server returns 429 with a `Retry-After` header.
- Tool: `express-rate-limit`. Set `trust proxy`, because Render runs the app behind a proxy.
- Known limitation: the counters are kept in memory, so they work only with one server instance.

---

## 7. Response format

| Case | Format |
|---|---|
| Success | `{ "data": ..., "meta": ... }` |
| Error | `{ "error": { "code": "...", "message": "...", "details": [...] } }` |
| Create | 201, plus a `Location` header with the URL of the new resource |
| Action without a stored resource (`POST /sessions`, `POST /job-runs`) | 200 |
| Delete | 204, no body |

Error example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request data is not valid",
    "details": [{ "field": "expiresAt", "message": "Must be a valid date" }]
  }
}
```

---

## 8. Status codes

| Code | Error code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Data or a parameter is not valid |
| 400 | `INVALID_CURRENT_PASSWORD` | The current password is wrong when the user changes their password |
| 401 | `UNAUTHENTICATED` | No token, or the token is not valid |
| 403 | `FORBIDDEN` | Not an admin |
| 404 | `NOT_FOUND` | The resource does not exist |
| 400 | `SELF_UPDATE_NOT_ALLOWED` | An admin tries to change their own role or active state |
| 400 | `DOMAIN_NOT_ALLOWED` | The domain points to a private network address (SSRF protection) |
| 409 | `DUPLICATE_ITEM` | An active item with the same `type` and `identifier` exists |
| 409 | `ITEM_ARCHIVED` | The item is archived. Restore it before you change it. |
| 409 | `EMAIL_TAKEN` | A user with this email exists |
| 409 | `REQUEST_IN_PROGRESS` | A request with the same `Idempotency-Key` is still running |
| 409 | `DUPLICATE_KEY` | A unique index blocked a duplicate (race condition) |
| 413 | `PAYLOAD_TOO_LARGE` | The body is larger than 100 KB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | The body uses a charset or compression that the server cannot read |
| 412 | `PRECONDITION_FAILED` | `If-Match` does not match the current version, or the item changed during the save |
| 422 | `IDEMPOTENCY_KEY_REUSED` | The same key was sent with a different body |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | An unexpected server error. Details go to the server log only. |
| 502 | `SSL_LOOKUP_FAILED` | The domain was not found, or its server did not respond in 5 seconds |
