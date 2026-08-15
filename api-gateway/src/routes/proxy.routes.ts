import { Router, Request, Response } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import type { Socket } from 'net';
import { config } from '../config/env';

const proxyRouter = Router();

/** Narrow the res union so we can call Express methods safely. */
function sendGatewayError(res: Response | Socket, message: string): void {
  if ('status' in res) {
    (res as Response).status(502).json({ status: 'error', message });
  }
}

/**
 * Proxy /api/users/** -> user-service
 */
proxyRouter.use(
  '/api/users',
  createProxyMiddleware({
    target: config.USER_SERVICE_URL,
    changeOrigin: true,
    on: {
      error: (_err: Error, _req: Request, res: Response | Socket) => {
        sendGatewayError(res, 'user-service unavailable');
      },
    },
  })
);

/**
 * Proxy /api/notifications/** -> notification-service
 */
proxyRouter.use(
  '/api/notifications',
  createProxyMiddleware({
    target: config.NOTIFICATION_SERVICE_URL,
    changeOrigin: true,
    on: {
      error: (_err: Error, _req: Request, res: Response | Socket) => {
        sendGatewayError(res, 'notification-service unavailable');
      },
    },
  })
);

export { proxyRouter };
