import { NatsConnection, StringCodec, AckPolicy } from 'nats';
import { userEventSchema } from '../schemas/event.schemas';
import { NotificationService } from '../services/notification.service';

const STREAM      = 'USER_EVENTS';
const DURABLE     = 'notification-service-durable';
const DLQ_SUBJECT = 'user.events.dlq';
const MAX_RETRIES = 3;
const sc          = StringCodec();
const failureCounts = new Map<number, number>();

async function ensureConsumer(jsm: Awaited<ReturnType<NatsConnection['jetstreamManager']>>): Promise<void> {
  try {
    await jsm.consumers.info(STREAM, DURABLE);
    console.log(`[Consumer] Durable consumer "${DURABLE}" already exists`);
  } catch {
    await jsm.consumers.add(STREAM, {
      durable_name:   DURABLE,
      ack_policy:     AckPolicy.Explicit,
      ack_wait:       30_000_000_000,
      max_deliver:    MAX_RETRIES + 2,
      filter_subject: 'user.*',
    });
    console.log(`[Consumer] Durable consumer "${DURABLE}" created`);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function handleMessage(msg: any, nc: NatsConnection, service: NotificationService): Promise<void> {
  const seq = (msg.info?.streamSequence ?? msg.seq ?? 0) as number;
  let raw = '';

  try { raw = sc.decode(msg.data as Uint8Array); } catch {
    console.error(`[Consumer] Cannot decode message seq=${seq} — acking to skip`);
    msg.ack(); return;
  }

  let event;
  try {
    const parsed = JSON.parse(raw) as unknown;
    const result = userEventSchema.safeParse(parsed);
    if (!result.success) {
      console.error(`[Consumer] Invalid payload seq=${seq}: ${result.error.message}`);
      msg.ack();
      return;
    }
    event = result.data;
  } catch {
    console.error(`[Consumer] JSON parse error seq=${seq} — acking to skip`);
    msg.ack(); return;
  }

  if (service.isDuplicate(event.eventId)) {
    console.log(`[Consumer] Duplicate eventId=${event.eventId} seq=${seq} — skipping`);
    msg.ack(); return;
  }

  const failures = failureCounts.get(seq) ?? 0;

  if (failures >= MAX_RETRIES) {
    console.error(`[Consumer] 🚨 Max retries (${MAX_RETRIES}) for eventId=${event.eventId}. Routing to DLQ.`);
    nc.publish(DLQ_SUBJECT, msg.data as Uint8Array);
    service.recordDlq(event);
    msg.ack();
    failureCounts.delete(seq);
    return;
  }

  try {
    console.log(`[Consumer] Processing eventId=${event.eventId} type=${event.eventType}`);
    await service.process(event);
    msg.ack();
    failureCounts.delete(seq);
    console.log(`[Consumer] ✅ Acked eventId=${event.eventId}`);
  } catch (err) {
    const next      = failures + 1;
    const backoffMs = 500 * Math.pow(2, failures);
    failureCounts.set(seq, next);
    console.error(
      `[Consumer] ❌ Failed eventId=${event.eventId}: ${(err as Error).message}. ` +
      `Naking with ${backoffMs} ms backoff (attempt ${next}/${MAX_RETRIES})`,
    );
    msg.nak(backoffMs);
  }
}

export async function startConsumer(nc: NatsConnection, service: NotificationService): Promise<void> {
  const jsm = await nc.jetstreamManager();
  const js  = nc.jetstream();

  await ensureConsumer(jsm);

  const consumer = await js.consumers.get(STREAM, DURABLE);
  const messages = await consumer.consume();

  console.log(`[Consumer] Listening on stream=${STREAM} durable=${DURABLE}`);

  for await (const msg of messages) {
    await handleMessage(msg, nc, service);
  }
}
