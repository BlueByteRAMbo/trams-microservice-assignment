import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { healthRouter } from './routes/health.routes';
import { userRouter }   from './routes/user.routes';
import { errorMiddleware } from './middleware/error.middleware';

const app: Application = express();

// ── Security / utility middleware ─────────────────────────────────────────────
app.use(helmet());
// Internal service — only the API Gateway (same Docker network) should call us.
// Restrict CORS to reject arbitrary browser cross-origin requests.
app.use(cors({ origin: false }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ── Request logger ─────────────────────────────────────────────────────────────
// morgan 'combined' emits Apache-style logs: method, url, status, response-time
app.use(morgan('combined'));

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/health',     healthRouter);
app.use('/api/users',  userRouter);

// ── 404 ────────────────────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// ── Global error handler (must be last) ───────────────────────────────────────
app.use(errorMiddleware);

export default app;
