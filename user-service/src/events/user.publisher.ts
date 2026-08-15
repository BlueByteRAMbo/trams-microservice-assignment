import { randomUUID } from 'crypto';
import { StringCodec } from 'nats';
import { getNatsConnection } from './nats.client';
import { UserEvent, UserEventType } from '../models/user.model';

const sc = StringCodec();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function publishUserEvent(
  eventType: UserEventType,
  data: { id: string; name: string; email: string },
): Promise<void> {
  const nc = getNatsConnection();
  if (!nc) {
    console.warn(`[NATS publisher] No connection — skipping event: ${eventType}`);
    return;
  }

  const event: UserEvent = {
    eventId:    randomUUID(),
    eventType,
    occurredAt: new Date().toISOString(),
    version:    '1.0',
    data,
  };

  const payload  = sc.encode(JSON.stringify(event));
  const js       = nc.jetstream();
  const attempts = 3;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const ack = await js.publish(eventType, payload);
      console.log(`[NATS publisher] ✅ ${eventType} published (seq=${ack.seq}, attempt=${attempt})`);
      return;
    } catch (err) {
      const delay = 100 * Math.pow(2, attempt - 1);
      console.error(
        `[NATS publisher] ❌ Attempt ${attempt}/${attempts} failed for ${eventType}: ` +
        `${(err as Error).message}. ` +
        (attempt < attempts ? `Retrying in ${delay} ms…` : 'Giving up.'),
      );
      if (attempt < attempts) await sleep(delay);
    }
  }

  console.error(
    `[NATS publisher] 🚨 ALL ${attempts} ATTEMPTS FAILED for ${eventType}. ` +
    `Event NOT delivered. eventId=${event.eventId}`,
  );
}
