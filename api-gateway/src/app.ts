import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { config }              from './config/env';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware';
import { requestIdMiddleware } from './middleware/request-id.middleware';
import { authMiddleware }      from './middleware/auth.middleware';
import { errorMiddleware }     from './middleware/error.middleware';

import { healthRouter }        from './routes/health.routes';
import { authRouter }          from './routes/auth.routes';
import { usersRouter }         from './routes/users.routes';
import { notificationsRouter } from './routes/notifications.routes';

const app: Application = express();

// ── Security headers ──────────────────────────────────────────────────────────
app.use(helmet());

// ── CORS ──────────────────────────────────────────────────────────────────────
// Origins are read from CORS_ALLOWED_ORIGINS env var (comma-separated list or "*")
const allowedOrigins = config.CORS_ALLOWED_ORIGINS === '*'
  ? '*'
  : config.CORS_ALLOWED_ORIGINS.split(',').map((s) => s.trim());

app.use(cors({
  origin:      allowedOrigins,
  credentials: allowedOrigins !== '*',
  methods:     ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
}));

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ── Correlation ID (must come before logger so morgan can log requestId) ──────
app.use(requestIdMiddleware);

// ── Structured request logger ─────────────────────────────────────────────────
// Includes X-Request-Id in every log line for log correlation
morgan.token('request-id', (req: Request) => req.requestId);
app.use(morgan(':method :url :status :res[content-length] - :response-time ms | rid=:request-id'));

// ── Rate limiting (global — covers all routes including public ones) ───────────
app.use(rateLimitMiddleware);

// ── Public routes (no JWT) ────────────────────────────────────────────────────
app.use('/health', healthRouter);
app.use('/auth',   authRouter);

// ── Protected routes — JWT required ──────────────────────────────────────────
// authMiddleware runs before any /api route handler
app.use('/api', authMiddleware);
app.use('/api/users',         usersRouter);
app.use('/api/notifications', notificationsRouter);

// ── 404 ────────────────────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// ── Global error handler (must be last) ───────────────────────────────────────
app.use(errorMiddleware);

export default app;
