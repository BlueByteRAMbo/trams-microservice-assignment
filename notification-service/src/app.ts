import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { healthRouter }              from './routes/health.routes';
import { createNotificationRouter }  from './routes/notification.routes';
import { errorMiddleware }           from './middleware/error.middleware';
import { NotificationService }       from './services/notification.service';

export function createApp(service: NotificationService): Application {
  const app: Application = express();

  app.use(helmet());
  app.use(cors({ origin: false }));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(morgan('combined'));

  app.use('/health',             healthRouter);
  app.use('/api/notifications',  createNotificationRouter(service));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
  });

  app.use(errorMiddleware);

  return app;
}
