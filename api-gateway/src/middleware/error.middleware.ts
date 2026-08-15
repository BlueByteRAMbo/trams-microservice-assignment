import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app.errors';

/**
 * Global error handler — must be the last middleware registered in app.ts.
 * Never leaks stack traces; always responds with { error: { code, message } }.
 */
export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }
  // Unexpected error — log server-side, return opaque message to client
  console.error(`[error] requestId=${req.requestId} ${err.stack ?? err.message}`);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
}
