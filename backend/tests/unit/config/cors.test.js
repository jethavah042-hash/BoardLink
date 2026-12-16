import { describe, expect, it, vi } from 'vitest';
import {
  CORS_ALLOWED_HEADERS,
  CORS_ALLOWED_METHODS,
  CORS_ERROR_CODE,
  CORS_PREFLIGHT_MAX_AGE_SECONDS,
  CorsPolicyError,
  createCorsOptions,
  isOriginAllowed,
} from '../../../src/config/cors.js';

describe('cors configuration', () => {
  const approvedOrigins = Object.freeze([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://app.boardlink.example',
  ]);

  describe('constants and CorsPolicyError', () => {
    it('exports expected methods, headers, cache duration, and controlled error metadata', () => {
      expect(CORS_ALLOWED_METHODS).toEqual([
        'GET',
        'HEAD',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS',
      ]);
      expect(CORS_ALLOWED_HEADERS).toEqual(['Content-Type', 'Authorization']);
      expect(CORS_PREFLIGHT_MAX_AGE_SECONDS).toBe(600);
      expect(CORS_ERROR_CODE).toBe('CORS_ORIGIN_NOT_ALLOWED');

      const err = new CorsPolicyError();
      expect(err).toBeInstanceOf(Error);
      expect(err.statusCode).toBe(403);
      expect(err.code).toBe(CORS_ERROR_CODE);
      expect(err.message).toBe('Origin not allowed by CORS policy');
    });
  });

  describe('isOriginAllowed', () => {
    it('allows requests without an Origin header (undefined)', () => {
      expect(isOriginAllowed(undefined, approvedOrigins)).toBe(true);
    });

    it('matches exact approved origins in Set or Array', () => {
      const originSet = new Set(approvedOrigins);
      expect(isOriginAllowed('http://localhost:5173', originSet)).toBe(true);
      expect(isOriginAllowed('http://127.0.0.1:5173', originSet)).toBe(true);
      expect(isOriginAllowed('https://app.boardlink.example', approvedOrigins)).toBe(true);
    });

    it.each([
      'https://unknown.example',
      'http://localhost:9999',
      'http://localhost:5173.attacker.example',
      'http://sub.localhost:5173',
      'ftp://localhost:5173',
      'null',
      '',
      'not-a-valid-origin',
      '*',
      'http://user:pass@localhost:5173',
      'http://localhost:5173/',
    ])('rejects unapproved or malformed origin "%s"', (badOrigin) => {
      expect(isOriginAllowed(badOrigin, approvedOrigins)).toBe(false);
    });
  });

  describe('createCorsOptions', () => {
    it('rejects missing, empty, invalid, or wildcard allowlists with no permissive fallback', () => {
      expect(() => createCorsOptions()).toThrow();
      expect(() => createCorsOptions([])).toThrow();
      expect(() => createCorsOptions(['*'])).toThrow();
      expect(() => createCorsOptions(['http://localhost:5173/'])).toThrow();
      expect(() => createCorsOptions(['ftp://localhost:5173'])).toThrow();
      expect(() => createCorsOptions(['not-a-url'])).toThrow();
    });

    it('builds options without mutating the supplied frozen origin array', () => {
      const options = createCorsOptions(approvedOrigins);
      expect(approvedOrigins).toHaveLength(3);
      expect(options.credentials).toBe(false);
      expect(options.optionsSuccessStatus).toBe(204);
      expect(options.maxAge).toBe(600);
      expect(options.methods).toEqual(CORS_ALLOWED_METHODS);
      expect(options.allowedHeaders).toEqual(CORS_ALLOWED_HEADERS);
    });

    it('handles approved, no-origin, and rejected origins via callback contract', () => {
      const options = createCorsOptions(approvedOrigins);

      const noOriginCb = vi.fn();
      options.origin(undefined, noOriginCb);
      expect(noOriginCb).toHaveBeenCalledWith(null, false);

      const approvedCb = vi.fn();
      options.origin('http://localhost:5173', approvedCb);
      expect(approvedCb).toHaveBeenCalledWith(null, 'http://localhost:5173');

      const rejectedCb = vi.fn();
      options.origin('https://unknown.example', rejectedCb);
      expect(rejectedCb).toHaveBeenCalledTimes(1);
      const errArg = rejectedCb.mock.calls[0][0];
      expect(errArg).toBeInstanceOf(CorsPolicyError);
      expect(errArg.statusCode).toBe(403);
      expect(errArg.code).toBe(CORS_ERROR_CODE);
    });
  });
});
