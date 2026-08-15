# API Reference

All public endpoints are served by the **API Gateway** at `http://localhost:4000`.

**Authentication:** Protected routes require `Authorization: Bearer <token>`. Obtain a token via `POST /auth/login`.

**Error envelope** (all errors, all services):
```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable description" } }
```

---

## System Endpoint

### `GET /health`

Available on all three services. No auth required.

**Ports:** `4000` (gateway) · `4001` (user-service) · `4002` (notification-service)

```bash
curl http://localhost:4000/health
```

**Response `200`**
```json
{ "status": "ok" }
```

---

## Auth

### `POST /auth/login`

Issues a signed JWT for an existing user. No password is required in this implementation (assignment scope — a production system would hash and verify a password with bcrypt).

**Auth required:** No

**Request body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string (email) | ✅ | Must match an existing user in user-service |

```bash
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com"}'
```

**Response `200`**
```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 3600
  }
}
```

**Error responses**

| Status | Code | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | `email` missing or invalid format |
| `401` | `UNAUTHORIZED` | No user found with that email |
| `503` | `SERVICE_UNAVAILABLE` | user-service unreachable |

---

## Users

All routes proxy to `user-service` at `http://user-service:4001`. Auth required on all.

### `POST /api/users`

Create a new user. Publishes `user.created` to NATS JetStream on success.

**Auth required:** Yes

**Request body**

| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | ✅ | 1–100 characters |
| `email` | string (email) | ✅ | Must be unique |

```bash
curl -X POST http://localhost:4000/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Alice","email":"alice@example.com"}'
```

**Response `201`**
```json
{
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Alice",
    "email": "alice@example.com",
    "createdAt": "2026-08-15T08:00:00.000Z",
    "updatedAt": "2026-08-15T08:00:00.000Z"
  }
}
```

**Error responses**

| Status | Code | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Missing/invalid `name` or `email` |
| `401` | `UNAUTHORIZED` | Missing or invalid JWT |
| `409` | `CONFLICT` | Email already registered |
| `503` | `SERVICE_UNAVAILABLE` | user-service unreachable |

---

### `GET /api/users`

List all users, ordered by creation time.

**Auth required:** Yes

```bash
curl http://localhost:4000/api/users \
  -H "Authorization: Bearer $TOKEN"
```

**Response `200`**
```json
{
  "data": [
    {
      "id": "a1b2c3d4-...",
      "name": "Alice",
      "email": "alice@example.com",
      "createdAt": "2026-08-15T08:00:00.000Z",
      "updatedAt": "2026-08-15T08:00:00.000Z"
    }
  ],
  "total": 1
}
```

---

### `GET /api/users/:id`

Fetch a single user by UUID.

**Auth required:** Yes

| Parameter | In | Type | Required |
|---|---|---|---|
| `id` | path | UUID | ✅ |

```bash
curl http://localhost:4000/api/users/a1b2c3d4-e5f6-7890-abcd-ef1234567890 \
  -H "Authorization: Bearer $TOKEN"
```

**Response `200`**
```json
{ "data": { "id": "...", "name": "Alice", "email": "alice@example.com", "createdAt": "...", "updatedAt": "..." } }
```

**Error responses**

| Status | Code | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | `id` is not a valid UUID |
| `404` | `NOT_FOUND` | No user with that id |

---

### `PATCH /api/users/:id`

Update a user's `name` and/or `email`. At least one field required. Publishes `user.updated` on success.

**Auth required:** Yes

| Parameter | In | Type | Required |
|---|---|---|---|
| `id` | path | UUID | ✅ |

**Request body** (all fields optional, but at least one required)

| Field | Type | Constraints |
|---|---|---|
| `name` | string | 1–100 characters |
| `email` | string (email) | Must be unique |

```bash
curl -X PATCH http://localhost:4000/api/users/a1b2c3d4-... \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Alice Smith"}'
```

**Response `200`**
```json
{ "data": { "id": "...", "name": "Alice Smith", "email": "alice@example.com", "createdAt": "...", "updatedAt": "2026-08-15T09:00:00.000Z" } }
```

**Error responses**

| Status | Code | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | No fields provided, or invalid field values |
| `404` | `NOT_FOUND` | No user with that id |
| `409` | `CONFLICT` | New email already registered to another user |

---

### `DELETE /api/users/:id`

Delete a user. Publishes `user.deleted` on success.

