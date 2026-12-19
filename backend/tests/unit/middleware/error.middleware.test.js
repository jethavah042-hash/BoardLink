import { describe, expect, it, vi } from 'vitest';
import { errorMiddleware } from '../../../src/middleware/error.middleware.js';
import { CorsPolicyError } from '../../../src/config/cors.js';

function createMockRes({ headersSent = false } = {}) {
  const res = {
    headersSent,
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('errorMiddleware', () => {
  it('maintains the four-argument Express error middleware signature', () => {
    expect(errorMiddleware).toHaveLength(4);
  });

  it('delegates to next(err) when headers have already been sent', () => {
    const res = createMockRes({ headersSent: true });
    const next = vi.fn();
    const err = new Error('Late failure');

    errorMiddleware(err, { method: 'GET', originalUrl: '/api/health' }, res, next);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns HTTP 403 for controlled CorsPolicyError and CORS_ORIGIN_NOT_ALLOWED markers', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = createMockRes();

    errorMiddleware(
      new CorsPolicyError(),
      { method: 'GET', originalUrl: '/api/health' },
      res,
      vi.fn(),
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Origin not allowed by CORS policy',
    });
  });

  it('returns HTTP 400 for malformed JSON payloads', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = createMockRes();
    const jsonErr = new SyntaxError('Unexpected token');
    jsonErr.status = 400;
    jsonErr.body = '{bad';

    errorMiddleware(jsonErr, { method: 'POST', originalUrl: '/api/test' }, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid JSON payload',
    });
  });

  it('returns HTTP 413 for oversized request payloads', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = createMockRes();
    const sizeErr = new Error('request entity too large');
    sizeErr.type = 'entity.too.large';

    errorMiddleware(sizeErr, { method: 'POST', originalUrl: '/api/test' }, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Request payload too large',
    });
  });

  it('preserves valid 4xx HTTP errors without treating generic errors as CORS errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = createMockRes();
    const clientErr = new Error('Bad request parameter');
    clientErr.statusCode = 422;

    errorMiddleware(clientErr, { method: 'POST', originalUrl: '/api/items' }, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Bad request parameter',
    });
  });

  it('falls back to HTTP 500 for unexpected errors and invalid status codes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = createMockRes();
    const weirdErr = new Error('Database crash');
    weirdErr.statusCode = 999;

    errorMiddleware(weirdErr, { method: 'GET', originalUrl: '/api/test' }, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error',
    });
  });

  it('suppresses stack traces and internal messages in production and redacts URIs in development logs', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const secretErr = new Error(
      'Failure connecting to mongodb+srv://admin:SecretPass99@cluster.example/boardlink',
    );

    vi.stubEnv('NODE_ENV', 'production');
    const prodRes = createMockRes();
    errorMiddleware(secretErr, { method: 'GET', originalUrl: '/api/secret' }, prodRes, vi.fn());

    expect(prodRes.status).toHaveBeenCalledWith(500);
    const prodPayload = prodRes.json.mock.calls[0][0];
    expect(prodPayload).toEqual({
      success: false,
      message: 'Internal server error',
    });
    expect(prodPayload).not.toHaveProperty('stack');
    expect(errorSpy.mock.calls[0][0]).toBe('[Error] GET /api/secret -> 500 (Error)');
    expect(errorSpy.mock.calls[0][0]).not.toContain('SecretPass99');

    vi.stubEnv('NODE_ENV', 'development');
    const devRes = createMockRes();
    errorMiddleware(secretErr, { method: 'GET', originalUrl: '/api/secret' }, devRes, vi.fn());

    expect(errorSpy.mock.calls[1][0]).toContain('[REDACTED_URI]');
    expect(errorSpy.mock.calls[1][0]).not.toContain('SecretPass99');
  });
});
