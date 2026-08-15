import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';
import { callDownstream } from '../http/downstream.client';

/**
 * NotificationsController — proxies read-only notification state queries
 * to notification-service. The service does NOT push events here;
 * it receives them from NATS JetStream independently.
 */
export class NotificationsController {
  getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream(
        { url: `${config.NOTIFICATION_SERVICE_URL}/api/notifications`, method: 'GET' },
        req.requestId,
      );
      res.status(r.status).json(r.data);
    } catch (err) { next(err); }
  };

  getStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream(
        { url: `${config.NOTIFICATION_SERVICE_URL}/api/notifications/status`, method: 'GET' },
        req.requestId,
      );
      res.status(r.status).json(r.data);
    } catch (err) { next(err); }
  };
}
