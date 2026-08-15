import { connect, NatsConnection } from 'nats';
import { config } from '../config/env';

let connection: NatsConnection | null = null;

export async function connectNats(): Promise<void> {
  if (!config.NATS_USER || !config.NATS_PASSWORD) {
    console.warn('[NATS] NATS_USER / NATS_PASSWORD not set — consumer will not start');
    return;
  }
  try {
    connection = await connect({
      servers:              config.NATS_URL,
      user:                 config.NATS_USER,
      pass:                 config.NATS_PASSWORD,
      reconnect:            true,
      maxReconnectAttempts: -1,
      reconnectTimeWait:    2000,
    });
    console.log('[NATS] Connected to', config.NATS_URL);
    void (async () => {
      for await (const s of connection!.status()) {
        console.log(`[NATS] status: ${s.type}`);
      }
    })();
  } catch (err) {
    console.error('[NATS] Connection failed:', (err as Error).message);
    connection = null;
  }
}

export function getNatsConnection(): NatsConnection | null { return connection; }

export async function closeNats(): Promise<void> {
  if (connection) { await connection.drain(); connection = null; }
}
