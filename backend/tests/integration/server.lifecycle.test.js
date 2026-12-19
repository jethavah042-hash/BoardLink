import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../..');
const BACKEND_DIR = path.resolve(__dirname, '../..');

function runServerSubprocess({ cwd = BACKEND_DIR, scriptPath = 'src/server.js', env = {} }) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath], {
      cwd,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

async function getUnusedLocalPort() {
  const srv = net.createServer();
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  await new Promise((resolve) => srv.close(resolve));
  return port;
}

describe('server startup and lifecycle (isolated subprocess & mocked doubles)', () => {
  let baselineSigintListeners = [];
  let baselineSigtermListeners = [];

  beforeEach(() => {
    baselineSigintListeners = [...process.listeners('SIGINT')];
    baselineSigtermListeners = [...process.listeners('SIGTERM')];
  });

  afterEach(() => {
    for (const listener of process.listeners('SIGINT')) {
      if (!baselineSigintListeners.includes(listener)) {
        process.off('SIGINT', listener);
      }
    }
    for (const listener of process.listeners('SIGTERM')) {
      if (!baselineSigtermListeners.includes(listener)) {
        process.off('SIGTERM', listener);
      }
    }

    vi.doUnmock('../../src/config/db.js');
    vi.doUnmock('../../src/config/env.js');
    vi.doUnmock('../../src/app.js');
    vi.resetModules();
  });

  it('aborts startup before MongoDB connection when environment validation fails (from root and backend cwd)', async () => {
    const fromBackend = await runServerSubprocess({
      cwd: BACKEND_DIR,
      scriptPath: 'src/server.js',
      env: {
        NODE_ENV: 'staging',
        PORT: '5555',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/boardlink_test',
        CORS_ORIGIN: 'http://localhost:5173',
      },
    });
    const fromRoot = await runServerSubprocess({
      cwd: REPO_ROOT,
      scriptPath: 'backend/src/server.js',
      env: {
        NODE_ENV: 'test',
        PORT: 'invalid_port',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/boardlink_test',
        CORS_ORIGIN: 'http://localhost:5173',
      },
    });

    expect(fromBackend.code).toBe(1);
    expect(fromBackend.stdout).not.toContain('MongoDB connected');
    expect(fromBackend.stderr).toContain('NODE_ENV');

    expect(fromRoot.code).toBe(1);
    expect(fromRoot.stdout).not.toContain('MongoDB connected');
    expect(fromRoot.stderr).toContain('PORT');
  });

  it('aborts startup safely when MONGODB_URI is empty without starting HTTP server', async () => {
    const res = await runServerSubprocess({
      cwd: BACKEND_DIR,
      scriptPath: 'src/server.js',
      env: {
        NODE_ENV: 'test',
        PORT: '5555',
        MONGODB_URI: '',
        CORS_ORIGIN: 'http://localhost:5173',
      },
    });

    expect(res.code).toBe(1);
    expect(res.stdout).not.toContain('running on');
    expect(res.stderr).toContain('MONGODB_URI is required.');
  });

  it('prevents HTTP startup when MongoDB endpoint is unreachable (isolated unused port)', async () => {
    const unusedPort = await getUnusedLocalPort();
    const res = await runServerSubprocess({
      cwd: BACKEND_DIR,
      scriptPath: 'src/server.js',
      env: {
        NODE_ENV: 'test',
        PORT: '5556',
        MONGODB_URI: `mongodb://127.0.0.1:${unusedPort}/boardlink_test`,
        CORS_ORIGIN: 'http://localhost:5173',
      },
    });

    expect(res.code).toBe(1);
    expect(res.stdout).not.toContain('running on');
    expect(res.stderr).toContain('Failed to connect to MongoDB');
  });

  it('disconnects MongoDB and exits with code 1 when HTTP bind fails with EADDRINUSE (mocked lifecycle)', async () => {
    vi.resetModules();

    const connectDB = vi.fn().mockResolvedValue({});
    const disconnectDB = vi.fn().mockResolvedValue({ disconnected: true });
    const fakeServer = new EventEmitter();
    fakeServer.close = vi.fn((cb) => cb());

    vi.doMock('../../src/config/env.js', () => ({
      getEnvConfig: () => ({
        nodeEnv: 'test',
        port: 5599,
        mongoUri: 'mongodb://127.0.0.1:27017/boardlink_test',
        corsOrigins: ['http://localhost:5173'],
      }),
    }));
    vi.doMock('../../src/config/db.js', () => ({
      connectDB,
      disconnectDB,
    }));
    vi.doMock('../../src/app.js', () => ({
      createApp: () => ({
        listen: () => {
          queueMicrotask(() => {
            const err = new Error('Address in use');
            err.code = 'EADDRINUSE';
            fakeServer.emit('error', err);
          });
          return fakeServer;
        },
      }),
    }));

    vi.spyOn(console, 'error').mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {});

    await import('../../src/server.js');
    await vi.waitFor(() => {
      expect(exitSpy).toHaveBeenCalledWith(1);
    });

    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(disconnectDB).toHaveBeenCalledTimes(1);
  });

  it('performs idempotent graceful shutdown closing HTTP server and MongoDB on simulated SIGTERM/SIGINT', async () => {
    vi.resetModules();

    const connectDB = vi.fn().mockResolvedValue({});
    const disconnectDB = vi.fn().mockResolvedValue({ disconnected: true });
    const fakeServer = new EventEmitter();
    fakeServer.close = vi.fn((cb) => cb());

    vi.doMock('../../src/config/env.js', () => ({
      getEnvConfig: () => ({
        nodeEnv: 'test',
        port: 5598,
        mongoUri: 'mongodb://127.0.0.1:27017/boardlink_test',
        corsOrigins: ['http://localhost:5173'],
      }),
    }));
    vi.doMock('../../src/config/db.js', () => ({
      connectDB,
      disconnectDB,
    }));
    vi.doMock('../../src/app.js', () => ({
      createApp: () => ({
        listen: () => {
          queueMicrotask(() => fakeServer.emit('listening'));
          return fakeServer;
        },
      }),
    }));

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {});

    await import('../../src/server.js');
    await vi.waitFor(() => {
      expect(logSpy).toHaveBeenCalledWith(
        'BoardLink API server running on http://localhost:5598',
      );
    });

    // Simulate duplicate shutdown signals (distinct from OS signal delivery on Windows)
    process.emit('SIGTERM');
    process.emit('SIGINT');

    await vi.waitFor(() => {
      expect(exitSpy).toHaveBeenCalledWith(0);
    });

    expect(fakeServer.close).toHaveBeenCalledTimes(1);
    expect(disconnectDB).toHaveBeenCalledTimes(1);
    expect(exitSpy).toHaveBeenCalledTimes(1);
  });
});
