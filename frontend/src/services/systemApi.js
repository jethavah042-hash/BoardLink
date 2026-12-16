import { getApiBaseUrl, validateApiBaseUrl } from '../config/env.js';

export const DEFAULT_REQUEST_TIMEOUT_MS = 5000;

/**
 * Structured error thrown by system API client methods when a request fails
 * due to configuration, network, timeout, cancellation, invalid JSON, or HTTP errors.
 */
export class SystemApiError extends Error {
  /**
   * @param {string} message
   * @param {object} [details]
   * @param {string} [details.code]
   * @param {number | null} [details.status]
   */
  constructor(message, { code = 'SYSTEM_API_ERROR', status = null } = {}) {
    super(message);
    this.name = 'SystemApiError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Safely join an API endpoint path onto a validated API base URL without duplicating /api.
 *
 * @param {string} endpointPath
 * @param {string} [baseUrl]
 * @returns {string}
 */
export function buildApiEndpointUrl(endpointPath, baseUrl) {
  if (typeof endpointPath !== 'string' || endpointPath.trim().length === 0) {
    throw new SystemApiError('Endpoint path must be a non-empty string.', {
      code: 'INVALID_ENDPOINT',
    });
  }

  const normalizedBaseUrl = baseUrl
    ? validateApiBaseUrl(baseUrl)
    : getApiBaseUrl();

  let cleanPath = endpointPath.trim().replace(/^\/+/, '');
  if (cleanPath === 'api') {
    cleanPath = '';
  } else if (cleanPath.startsWith('api/')) {
    cleanPath = cleanPath.slice(4);
  }

  return cleanPath.length > 0
    ? `${normalizedBaseUrl}/${cleanPath}`
    : normalizedBaseUrl;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateTimeoutMs(timeoutMs) {
  if (
    typeof timeoutMs !== 'number' ||
    !Number.isFinite(timeoutMs) ||
    timeoutMs <= 0
  ) {
    throw new SystemApiError('timeoutMs must be a positive finite number.', {
      code: 'INVALID_TIMEOUT',
    });
  }
}

async function fetchSystemJson(
  endpointPath,
  { signal, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, baseUrl, fetchImpl } = {},
) {
  validateTimeoutMs(timeoutMs);

  const activeFetch = fetchImpl ?? globalThis.fetch;
  if (typeof activeFetch !== 'function') {
    throw new SystemApiError('Fetch API is unavailable in this environment.', {
      code: 'FETCH_UNAVAILABLE',
    });
  }

  const url = buildApiEndpointUrl(endpointPath, baseUrl);
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(signal?.reason);
  };

  if (signal) {
    if (signal.aborted) {
      throw new SystemApiError('Request was cancelled.', {
        code: 'ABORT_ERROR',
      });
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let response;
  try {
    response = await activeFetch(url, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new SystemApiError(
        `Request timed out after ${timeoutMs}ms.`,
        { code: 'TIMEOUT_ERROR' },
      );
    }

    if (signal?.aborted || error?.name === 'AbortError') {
      throw new SystemApiError('Request was cancelled.', {
        code: 'ABORT_ERROR',
      });
    }

    throw new SystemApiError('Unable to reach the BoardLink API server.', {
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new SystemApiError('Received an invalid JSON response from API.', {
      code: 'INVALID_JSON',
      status: response.status,
    });
  }

  return { response, payload };
}

/**
 * Fetch Express HTTP API liveness from GET /api/health.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @param {number} [options.timeoutMs]
 * @param {string} [options.baseUrl]
 * @param {typeof fetch} [options.fetchImpl]
 * @returns {Promise<{
 *   ok: boolean,
 *   httpStatus: number,
 *   healthy: boolean,
 *   success: boolean,
 *   status: string,
 *   message: string,
 * }>}
 */
export async function getApiHealth(options = {}) {
  const { response, payload } = await fetchSystemJson('/health', options);

  if (!response.ok) {
    const errorMessage =
      isPlainObject(payload) && typeof payload.message === 'string'
        ? payload.message
        : `Health check failed with HTTP ${response.status}.`;
    throw new SystemApiError(errorMessage, {
      code: 'HTTP_ERROR',
      status: response.status,
    });
  }

  if (
    !isPlainObject(payload) ||
    typeof payload.success !== 'boolean' ||
    typeof payload.status !== 'string'
  ) {
    throw new SystemApiError('Unexpected health response format.', {
      code: 'INVALID_RESPONSE',
      status: response.status,
    });
  }

  return {
    ok: response.ok,
    httpStatus: response.status,
    healthy: payload.success === true && payload.status === 'healthy',
    success: payload.success,
    status: payload.status,
    message: typeof payload.message === 'string' ? payload.message : '',
  };
}

/**
 * Fetch backend + MongoDB readiness from GET /api/ready.
 * Preserves HTTP 503 with a valid not_ready payload as a structured non-error result.
 *
 * @param {object} [options]
 * @param {AbortSignal} [options.signal]
 * @param {number} [options.timeoutMs]
 * @param {string} [options.baseUrl]
 * @param {typeof fetch} [options.fetchImpl]
 * @returns {Promise<{
 *   ok: boolean,
 *   httpStatus: number,
 *   ready: boolean,
 *   success: boolean,
 *   status: string,
 *   database: string,
 * }>}
 */
export async function getDatabaseReadiness(options = {}) {
  const { response, payload } = await fetchSystemJson('/ready', options);

  const isExpectedStatus = response.status === 200 || response.status === 503;
  if (!isExpectedStatus) {
    const errorMessage =
      isPlainObject(payload) && typeof payload.message === 'string'
        ? payload.message
        : `Readiness check failed with HTTP ${response.status}.`;
    throw new SystemApiError(errorMessage, {
      code: 'HTTP_ERROR',
      status: response.status,
    });
  }

  if (
    !isPlainObject(payload) ||
    typeof payload.success !== 'boolean' ||
    typeof payload.status !== 'string' ||
    typeof payload.database !== 'string'
  ) {
    throw new SystemApiError('Unexpected readiness response format.', {
      code: 'INVALID_RESPONSE',
      status: response.status,
    });
  }

  return {
    ok: response.status === 200,
    httpStatus: response.status,
    ready:
      response.status === 200 &&
      payload.success === true &&
      payload.status === 'ready' &&
      payload.database === 'connected',
    success: payload.success,
    status: payload.status,
    database: payload.database,
  };
}
