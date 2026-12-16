import helmet from 'helmet';

/**
 * Create Helmet HTTP security header middleware tailored to the active environment.
 *
 * In non-production environments (such as local HTTP development), HSTS and CSP
 * `upgrade-insecure-requests` are disabled so plain HTTP localhost traffic is
 * not forced to HTTPS. Production preserves full Helmet v9 defaults.
 *
 * @param {object} [options]
 * @param {string} [options.nodeEnv]
 */
export function createSecurityMiddleware({ nodeEnv = 'development' } = {}) {
  if (nodeEnv === 'production') {
    return helmet();
  }

  return helmet({
    strictTransportSecurity: false,
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'upgrade-insecure-requests': null,
      },
    },
  });
}
