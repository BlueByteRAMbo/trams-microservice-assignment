/**
 * Augments the Express Request type to carry the decoded JWT payload
 * and the correlation request-id, both set by middleware before any route handler runs.
 */
declare global {
  namespace Express {
    interface Request {
      /** Decoded JWT payload, set by authMiddleware on protected routes. */
      user?: { sub: string; email: string };
      /** Correlation ID (X-Request-Id header value), set by requestIdMiddleware. */
      requestId: string;
    }
  }
}
export {};
