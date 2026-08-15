#!/usr/bin/env bash
# =============================================================================
# scripts/generate-certs.sh
#
# Generates a self-signed CA + server certificate for NATS TLS.
# PURPOSE : Local development only.
#           In production use certs issued by a trusted CA (Let's Encrypt,
#           your internal PKI, etc.) and rotate them on a schedule.
#
# USAGE   : bash scripts/generate-certs.sh
# OUTPUT  : ./certs/ca.key  ca.crt  server.key  server.crt  server.csr
#
# REQUIRES: openssl (available in Git Bash, WSL, macOS, Linux)
# =============================================================================
set -euo pipefail

CERTS_DIR="$(cd "$(dirname "$0")/.." && pwd)/certs"
mkdir -p "$CERTS_DIR"

DAYS=825          # Chrome/Firefox reject certs valid > 825 days
CA_SUBJ="/C=US/ST=Dev/L=Local/O=MicroservicesDev/CN=LocalCA"
SRV_SUBJ="/C=US/ST=Dev/L=Local/O=MicroservicesDev/CN=nats"

echo "[1/4] Generating CA private key..."
openssl genrsa -out "$CERTS_DIR/ca.key" 4096

echo "[2/4] Generating self-signed CA certificate..."
openssl req -new -x509 \
  -key   "$CERTS_DIR/ca.key" \
  -out   "$CERTS_DIR/ca.crt" \
  -days  "$DAYS" \
  -subj  "$CA_SUBJ"

echo "[3/4] Generating server private key + CSR..."
openssl genrsa -out "$CERTS_DIR/server.key" 2048
openssl req -new \
  -key  "$CERTS_DIR/server.key" \
  -out  "$CERTS_DIR/server.csr" \
  -subj "$SRV_SUBJ"

echo "[4/4] Signing server certificate with local CA..."
openssl x509 -req \
  -in       "$CERTS_DIR/server.csr" \
  -CA       "$CERTS_DIR/ca.crt" \
  -CAkey    "$CERTS_DIR/ca.key" \
  -CAcreateserial \
  -out      "$CERTS_DIR/server.crt" \
  -days     "$DAYS" \
  -extfile  <(printf "subjectAltName=DNS:nats,DNS:localhost,IP:127.0.0.1")

chmod 600 "$CERTS_DIR"/*.key
echo ""
echo "✅ Certificates written to: $CERTS_DIR"
echo ""
echo "Next steps to enable TLS:"
echo "  1. Uncomment the 'tls { ... }' block in nats-server.conf"
echo "  2. Uncomment the certs volume mount in docker-compose.yml (nats service)"
echo "  3. docker compose up -d nats"
echo ""
echo "⚠️  These certs are for LOCAL DEV ONLY. Never use self-signed certs in prod."
