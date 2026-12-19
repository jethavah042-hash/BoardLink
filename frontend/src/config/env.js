/**
 * Frontend environment configuration validation.
 * Note: All VITE_* environment variables are publicly embedded in client bundles.
 * Never store secrets, database URIs, or private credentials in frontend configuration.
 */

/**
 * Validate and normalize the configured backend API base URL.
 * Requires an explicit http:// or https:// URL ending at /api with no credentials,
 * query string, or hash fragment. Trailing slashes are stripped consistently.
 *
 * @param {unknown} rawValue
 * @returns {string}
 */
export function validateApiBaseUrl(rawValue) {
  if (typeof rawValue !== 'string' || rawValue.trim().length === 0) {
    throw new Error(
      'VITE_API_BASE_URL is required and must be a valid http:// or https:// URL ending at /api.',
    );
  }

  const trimmed = rawValue.trim();

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      'VITE_API_BASE_URL must be a valid http:// or https:// URL.',
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      'VITE_API_BASE_URL must use the http:// or https:// protocol.',
    );
  }

  if (parsed.username.length > 0 || parsed.password.length > 0) {
    throw new Error(
      'VITE_API_BASE_URL must not contain embedded credentials.',
    );
  }

  if (parsed.search.length > 0 || parsed.hash.length > 0) {
    throw new Error(
      'VITE_API_BASE_URL must not contain query parameters or URL fragments.',
    );
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  if (normalizedPath !== '/api' && !normalizedPath.endsWith('/api')) {
    throw new Error(
      'VITE_API_BASE_URL must preserve the /api base path (for example, http://localhost:5000/api).',
    );
  }

  return `${parsed.origin}${normalizedPath}`;
}

/**
 * Return frozen validated frontend environment configuration.
 * Accepts optional overrides for isolated unit verification.
 *
 * @param {{ VITE_API_BASE_URL?: unknown }} [overrides]
 * @returns {Readonly<{ apiBaseUrl: string }>}
 */
export function getFrontendEnv(overrides) {
  const hasOverride =
    overrides !== undefined &&
    overrides !== null &&
    Object.prototype.hasOwnProperty.call(overrides, 'VITE_API_BASE_URL');

  const rawApiBaseUrl = hasOverride
    ? overrides.VITE_API_BASE_URL
    : import.meta.env?.VITE_API_BASE_URL;

  return Object.freeze({
    apiBaseUrl: validateApiBaseUrl(rawApiBaseUrl),
  });
}

/**
 * Convenience accessor returning the validated API base URL without trailing slash.
 *
 * @param {{ VITE_API_BASE_URL?: unknown }} [overrides]
 * @returns {string}
 */
export function getApiBaseUrl(overrides) {
  return getFrontendEnv(overrides).apiBaseUrl;
}
