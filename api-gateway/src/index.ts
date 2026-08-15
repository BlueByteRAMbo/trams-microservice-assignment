import 'dotenv/config';
import app from './app';
import { config } from './config/env';

const server = app.listen(config.PORT, () => {
  console.log(`[${config.SERVICE_NAME}] HTTP on http://localhost:${config.PORT}`);
  console.log(`[${config.SERVICE_NAME}] NODE_ENV=${config.NODE_ENV}`);
  console.log(`[${config.SERVICE_NAME}] USER_SERVICE_URL=${config.USER_SERVICE_URL}`);
  console.log(`[${config.SERVICE_NAME}] NOTIFICATION_SERVICE_URL=${config.NOTIFICATION_SERVICE_URL}`);
});

const shutdown = (signal: string): void => {
  console.log(`[${config.SERVICE_NAME}] ${signal} — shutting down…`);
  server.close(() => {
    console.log(`[${config.SERVICE_NAME}] Shutdown complete.`);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
