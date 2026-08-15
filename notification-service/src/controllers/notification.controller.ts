import { Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service';

/**
 * NotificationController
 * Exposes READ-ONLY query endpoints over the in-memory notification log.
 * The controller receives a NotificationService instance via constructor injection.
 */
export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  getAll = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.status(200).json({ data: this.service.getProcessed() });
    } catch (err) { next(err); }
  };

  getStatus = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.status(200).json({ data: this.service.getStatus() });
    } catch (err) { next(err); }
  };
}
