# Trams Microservices Assignment

> Node.js · TypeScript · Express · NATS JetStream · Docker Compose

A production-grade microservices monorepo implementing user management with event-driven notifications via NATS JetStream.

---

## Project Overview

Three independent services communicate through a typed event bus (NATS JetStream) and a REST-proxying API Gateway:

| Service | Port | Role |
|---|---|---|
| `api-gateway` | 4000 | Public entry point — JWT auth, rate limiting, REST proxy |
| `user-service` | 4001 | User CRUD, in-memory store, publishes domain events |
| `notification-service` | 4002 | Consumes JetStream events, dispatches notifications |
| `nats` | 4222 | Message broker with JetStream persistence |

Only `api-gateway` port 4000 is exposed to the host. All other services communicate on internal Docker networks.

---

## Project Structure

```
.
├── api-gateway/            # Public-facing gateway (JWT · rate-limit · proxy)
│   └── src/
│       ├── config/         # Typed env-var loader
│       ├── controllers/    # auth, users, notifications
│       ├── errors/         # AppError hierarchy
│       ├── http/           # Axios downstream client (timeout · 502/503 mapping)
│       ├── middleware/      # auth, rate-limit, request-id, error handler
│       ├── routes/         # auth, users, notifications
│       └── types/          # Express Request augmentation
│
├── user-service/           # User CRUD + JetStream publisher
│   └── src/
│       ├── controllers/    # health, user
│       ├── errors/         # AppError hierarchy
│       ├── events/         # nats.client, user.publisher (ack + retry)
│       ├── middleware/      # validate (Zod), error handler
│       ├── models/         # User, UserEvent types
│       ├── repositories/   # IUserRepository interface + InMemoryUserRepository
│       ├── routes/         # health, user
│       ├── schemas/        # Zod request schemas
│       └── services/       # UserService (business logic)
│
├── notification-service/   # JetStream consumer + notification dispatcher
│   └── src/
│       ├── adapters/       # NotificationAdapter interface + ConsoleAdapter
│       ├── controllers/    # health, notification (read-only status)
│       ├── errors/         # AppError hierarchy
│       ├── events/         # nats.client, consumer (pull consumer loop)
│       ├── middleware/      # error handler
│       ├── models/         # UserEvent, ProcessedNotification types
│       ├── routes/         # health, notifications
│       ├── schemas/        # Zod event payload schema
│       └── services/       # NotificationService (idempotency · audit log)
│
├── docs/
│   ├── architecture.md     # System design + Mermaid diagrams
│   └── api.md              # API reference + NATS event contract
│
├── scripts/
│   ├── generate-certs.sh   # Self-signed TLS certs for NATS (local dev)
│   └── setup-nats-stream.js # Idempotent JetStream stream creation
│
├── nats-server.conf        # NATS config (auth from env, TLS commented out)
├── docker-compose.yml      # Production orchestration
├── docker-compose.override.yml.example  # Local dev conveniences
└── .env.example            # All env vars documented
```

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 20.x |
| npm | ≥ 10.x |
| Docker | ≥ 24.x |
| Docker Compose | ≥ 2.x |

---

## Local Setup with Docker (recommended)

### 1. Clone and configure

```bash
git clone <repo-url>
cd trams-microservices-assignment

cp .env.example .env
```

Open `.env` and set at minimum:

```env
JWT_SECRET=<any-long-random-string-for-local-dev>
NATS_USER=nats_user
NATS_PASSWORD=nats_password
NATS_URL=nats://nats:4222
```

### 2. Create per-service .env files

```bash
cp api-gateway/.env.example          api-gateway/.env
cp user-service/.env.example         user-service/.env
cp notification-service/.env.example notification-service/.env
```

Set `JWT_SECRET` in `api-gateway/.env` to the same value as in the root `.env`.

### 3. Build and start

```bash
docker compose up --build
```

Startup order (enforced by health checks):

```
nats → healthy
  → user-service starts
  → notification-service starts (creates USER_EVENTS stream, starts consumer)
    → api-gateway starts
```

### 4. Verify

```bash
curl http://localhost:4000/health
# {"status":"ok"}
```

### 5. (Optional) Local dev with hot-reload

```bash
cp docker-compose.override.yml.example docker-compose.override.yml
docker compose up --build
# Exposes :4001, :4002, :4222, :8222 and mounts source directories
```

---

## Running Without Docker

Open four terminals:

```bash
# Terminal 1 — NATS (requires NATS server installed locally)
nats-server -js --http_port 8222

# Terminal 2 — user-service
cd user-service
cp .env.example .env   # set NATS_USER, NATS_PASSWORD, PORT=4001
npm install
npm run dev

# Terminal 3 — notification-service
cd notification-service
cp .env.example .env   # set NATS_USER, NATS_PASSWORD, PORT=4002
npm install
npm run dev

# Terminal 4 — api-gateway
cd api-gateway
cp .env.example .env   # set JWT_SECRET, USER_SERVICE_URL=http://localhost:4001, etc.
npm install
npm run dev
```

