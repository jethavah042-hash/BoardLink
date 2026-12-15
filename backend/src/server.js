import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendEnvPath = path.resolve(__dirname, '../.env');

dotenv.config({ path: backendEnvPath, quiet: true });

const DEFAULT_PORT = 5000;
const SHUTDOWN_TIMEOUT_MS = 10000;

function parsePort(rawPort) {
  if (rawPort === undefined || rawPort === '') {
    return DEFAULT_PORT;
  }

  if (!/^\d+$/.test(String(rawPort).trim())) {
    return null;
  }

  const parsed = Number.parseInt(String(rawPort).trim(), 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return null;
  }

  return parsed;
}

function startHttpServer(port) {
  return new Promise((resolve, reject) => {
    const httpServer = app.listen(port);

    const onListening = () => {
      httpServer.off('error', onError);
      resolve(httpServer);
    };

    const onError = (error) => {
      httpServer.off('listening', onListening);
      reject(error);
    };

    httpServer.once('listening', onListening);
    httpServer.once('error', onError);
  });
}

let server = null;
let isShuttingDown = false;

async function gracefulShutdown(signal) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Shutting down BoardLink API server...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  let exitCode = 0;

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
      server = null;
      console.log('BoardLink API server closed cleanly.');
    }

    await disconnectDB();
  } catch (error) {
    console.error(
      `Error during graceful shutdown: ${error?.message || 'Unknown error'}`,
    );
    exitCode = 1;
  } finally {
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  }
}

process.on('SIGINT', () => {
  void gracefulShutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void gracefulShutdown('SIGTERM');
});

async function startServer() {
  const port = parsePort(process.env.PORT);

  if (port === null) {
    console.error(
      'Invalid PORT configuration. PORT must be an integer between 1 and 65535.',
    );
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI;
  if (typeof mongoUri !== 'string' || mongoUri.trim().length === 0) {
    console.error('Missing required environment configuration: MONGODB_URI.');
    process.exit(1);
  }

  const environment = process.env.NODE_ENV || 'development';

  try {
    await connectDB(mongoUri);
  } catch (error) {
    console.error(
      error?.message || 'Unable to establish initial MongoDB connection.',
    );
    try {
      await disconnectDB();
    } catch {
      // Ignore secondary cleanup error during fail-fast startup abort.
    }
    process.exit(1);
  }

  try {
    server = await startHttpServer(port);
    console.log(`BoardLink API server running on http://localhost:${port}`);
    console.log(`Environment: ${environment}`);
  } catch (error) {
    if (error?.code === 'EADDRINUSE') {
      console.error(
        `Port ${port} is already in use. Stop the conflicting process or configure a different PORT.`,
      );
    } else {
      console.error(
        `Failed to start BoardLink API server: ${error?.code || error?.name || 'Unknown error'}`,
      );
    }

    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error(
        disconnectError?.message ||
          'Failed to disconnect MongoDB after HTTP startup failure.',
      );
    }
    process.exit(1);
  }
}

void startServer();
