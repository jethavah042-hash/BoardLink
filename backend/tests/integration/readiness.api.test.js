import request from 'supertest';
import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';

describe('GET /api/ready (mocked database state integration)', () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    nodeEnv: 'test',
  });

  const originalDescriptor = Object.getOwnPropertyDescriptor(
    mongoose.connection,
    'readyState',
  );

  function stubReadyState(state) {
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => state,
    });
  }

  afterEach(() => {
    if (originalDescriptor) {
      Object.defineProperty(
        mongoose.connection,
        'readyState',
        originalDescriptor,
      );
    }
  });

  it('returns HTTP 200 and Cache-Control: no-store when mocked readyState is connected (1)', async () => {
    stubReadyState(1);

    const res = await request(app).get('/api/ready');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      success: true,
      status: 'ready',
      database: 'connected',
    });
  });

  it.each([
    ['disconnected', 0],
    ['connecting', 2],
    ['disconnecting', 3],
    ['unknown', 99],
  ])(
    'returns HTTP 503 and Cache-Control: no-store when mocked state is %s (%i)',
    async (_label, state) => {
      stubReadyState(state);

      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(503);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body).toEqual({
        success: false,
        status: 'not_ready',
        database: 'disconnected',
      });
    },
  );

  it('reflects dynamic state transitions across consecutive requests without initiating a connection', async () => {
    const connectSpy = vi.spyOn(mongoose, 'connect');

    stubReadyState(0);
    const unavailable = await request(app).get('/api/ready');
    expect(unavailable.status).toBe(503);

    stubReadyState(1);
    const available = await request(app).get('/api/ready');
    expect(available.status).toBe(200);

    expect(connectSpy).not.toHaveBeenCalled();
  });
});