**Auth required:** Yes

```bash
curl -X DELETE http://localhost:4000/api/users/a1b2c3d4-... \
  -H "Authorization: Bearer $TOKEN"
```

**Response `204`** — no body.

**Error responses**

| Status | Code | Cause |
|---|---|---|
| `400` | `VALIDATION_ERROR` | `id` is not a valid UUID |
| `404` | `NOT_FOUND` | No user with that id |

---

## Notifications

Read-only endpoints that query the notification audit log in `notification-service`. These are **not** how events are delivered — events arrive via NATS JetStream.

### `GET /api/notifications`

List all processed notifications.

**Auth required:** Yes

```bash
curl http://localhost:4000/api/notifications \
  -H "Authorization: Bearer $TOKEN"
```

**Response `200`**
```json
{
  "data": [
    {
      "eventId": "uuid",
      "eventType": "user.created",
      "recipientEmail": "alice@example.com",
      "recipientName": "Alice",
      "processedAt": "2026-08-15T08:00:01.000Z",
      "status": "success"
    }
  ]
}
```

`status` is `"success"` or `"dlq"` (dead-letter after 3 failed delivery attempts).

---

### `GET /api/notifications/status`

Aggregate statistics.

**Auth required:** Yes

```bash
curl http://localhost:4000/api/notifications/status \
  -H "Authorization: Bearer $TOKEN"
```

**Response `200`**
```json
{
  "data": {
    "total": 3,
    "successful": 2,
    "dlq": 1,
    "lastProcessedAt": "2026-08-15T08:05:00.000Z"
  }
}
```

---

## Gateway Cross-Cutting Responses

These can be returned by any protected endpoint regardless of the upstream service:

| Status | Code | Cause |
|---|---|---|
| `401` | `UNAUTHORIZED` | Missing, expired, or malformed JWT |
| `429` | `RATE_LIMIT_EXCEEDED` | > 100 requests/minute from this IP |
| `502` | `BAD_GATEWAY` | Upstream service returned 5xx |
| `503` | `SERVICE_UNAVAILABLE` | Upstream service unreachable or timed out |

---

## NATS JetStream Event Contract

This is the core inter-service API — not REST, but it is the typed contract between `user-service` (publisher) and `notification-service` (consumer).

### Stream configuration

| Property | Value |
|---|---|
| Stream name | `USER_EVENTS` |
| Subjects | `user.created`, `user.updated`, `user.deleted` |
| Storage | File (persists across restarts) |
| Retention | WorkQueue — message deleted after one consumer acks it |
| Max age | 7 days (unacked messages purged after this) |
| Replicas | 1 (increase to 3 in a clustered deployment) |
| Consumer | `notification-service-durable` (durable pull, `AckPolicy.Explicit`) |
| Ack wait | 30 seconds — if not acked, JetStream redelivers |

### Event payload schema (all subjects)

```typescript
{
  eventId:    string;  // UUID — used for idempotency deduplication
  eventType:  "user.created" | "user.updated" | "user.deleted";
  occurredAt: string;  // ISO 8601 UTC timestamp
  version:    "1.0";   // schema version for forward compatibility
  data: {
    id:    string;  // user UUID
    name:  string;
    email: string;
  };
}
```

**Example (`user.created`)**
```json
{
  "eventId": "f09b989d-9333-46cb-871f-0859dcc2b18d",
  "eventType": "user.created",
  "occurredAt": "2026-08-15T08:00:00.123Z",
  "version": "1.0",
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Alice",
    "email": "alice@example.com"
  }
}
```

### Delivery guarantees

| Guarantee | Mechanism |
|---|---|
| At-least-once | Explicit ack required; JetStream redelivers after `ack_wait` if not acked |
| No double-send | `notification-service` maintains an in-memory `Set<eventId>`; duplicates are acked and skipped |
| Max retries | After 3 failed attempts, message published to `user.events.dlq` and acked from `USER_EVENTS` |
| Publisher reliability | `user-service` awaits PubAck; retries up to 3× with exponential backoff on failure |
| Non-blocking HTTP | Event publish is fire-and-forget from the HTTP response path; a NATS failure never fails the user CRUD operation |

### Dead-letter queue

Subject: `user.events.dlq`

Messages published here are plain NATS publishes (no stream). Monitoring tooling or a future DLQ processor can subscribe to this subject to inspect and replay failed events.
