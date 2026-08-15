/**
 * Centralised environment configuration for user-service.
 * All env vars are read once here. Never use process.env elsewhere.
 */

export interface Env {
  NODE_ENV:      string;
  PORT:          number;
  SERVICE_NAME:  string;
  // NATS — optional; if unset, event publishing is disabled (warning logged)
  NATS_URL:      string;
  NATS_USER:     string;
  NATS_PASSWORD: string;
  // JWT — placeholder for future auth middleware
  JWT_SECRET:    string;
  JWT_EXPIRES_IN: string;
}

export const config: Env = {
  NODE_ENV:       process.env['NODE_ENV']       ?? 'development',
  PORT:           parseInt(process.env['PORT']  ?? '4001', 10),
  SERVICE_NAME:   process.env['SERVICE_NAME']   ?? 'user-service',
  NATS_URL:       process.env['NATS_URL']       ?? 'nats://localhost:4222',
  NATS_USER:      process.env['NATS_USER']      ?? '',
  NATS_PASSWORD:  process.env['NATS_PASSWORD']  ?? '',
  JWT_SECRET:     process.env['JWT_SECRET']     ?? '',
  JWT_EXPIRES_IN: process.env['JWT_EXPIRES_IN'] ?? '7d',
};
