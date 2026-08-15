import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app.errors';

/**
 * Global error-handling middleware.
 * Must be the LAST middleware registered in app.ts.
 * All errors surface as: { error: { code, message } }
 */
export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  // Unexpected error — log full stack, return generic message
  console.error('[error]', err);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  });
}
