export const CORS_ALLOWED_METHODS = Object.freeze([
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
]);

export const CORS_ALLOWED_HEADERS = Object.freeze([
  'Content-Type',
  'Authorization',
]);

export const CORS_PREFLIGHT_MAX_AGE_SECONDS = 600;
export const CORS_ERROR_CODE = 'CORS_ORIGIN_NOT_ALLOWED';

/**
 * Controlled error thrown when an incoming request Origin is not in the allowlist.
 */
export class CorsPolicyError extends Error {
  constructor() {
    super('Origin not allowed by CORS policy');
    this.name = 'CorsPolicyError';
    this.statusCode = 403;
    this.code = CORS_ERROR_CODE;
  }
}

function normalizeAllowedOrigins(corsOrigins) {
  if (!Array.isArray(corsOrigins) || corsOrigins.length === 0) {
    throw new Error(
      'CORS configuration requires a non-empty array of approved origins.',
    );
  }

  const normalized = new Set();

  for (const entry of corsOrigins) {
    if (typeof entry !== 'string' || entry.trim().length === 0 || entry === '*') {
      throw new Error(
        'CORS configuration contains an invalid or wildcard origin entry.',
      );
    }

    let parsed;
    try {
      parsed = new URL(entry);
    } catch {
      throw new Error('CORS configuration contains a malformed origin URL.');
    }

    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      parsed.origin !== entry
    ) {
      throw new Error(
        'CORS configuration origins must be exact http:// or https:// origins.',
      );
    }

    normalized.add(entry);
  }

  return normalized;
}

/**
 * Evaluate whether an Origin header value is permitted against an approved origin Set.
 * Requests without an Origin header (origin === undefined) are permitted without CORS headers.
 *
 * @param {string | undefined} origin
 * @param {ReadonlySet<string> | ReadonlyArray<string>} allowedOrigins
 * @returns {boolean}
 */
export function isOriginAllowed(origin, allowedOrigins) {
  if (origin === undefined) {
    return true;
  }

  if (typeof origin !== 'string' || origin.length === 0 || origin === 'null') {
    return false;
  }

  if (allowedOrigins instanceof Set) {
    return allowedOrigins.has(origin);
  }

  if (Array.isArray(allowedOrigins)) {
    return allowedOrigins.includes(origin);
  }

  return false;
}

/**
 * Build cors middleware options from a validated array of allowed origins.
 *
 * @param {ReadonlyArray<string>} corsOrigins
 */
export function createCorsOptions(corsOrigins) {
  const allowedOriginSet = normalizeAllowedOrigins(corsOrigins);

  return {
    origin(origin, callback) {
      if (origin === undefined) {
        callback(null, false);
        return;
      }

      if (isOriginAllowed(origin, allowedOriginSet)) {
        callback(null, origin);
        return;
      }

      callback(new CorsPolicyError());
    },
    methods: [...CORS_ALLOWED_METHODS],
    allowedHeaders: [...CORS_ALLOWED_HEADERS],
    credentials: false,
    optionsSuccessStatus: 204,
    maxAge: CORS_PREFLIGHT_MAX_AGE_SECONDS,
  };
}
