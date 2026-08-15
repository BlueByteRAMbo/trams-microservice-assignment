/**
 * notification.routes.ts
 *
 * READ-ONLY query endpoints. Events are received via NATS JetStream (see
 * src/events/consumer.ts), not through any REST endpoint. These routes
 * exist only to expose the processed notification log for observability.
 */

import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { NotificationService }    from '../services/notification.service';

export function createNotificationRouter(service: NotificationService): Router {
  const controller = new NotificationController(service);
  const router     = Router();

  router.get('/',       controller.getAll);
  router.get('/status', controller.getStatus);

  return router;
}
