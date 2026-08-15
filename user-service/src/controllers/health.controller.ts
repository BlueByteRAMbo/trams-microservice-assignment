import { Request, Response } from 'express';

/**
 * HealthController
 * Handles liveness probe requests.
 */
export class HealthController {
  static check(_req: Request, res: Response): void {
    res.status(200).json({ status: 'ok' });
  }
}
