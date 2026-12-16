import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { errorMiddleware } from '../../src/middleware/error.middleware.js';
import { notFoundMiddleware } from '../../src/middleware/notFound.middleware.js';
import { createSecurityMiddleware } from '../../src/middleware/security.middleware.js';

describe('API error handling integration', () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    nodeEnv: 'test',
  });

  it('returns HTTP 404 with standard payload for unknown API and root routes', async () => {
    const api404 = await request(app).get('/api/does-not-exist');
    const root404 = await request(app).get('/unknown-root');

    for (const res of [api404, root404]) {
      expect(res.status).toBe(404);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.body).toEqual({
        success: false,
        message: 'Route not found',
      });
    }
  });

  it('returns sanitized HTTP 400 for malformed JSON payloads', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .post('/api/test')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body).toEqual({
      success: false,
      message: 'Invalid JSON payload',
    });
  });

  it('returns HTTP 413 for oversized JSON and URL-encoded payloads exceeding 100kb', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const oversizedText = 'a'.repeat(120 * 1024);

    const jsonRes = await request(app)
      .post('/api/test')
      .set('Content-Type', 'application/json')
      .send({ data: oversizedText });

    const formRes = await request(app)
      .post('/api/test')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(`payload=${oversizedText}`);

    for (const res of [jsonRes, formRes]) {
      expect(res.status).toBe(413);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.body).toEqual({
        success: false,
        message: 'Request payload too large',
      });
    }
  });

  it('returns HTTP 403 for rejected origins via centralized CORS error handling', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://rejected.example');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      message: 'Origin not allowed by CORS policy',
    });
  });

  it('returns sanitized HTTP 500 without stack traces in an isolated error simulation app', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('NODE_ENV', 'production');

    const isolatedApp = express();
    isolatedApp.disable('x-powered-by');
    isolatedApp.use(createSecurityMiddleware({ nodeEnv: 'production' }));
    isolatedApp.get('/boom', () => {
      throw new Error('Secret failure mongodb://admin:SuperSecret@host/db');
    });
    isolatedApp.use(notFoundMiddleware);
    isolatedApp.use(errorMiddleware);

    const res = await request(isolatedApp).get('/boom');

    expect(res.status).toBe(500);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body).toEqual({
      success: false,
      message: 'Internal server error',
    });
    expect(res.body).not.toHaveProperty('stack');
    expect(JSON.stringify(res.body)).not.toContain('SuperSecret');
  });
});
