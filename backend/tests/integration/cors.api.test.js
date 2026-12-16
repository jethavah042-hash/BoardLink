import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('CORS API integration', () => {
  const approvedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://app.boardlink.example',
  ];

  const app = createApp({
    corsOrigins: approvedOrigins,
    nodeEnv: 'test',
  });

  it.each(approvedOrigins)(
    'allows approved origin %s with exact Access-Control-Allow-Origin and no credentials',
    async (origin) => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', origin);

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-origin']).not.toBe('*');
      expect(res.headers['access-control-allow-credentials']).toBeUndefined();
      expect(String(res.headers['vary'] || '')).toContain('Origin');
    },
  );

  it.each([
    'https://unknown.example',
    'http://localhost:9999',
    'http://localhost:5173.attacker.example',
    'http://sub.localhost:5173',
    'null',
    'not-a-valid-origin',
    '*',
    'http://user:pass@localhost:5173/app',
  ])(
    'rejects unapproved origin "%s" with HTTP 403, security headers, and no allowlist disclosure',
    async (badOrigin) => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', badOrigin);

      expect(res.status).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.body).toEqual({
        success: false,
        message: 'Origin not allowed by CORS policy',
      });
      expect(JSON.stringify(res.body)).not.toContain('127.0.0.1:5173');
    },
  );

  it('allows requests without an Origin header without setting wildcard CORS headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('returns HTTP 204 for approved OPTIONS preflight with configured methods, headers, and max-age', async () => {
    const res = await request(app)
      .options('/api/health')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect(res.headers['access-control-allow-methods']).toBe(
      'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS',
    );
    expect(res.headers['access-control-allow-headers']).toBe(
      'Content-Type,Authorization',
    );
    expect(res.headers['access-control-max-age']).toBe('600');
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('does not grant unsupported requested methods or headers in preflight response', async () => {
    const res = await request(app)
      .options('/api/health')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'TRACE')
      .set('Access-Control-Request-Headers', 'X-Custom-Unsupported');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-methods']).not.toContain('TRACE');
    expect(res.headers['access-control-allow-headers']).not.toContain(
      'X-Custom-Unsupported',
    );
  });

  it('rejects unapproved OPTIONS preflight with HTTP 403 and no CORS permission headers', async () => {
    const res = await request(app)
      .options('/api/health')
      .set('Origin', 'https://unknown.example')
      .set('Access-Control-Request-Method', 'GET');

    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.body).toEqual({
      success: false,
      message: 'Origin not allowed by CORS policy',
    });
  });
});
