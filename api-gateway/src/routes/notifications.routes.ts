import { Router } from 'express';
import { NotificationsController } from '../controllers/notifications.controller';

const notificationsRouter = Router();
const controller           = new NotificationsController();

notificationsRouter.get('/',       controller.getAll);
notificationsRouter.get('/status', controller.getStatus);

export { notificationsRouter };
