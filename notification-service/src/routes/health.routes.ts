import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';

const healthRouter = Router();

/**
 * GET /health
 * Returns the service liveness status.
 */
healthRouter.get('/', HealthController.check);

export { healthRouter };
