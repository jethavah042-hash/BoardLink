import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

function expectCommonHelmetHeaders(headers) {
  expect(headers['x-powered-by']).toBeUndefined();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(headers['referrer-policy']).toBe('no-referrer');
  expect(headers['cross-origin-opener-policy']).toBe('same-origin');
  expect(headers['cross-origin-resource-policy']).toBe('same-origin');
  expect(headers['origin-agent-cluster']).toBe('?1');
  expect(headers['x-dns-prefetch-control']).toBe('off');
  expect(headers['x-permitted-cross-domain-policies']).toBe('none');
  expect(headers['content-security-policy']).toContain("default-src 'self'");
}

describe('Helmet HTTP security headers integration', () => {
  const devApp = createApp({
    corsOrigins: ['http://localhost:5173'],
    nodeEnv: 'development',
  });

  const prodApp = createApp({
    corsOrigins: ['https://app.boardlink.example'],
    nodeEnv: 'production',
  });

  it('applies non-production security headers across success, 404, 403, 400, 413, and 204 preflight responses', async () => {
    const responses = await Promise.all([
      request(devApp).get('/api/health'),
      request(devApp).get('/api/ready'),
      request(devApp).get('/api/unknown'),
      request(devApp).get('/api/health').set('Origin', 'https://unknown.example'),
      request(devApp)
        .post('/api/test')
        .set('Content-Type', 'application/json')
        .send('{invalid'),
      request(devApp)
        .post('/api/test')
        .set('Content-Type', 'application/json')
        .send({ data: 'x'.repeat(120 * 1024) }),
      request(devApp)
        .options('/api/health')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'GET'),
    ]);

    for (const res of responses) {
      expectCommonHelmetHeaders(res.headers);
      expect(res.headers['strict-transport-security']).toBeUndefined();
      expect(res.headers['content-security-policy']).not.toContain(
        'upgrade-insecure-requests',
      );
    }
  });

  it('enables HSTS and CSP upgrade-insecure-requests in production configuration', async () => {
    const res = await request(prodApp)
      .get('/api/health')
      .set('Origin', 'https://app.boardlink.example');

    expect(res.status).toBe(200);
    expectCommonHelmetHeaders(res.headers);
    expect(res.headers['strict-transport-security']).toContain('max-age=');
    expect(res.headers['content-security-policy']).toContain(
      'upgrade-insecure-requests',
    );
  });
});