Then create the JetStream stream (one-time):

```bash
NATS_URL=nats://localhost:4222 \
NATS_USER=nats_user \
NATS_PASSWORD=nats_password \
node scripts/setup-nats-stream.js
```

---

## Testing the Full Flow

### Step 1 — Create the first user directly on user-service

Because the gateway requires a JWT to create users, and a JWT requires an existing user, seed the first user directly:

```bash
curl -s -X POST http://localhost:4001/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com"}' | jq
```

Expected response:
```json
{
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Alice",
    "email": "alice@example.com",
    "createdAt": "2026-08-15T08:00:00.000Z",
    "updatedAt": "2026-08-15T08:00:00.000Z"
  }
}
```

### Step 2 — Login via the gateway to get a JWT

```bash
TOKEN=$(curl -s -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com"}' \
  | node -e "process.stdin.on('data',d=>process.stdout.write(JSON.parse(d).data.token))")

echo $TOKEN
```

### Step 3 — Create another user via the gateway (authenticated)

```bash
curl -s -X POST http://localhost:4000/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Bob","email":"bob@example.com"}' | jq
```

### Step 4 — List all users

```bash
curl -s http://localhost:4000/api/users \
  -H "Authorization: Bearer $TOKEN" | jq
```

### Step 5 — Update a user

```bash
curl -s -X PATCH http://localhost:4000/api/users/<id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Bob Smith"}' | jq
```

### Step 6 — Check notification log (events consumed from NATS)

```bash
curl -s http://localhost:4000/api/notifications \
  -H "Authorization: Bearer $TOKEN" | jq
```

```bash
curl -s http://localhost:4000/api/notifications/status \
  -H "Authorization: Bearer $TOKEN" | jq
```

### Step 7 — Delete a user

```bash
curl -s -X DELETE http://localhost:4000/api/users/<id> \
  -H "Authorization: Bearer $TOKEN"
# 204 No Content
```

### Step 8 — Verify bad auth is rejected

```bash
curl -s http://localhost:4000/api/users \
  -H "Authorization: Bearer invalid_token" | jq
# {"error":{"code":"UNAUTHORIZED","message":"Invalid token"}}
```

---

## Design Decisions

### Why NATS JetStream over RabbitMQ or Kafka?

| Factor | Decision |
|---|---|
| **Durability** | JetStream stores messages on disk; a consumer restart does not lose events |
| **At-least-once delivery** | Consumers ack explicitly; unacked messages are redelivered |
| **Simplicity** | NATS is a single binary with zero external dependencies — ideal for assignment scope |
| **RabbitMQ** | Requires AMQP protocol knowledge, exchange/queue configuration, and separate persistence plugins |
| **Kafka** | Adds ZooKeeper/KRaft complexity, broker replication setup, and consumer group management overhead |

JetStream gives RabbitMQ-level reliability with Kafka-level persistence, in a simpler operational envelope.

### Why REST from Gateway → Services, but NATS between Services?

- **Gateway → Services (REST):** The gateway must respond synchronously to the client. REST is the natural fit for request/response with status codes and body payloads that map directly to the HTTP response.
- **Services → Services (NATS):** When user-service successfully writes a user record, it does not need notification-service to respond. The decoupled pub/sub model means user-service never blocks on notification delivery, and notification-service can be deployed, scaled, or replaced independently.

This hybrid pattern — synchronous REST at the edge, async messaging in the interior — is the standard for microservice architectures at scale.

### How is at-least-once delivery guaranteed?

1. `user-service` publishes with `js.publish()` and awaits the **PubAck** from the NATS server before considering the publish complete. If the server is unreachable, publish is retried up to 3 times with exponential backoff.
2. `notification-service` uses a **durable pull consumer** with `AckPolicy.Explicit`. Messages are only removed from the stream after the consumer calls `msg.ack()`.
3. If `notification-service` crashes before acking, NATS redelivers the message after `ack_wait` (30 seconds) expires.
4. An **in-memory idempotency set** of processed `eventId` values prevents double-sending on redelivery.
5. After 3 failed delivery attempts, the message is published to `user.events.dlq` and acked so the queue is unblocked.

### How is security handled?

| Layer | Mechanism |
|---|---|
| **JWT** | Gateway signs tokens with `JWT_SECRET`; all `/api/*` routes require a valid Bearer token |
| **NATS auth** | Username/password from env vars; `nats-server.conf` expands `$NATS_USER`/`$NATS_PASSWORD` — never hardcoded |
| **Env vars** | All secrets live in `.env` (gitignored); `.env.example` contains only placeholder values |
| **Non-root containers** | All Dockerfiles switch to `USER node` before `CMD`; process runs as UID 1000 |
| **Internal network** | `internal-net` has Docker's `internal: true` flag — no external routing; NATS and downstream services are unreachable from outside the host |
| **Rate limiting** | 100 req/min per IP on the gateway (configurable via env vars) |
| **Helmet** | Security headers (CSP, HSTS, etc.) set on every service |
| **No stack traces** | Global error middleware never serializes stack traces into responses |
