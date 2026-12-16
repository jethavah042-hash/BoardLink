import request from 'supertest';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('GET /api/health (API integration)', () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    nodeEnv: 'test',
  });

  it('returns HTTP 200 with exact health payload and JSON content type', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body).toEqual({
      success: true,
      message: 'BoardLink API is running',
      status: 'healthy',
    });
  });

  it('succeeds for approved origins without initiating any MongoDB connection', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect(mongoose.connection.readyState).toBe(0);
  });

  it('remains deterministic across repeated calls without a database connection', async () => {
    const first = await request(app).get('/api/health');
    const second = await request(app).get('/api/health');

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body).toEqual(second.body);
  });
});
