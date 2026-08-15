import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { config } from '../config/env';
import { BadGatewayError, ServiceUnavailableError } from '../errors/app.errors';

export interface DownstreamResponse {
  status: number;
  data: unknown;
}

/**
 * callDownstream
 *
 * Single entry point for all upstream HTTP calls. Adds:
 *   - Configurable timeout (DOWNSTREAM_TIMEOUT_MS, default 5 s)
 *   - Circuit-breaker-style error translation:
 *       Network / ECONNREFUSED / ETIMEDOUT  → 503 ServiceUnavailableError
 *       Upstream 5xx                        → 502 BadGatewayError
 *       Upstream 4xx                        → forwarded as-is (client error)
 *   - X-Request-Id forwarded to every downstream call for log correlation
 */
export async function callDownstream(
  cfg: AxiosRequestConfig,
  requestId?: string,
): Promise<DownstreamResponse> {
  try {
    const res = await axios({
      timeout: config.DOWNSTREAM_TIMEOUT_MS,
      ...cfg,
      headers: {
        ...(cfg.headers as Record<string, string> | undefined),
        ...(requestId ? { 'X-Request-Id': requestId } : {}),
      },
    });
    return { status: res.status, data: res.data };
  } catch (err) {
    const ae = err as AxiosError;

    if (ae.response) {
      const { status, data } = ae.response;
      // Upstream server error → mask as 502; don't expose internal details
      if (status >= 500) throw new BadGatewayError('Upstream service returned an error');
      // Upstream client error → forward status + body (e.g. 404, 409)
      return { status, data };
    }

    // No response: timeout, connection refused, DNS failure
    const isTimeout = ae.code === 'ECONNABORTED' || ae.code === 'ETIMEDOUT';
    throw new ServiceUnavailableError(
      isTimeout ? 'Upstream service timed out' : 'Upstream service is unreachable',
    );
  }
}
