import request from 'supertest';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import createAppDefault, { createApp } from '../../src/app.js';

describe('createApp application factory', () => {
  it('exports createApp cleanly without starting an HTTP server or connecting to MongoDB', () => {
    expect(createAppDefault).toBe(createApp);
    expect(mongoose.connection.readyState).toBe(0);
  });

  it('rejects missing, empty, or wildcard CORS configuration without permissive fallbacks', () => {
    expect(() => createApp()).toThrow();
    expect(() => createApp({})).toThrow();
    expect(() => createApp({ corsOrigins: [] })).toThrow();
    expect(() => createApp({ corsOrigins: ['*'] })).toThrow();
  });

  it('creates isolated Express instances with independent CORS and Helmet configurations', async () => {
    const appA = createApp({
      corsOrigins: ['http://localhost:5173'],
      nodeEnv: 'development',
    });
    const appB = createApp({
      corsOrigins: ['https://app.boardlink.example'],
      nodeEnv: 'production',
    });

    const resAOnA = await request(appA)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    const resAOnB = await request(appB)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    const resBOnB = await request(appB)
      .get('/api/health')
      .set('Origin', 'https://app.boardlink.example');

    expect(resAOnA.status).toBe(200);
    expect(resAOnA.headers['strict-transport-security']).toBeUndefined();

    expect(resAOnB.status).toBe(403);
    expect(resBOnB.status).toBe(200);
    expect(resBOnB.headers['strict-transport-security']).toContain('max-age=');
  });
});
