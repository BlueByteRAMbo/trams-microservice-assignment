import { connect, NatsConnection } from 'nats';
import { config } from '../config/env';

let connection: NatsConnection | null = null;

/**
 * Connect to NATS. Called at startup — failure is non-fatal; the HTTP server
 * continues to serve requests and event publishing simply logs a warning.
 */
export async function connectNats(): Promise<void> {
  if (!config.NATS_USER || !config.NATS_PASSWORD) {
    console.warn('[NATS] NATS_USER / NATS_PASSWORD not set — event publishing disabled');
    return;
  }

  try {
    connection = await connect({
      servers:             config.NATS_URL,
      user:                config.NATS_USER,
      pass:                config.NATS_PASSWORD,
      reconnect:           true,
      maxReconnectAttempts: -1,  // reconnect indefinitely
      reconnectTimeWait:   2000, // 2 s between attempts
    });

    console.log('[NATS] Connected to', config.NATS_URL);

    // Log status changes (reconnecting, disconnected, etc.)
    void (async () => {
      for await (const s of connection!.status()) {
        console.log(`[NATS] status: ${s.type}`);
      }
    })();
  } catch (err) {
    console.error('[NATS] Initial connection failed:', (err as Error).message);
    connection = null;
  }
}

/** Returns the active NatsConnection, or null if not connected. */
export function getNatsConnection(): NatsConnection | null {
  return connection;
}

export async function closeNats(): Promise<void> {
  if (connection) {
    await connection.drain();
    connection = null;
    console.log('[NATS] Connection closed.');
  }
}
