import 'dotenv/config';
import { config }              from './config/env';
import { createApp }           from './app';
import { ConsoleAdapter }      from './adapters/console.adapter';
import { NotificationService } from './services/notification.service';
import { connectNats, getNatsConnection, closeNats } from './events/nats.client';
import { startConsumer }       from './events/consumer';

async function main(): Promise<void> {
  // ── 1. Instantiate shared singletons ────────────────────────────────────────
  const adapter = new ConsoleAdapter();
  // To swap adapter: replace ConsoleAdapter with SendGridAdapter (or any
  // class implementing NotificationAdapter) — nothing else changes.
  const service = new NotificationService(adapter);

  // ── 2. Start HTTP server (always available, independent of NATS) ───────────
  const app    = createApp(service);
  const server = app.listen(config.PORT, () => {
    console.log(`[${config.SERVICE_NAME}] HTTP on http://localhost:${config.PORT}`);
  });

  // ── 3. Connect to NATS then start consumer ─────────────────────────────────
  await connectNats().catch((err: Error) => {
    console.error(`[${config.SERVICE_NAME}] NATS connect failed: ${err.message}`);
  });

  const nc = getNatsConnection();
  if (nc) {
    // Consumer loop runs in background — HTTP server is unaffected by it
    startConsumer(nc, service).catch((err: Error) => {
      console.error('[Consumer] Fatal error — consumer stopped:', err.message);
    });
  } else {
    console.warn('[Consumer] NATS unavailable — consumer not started. HTTP still serving.');
  }

  // ── 4. Graceful shutdown ────────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[${config.SERVICE_NAME}] ${signal} — shutting down…`);
    server.close(async () => {
      await closeNats();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT',  () => void shutdown('SIGINT'));
}

main().catch((err) => { console.error('Fatal:', err); process.exit(1); });
