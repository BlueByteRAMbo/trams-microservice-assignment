# ── Stage 1: Obtain NATS Server Binary ─────────────────────────────────────────
FROM nats:latest AS nats-image

# ── Stage 2: Build all TypeScript services ────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root workspace and service package definitions
COPY package*.json ./
COPY api-gateway/package*.json ./api-gateway/
COPY user-service/package*.json ./user-service/
COPY notification-service/package*.json ./notification-service/

RUN npm ci

# Copy all source code & configs
COPY tsconfig.json ./
COPY api-gateway/ ./api-gateway/
COPY user-service/ ./user-service/
COPY notification-service/ ./notification-service/

# Build all TypeScript projects
RUN npm run build --workspaces

# ── Stage 3: Production Runtime ───────────────────────────────────────────────
FROM node:20-alpine AS production

ENV NODE_ENV=production

WORKDIR /app

# Copy NATS server binary from nats image
COPY --from=nats-image /nats-server /usr/local/bin/nats-server

# Copy package definitions and install production dependencies only
COPY package*.json ./
COPY api-gateway/package*.json ./api-gateway/
COPY user-service/package*.json ./user-service/
COPY notification-service/package*.json ./notification-service/

RUN npm ci --omit=dev

# Copy compiled JavaScript dist outputs
COPY --from=builder /app/api-gateway/dist ./api-gateway/dist
COPY --from=builder /app/user-service/dist ./user-service/dist
COPY --from=builder /app/notification-service/dist ./notification-service/dist

# Copy setup scripts & entrypoint
COPY scripts/ ./scripts/
COPY entrypoint.sh ./entrypoint.sh

RUN chmod +x ./entrypoint.sh /usr/local/bin/nats-server

# Expose default port (Render will bind $PORT dynamically)
EXPOSE 4000

CMD ["/bin/sh", "/app/entrypoint.sh"]
