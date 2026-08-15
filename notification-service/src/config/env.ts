export interface Env {
  NODE_ENV:      string;
  PORT:          number;
  SERVICE_NAME:  string;
  NATS_URL:      string;
  NATS_USER:     string;
  NATS_PASSWORD: string;
  USER_SERVICE_URL: string;
}

export const config: Env = {
  NODE_ENV:         process.env['NODE_ENV']         ?? 'development',
  PORT:             parseInt(process.env['PORT']    ?? '4002', 10),
  SERVICE_NAME:     process.env['SERVICE_NAME']     ?? 'notification-service',
  NATS_URL:         process.env['NATS_URL']         ?? 'nats://localhost:4222',
  NATS_USER:        process.env['NATS_USER']        ?? '',
  NATS_PASSWORD:    process.env['NATS_PASSWORD']    ?? '',
  USER_SERVICE_URL: process.env['USER_SERVICE_URL'] ?? 'http://user-service:4001',
};
