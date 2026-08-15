import { z } from 'zod';

/**
 * Zod schema for the UserEvent payload published by user-service.
 * Any message that fails this schema is acked + skipped (bad message
 * should not block the queue).
 */
export const userEventSchema = z.object({
  eventId:    z.string().uuid(),
  eventType:  z.enum(['user.created', 'user.updated', 'user.deleted']),
  occurredAt: z.string(),
  version:    z.literal('1.0'),
  data: z.object({
    id:    z.string(),
    name:  z.string().min(1),
    email: z.string().email(),
  }),
});

export type UserEventPayload = z.infer<typeof userEventSchema>;
