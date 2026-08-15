export interface Env {
  NODE_ENV:                  string;
  PORT:                      number;
  SERVICE_NAME:              string;
  USER_SERVICE_URL:          string;
  NOTIFICATION_SERVICE_URL:  string;
  JWT_SECRET:                string;
  CORS_ALLOWED_ORIGINS:      string;
  RATE_LIMIT_WINDOW_MS:      number;
  RATE_LIMIT_MAX_REQUESTS:   number;
  DOWNSTREAM_TIMEOUT_MS:     number;
}

function requireEnv(key: string): string {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required env var: ${key}`);
  return v;
}

export const config: Env = {
  NODE_ENV:                 process.env['NODE_ENV']                 ?? 'development',
  PORT:                     parseInt(process.env['PORT']            ?? '4000', 10),
  SERVICE_NAME:             process.env['SERVICE_NAME']             ?? 'api-gateway',
  USER_SERVICE_URL:         process.env['USER_SERVICE_URL']         ?? 'http://user-service:4001',
  NOTIFICATION_SERVICE_URL: process.env['NOTIFICATION_SERVICE_URL'] ?? 'http://notification-service:4002',
  JWT_SECRET:               requireEnv('JWT_SECRET'),
  CORS_ALLOWED_ORIGINS:     process.env['CORS_ALLOWED_ORIGINS']     ?? '*',
  RATE_LIMIT_WINDOW_MS:     parseInt(process.env['RATE_LIMIT_WINDOW_MS']    ?? '60000', 10),
  RATE_LIMIT_MAX_REQUESTS:  parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] ?? '100', 10),
  DOWNSTREAM_TIMEOUT_MS:    parseInt(process.env['DOWNSTREAM_TIMEOUT_MS']   ?? '5000', 10),
};
