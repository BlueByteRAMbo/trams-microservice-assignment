import rateLimit from 'express-rate-limit';
import { config } from '../config/env';

/**
 * rateLimitMiddleware
 * In-memory sliding-window rate limiter (no Redis required).
 * Default: 100 requests / 60 s per IP, configurable via env vars.
 */
export const rateLimitMiddleware = rateLimit({
  windowMs:       config.RATE_LIMIT_WINDOW_MS,
  max:            config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,  // return RateLimit-* headers
  legacyHeaders:   false,
  handler: (_req, res) => {
    res.status(429).json({
      error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests — please retry later' },
    });
  },
});
