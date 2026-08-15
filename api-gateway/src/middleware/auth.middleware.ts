import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { UnauthorizedError } from '../errors/app.errors';

interface TokenPayload {
  sub: string;
  email: string;
}

/**
 * authMiddleware
 * Validates the Bearer JWT on every request it guards.
 * On success, attaches the decoded payload to req.user.
 * Returns 401 for missing, malformed, or expired tokens — never leaks details.
 *
 * Apply ONLY to /api/* routes; /health and /auth/login are intentionally public.
 */
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers['authorization'];
  if (!header?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Authorization header missing or malformed'));
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }) as TokenPayload;
    req.user = { sub: decoded.sub, email: decoded.email };
    next();
  } catch (err) {
    const isExpired = (err as Error).name === 'TokenExpiredError';
    next(new UnauthorizedError(isExpired ? 'Token expired' : 'Invalid token'));
  }
}
