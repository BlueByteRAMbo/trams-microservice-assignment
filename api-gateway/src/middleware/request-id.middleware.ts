import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';

const HEADER = 'X-Request-Id';

/**
 * requestIdMiddleware
 * Reads X-Request-Id from the incoming request; generates a UUID if absent.
 * Sets req.requestId and echoes the value back in the response header so
 * clients can correlate log entries with their own records.
 * Forward req.requestId in every downstream call (set in downstream.client.ts).
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  req.requestId = (req.headers[HEADER.toLowerCase()] as string | undefined) ?? randomUUID();
  res.setHeader(HEADER, req.requestId);
  next();
}
