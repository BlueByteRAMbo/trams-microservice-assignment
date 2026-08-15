# System Architecture

## Architecture Diagram

```mermaid
graph TD
    Client(["🌐 Client\n(Browser / curl)"])

    subgraph host["Host — only port 4000 published"]
        GW["API Gateway :4000\nJWT validation\nRate limiting · CORS\nHelmet · Request-ID"]
    end

    subgraph internal["Internal Docker network (internal: true — no host access)"]
        US["User Service :4001\nCRUD endpoints\nIn-memory repository\nZod validation"]
        NS["Notification Service :4002\nDurable pull consumer\nConsoleAdapter\nIdempotency guard"]
        NATS[("NATS JetStream\nStream: USER_EVENTS\nRetention: WorkQueue\nStorage: File")]
    end

    Client -->|"HTTP :4000"| GW
    GW -->|"REST proxy\nX-Request-Id forwarded"| US
    GW -->|"REST proxy (read-only)"| NS

    US -->|"async publish\nuser.created / user.updated / user.deleted\nfire-and-forget from HTTP flow\nPubAck awaited + 3× retry"| NATS
    NATS -->|"async, NOT REST\ndurable pull consumer\nexplicit ack · 30 s ack_wait\nat-least-once delivery"| NS
```

---

## Create-User Sequence Diagram

End-to-end flow for `POST /api/users`, including the async NATS leg.

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant GW as API Gateway
    participant US as User Service
    participant JS as NATS JetStream
    participant NS as Notification Service

    C->>GW: POST /api/users {name, email}<br/>Authorization: Bearer &lt;token&gt;
    GW->>GW: Validate JWT (authMiddleware)
    GW->>US: POST /api/users {name, email}<br/>X-Request-Id forwarded
    US->>US: Validate body (Zod)
    US->>US: Check duplicate email
    US->>US: InMemoryRepository.create()
    US-->>GW: 201 {data: {id, name, email, createdAt, updatedAt}}
    GW-->>C: 201 {data: {id, name, email, ...}}

    Note over US,JS: Async — HTTP response already sent
    US-)JS: publish "user.created"<br/>{eventId, eventType, occurredAt, version, data}
    JS-->>US: PubAck {seq: N}

    JS-)NS: deliver msg (durable pull consumer)
    NS->>NS: Decode + Zod validate payload
    NS->>NS: Check idempotency (eventId in processedIds set)
    NS->>NS: ConsoleAdapter.sendWelcome(name, email)
    NS->>JS: msg.ack()
    Note over NS: Logged to in-memory audit trail<br/>visible via GET /api/notifications
```

---

## Services

### API Gateway (port 4000)

The sole public-facing service. Has **no** NATS connection.

- JWT Bearer validation on all `/api/*` routes
- Rate limiting: 100 req/min per IP (in-memory, configurable)
- Correlation header: generates `X-Request-Id` if absent; forwards it downstream
- Timeout: 5 s per downstream call → `503` if exceeded
- Upstream 5xx → `502`; upstream 4xx → forwarded as-is
- Helmet security headers + CORS (origins from env var)

### User Service (port 4001)

Internal only. Implements the CRUD layer and event publishing.

- **Storage:** `InMemoryUserRepository` implements `IUserRepository` — swap to Postgres by replacing one line in `user.routes.ts`
- **Validation:** Zod schemas on all write routes
- **Events:** Publishes `user.created`, `user.updated`, `user.deleted` to JetStream; awaits PubAck; retries 3× with exponential backoff; never blocks the HTTP response

### Notification Service (port 4002)

Internal only. Receives events exclusively via NATS — never via REST.

- **Consumer:** Durable pull consumer `notification-service-durable` on stream `USER_EVENTS`
- **Adapter pattern:** `NotificationAdapter` interface → `ConsoleAdapter` (logs to stdout); swap for SendGrid/SES by implementing the interface and changing one line in `index.ts`
- **Idempotency:** In-memory `Set<eventId>` prevents double-sending on redelivery
- **Failure handling:** `nak(backoffMs)` on error (500 ms → 1 s → 2 s); after 3 failures, published to `user.events.dlq` and acked
- **REST endpoints:** Read-only `GET /api/notifications` and `GET /api/notifications/status` — query-only, not the event channel

---

## Clean Architecture Layers

Each service uses the same layered structure:

| Layer | Responsibility |
|---|---|
| `routes/` | URL → controller mapping + validation middleware |
| `controllers/` | Parse request, call service, format response |
| `services/` | Business logic (no HTTP or transport imports) |
| `repositories/` | Storage abstraction (user-service only) |
| `adapters/` | Notification channel abstraction (notification-service only) |
| `events/` | NATS connection + publisher/consumer |
| `schemas/` | Zod input validation schemas |
| `errors/` | Typed error hierarchy |
| `middleware/` | Validation, error handler, auth, rate-limit, request-ID |
| `config/` | Typed env-var loader |

---

## Storage — User Service

**Current:** `Map<string, User>` (in-memory)

**Why not SQLite or Postgres?** Assignment scope. The repository interface (`IUserRepository`) decouples storage from business logic — swap `InMemoryUserRepository` for a `PgUserRepository` in `user.routes.ts` and nothing else changes.

---

## Network Topology

```
Host
 └─ :4000 → api-gateway
               ├─ gateway-net → user-service        (no host port)
               └─ gateway-net → notification-service (no host port)

internal-net (internal: true — Docker blocks external routing)
 ├─ nats
 ├─ user-service
 └─ notification-service
```

---

## Security

| Mechanism | Detail |
|---|---|
| JWT | HS256, signed with `JWT_SECRET`, 1 h expiry; verified by gateway on every `/api/*` request |
| NATS auth | Username/password from env vars; `nats-server.conf` expands `$NATS_USER`/`$NATS_PASSWORD` |
| Secrets management | All secrets in `.env` (gitignored); `.env.example` contains placeholders only |
| Non-root containers | `USER node` in every Dockerfile; process runs as UID 1000 |
| Internal network | `internal: true` on Docker network; NATS/user-service/notification-service unreachable from host |
| Rate limiting | 100 req/min per IP on the gateway |
| Helmet | Security headers on every service |

---

## Future Considerations

- **NATS clustering** — 3-node cluster for HA JetStream in production
- **Transactional outbox** — atomic event publishing with Postgres
- **TLS for NATS** — run `scripts/generate-certs.sh` and uncomment the TLS block in `nats-server.conf`
- **NKey / JWT auth** for NATS — replace username/password
- **Centralised logging** — Loki + Grafana with structured JSON logs
- **Distributed tracing** — OpenTelemetry on all HTTP and NATS calls
- **Real notification adapter** — implement `NotificationAdapter` with SendGrid or AWS SES
- **Postgres repository** — implement `IUserRepository` with Prisma or TypeORM
