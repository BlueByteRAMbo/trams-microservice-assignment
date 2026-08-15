import 'dotenv/config';
import app from './app';
import { config } from './config/env';
import { connectNats, closeNats } from './events/nats.client';

async function main(): Promise<void> {
  // 1. Start HTTP server first — always available regardless of NATS state
  const server = app.listen(config.PORT, () => {
    console.log(`[${config.SERVICE_NAME}] HTTP server listening on http://localhost:${config.PORT}`);
    console.log(`[${config.SERVICE_NAME}] NODE_ENV=${config.NODE_ENV}`);
  });

  // 2. Connect to NATS asynchronously — failure is logged but does NOT crash the server
  connectNats().catch((err: Error) => {
    console.error(`[${config.SERVICE_NAME}] NATS connection failed at startup: ${err.message}`);
  });

  // 3. Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[${config.SERVICE_NAME}] ${signal} received — shutting down gracefully…`);
    server.close(async () => {
      await closeNats();
      console.log(`[${config.SERVICE_NAME}] Shutdown complete.`);
      process.exit(0);
    });

    // Force exit if graceful shutdown stalls
    setTimeout(() => {
      console.error(`[${config.SERVICE_NAME}] Forced shutdown after timeout.`);
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT',  () => void shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
