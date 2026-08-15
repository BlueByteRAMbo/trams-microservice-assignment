#!/usr/bin/env node
'use strict';

const { connect, RetentionPolicy, StorageType } = require('nats');

const STREAM_CONFIG = {
  name: 'USER_EVENTS',
  subjects: ['user.created', 'user.updated', 'user.deleted'],
  storage: StorageType.File,
  retention: RetentionPolicy.WorkQueue,
  num_replicas: 1,
  max_age: 7 * 24 * 60 * 60 * 1e9,
  max_msgs_per_subject: -1,
  discard: 'old',
};

async function main() {
  const servers = process.env['NATS_URL']      || 'nats://localhost:4222';
  const user    = process.env['NATS_USER'];
  const pass    = process.env['NATS_PASSWORD'];

  if (!user || !pass) {
    console.error('[setup-nats-stream] NATS_USER and NATS_PASSWORD must be set.');
    process.exit(1);
  }

  console.log(`[setup-nats-stream] Connecting to ${servers} …`);
  const nc  = await connect({ servers, user, pass });
  const jsm = await nc.jetstreamManager();

  try {
    const info = await jsm.streams.info(STREAM_CONFIG.name);
    console.log(
      `[setup-nats-stream] Stream "${STREAM_CONFIG.name}" already exists ` +
      `(${info.state.messages} messages) — skipping.`,
    );
  } catch (err) {
    if (err.message && err.message.includes('stream not found')) {
      await jsm.streams.add(STREAM_CONFIG);
      console.log(`[setup-nats-stream] ✅ Stream "${STREAM_CONFIG.name}" created.`);
    } else {
      throw err;
    }
  }

  await nc.drain();
  console.log('[setup-nats-stream] Done.');
}

main().catch((err) => {
  console.error('[setup-nats-stream] Fatal error:', err.message);
  process.exit(1);
});
