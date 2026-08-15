#!/bin/sh
set -e

echo "=========================================================="
echo " Starting Trams Microservices Monorepo (All-in-One)     "
echo "=========================================================="

mkdir -p /data/jetstream

export NATS_USER="${NATS_USER:-nats_user}"
export NATS_PASSWORD="${NATS_PASSWORD:-nats_password}"
export NATS_URL="nats://127.0.0.1:4222"

echo "--> [1/4] Starting NATS Server with JetStream on 127.0.0.1:4222..."
nats-server -js -s 127.0.0.1 -p 4222 --user "$NATS_USER" --pass "$NATS_PASSWORD" --store_dir /data/jetstream &
NATS_PID=$!

echo "--> Waiting for NATS to accept connections..."
sleep 2

echo "--> [2/4] Initializing JetStream Stream (USER_EVENTS)..."
node scripts/setup-nats-stream.js || true

echo "--> [3/4] Starting internal microservices..."
(
  cd /app/user-service && \
  PORT=4001 \
  SERVICE_NAME=user-service \
  NATS_URL="nats://127.0.0.1:4222" \
  NATS_USER="$NATS_USER" \
  NATS_PASSWORD="$NATS_PASSWORD" \
  node dist/index.js
) &
USER_PID=$!

(
  cd /app/notification-service && \
  PORT=4002 \
  SERVICE_NAME=notification-service \
  NATS_URL="nats://127.0.0.1:4222" \
  NATS_USER="$NATS_USER" \
  NATS_PASSWORD="$NATS_PASSWORD" \
  USER_SERVICE_URL="http://127.0.0.1:4001" \
  node dist/index.js
) &
NOTIF_PID=$!

sleep 2

echo "--> [4/4] Starting public API Gateway on port ${PORT:-4000}..."
export PORT="${PORT:-4000}"
export SERVICE_NAME=api-gateway
export JWT_SECRET="${JWT_SECRET:-change_this_to_a_long_random_secret_in_prod}"
export CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-*}"
export DOWNSTREAM_TIMEOUT_MS="${DOWNSTREAM_TIMEOUT_MS:-5000}"
export USER_SERVICE_URL="http://127.0.0.1:4001"
export NOTIFICATION_SERVICE_URL="http://127.0.0.1:4002"

trap 'kill -TERM $NATS_PID $USER_PID $NOTIF_PID $GW_PID 2>/dev/null; exit 0' SIGTERM SIGINT

(cd /app/api-gateway && node dist/index.js) &
GW_PID=$!

wait $GW_PID
