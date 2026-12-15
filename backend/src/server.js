import dotenv from 'dotenv';
import app from './app.js';

dotenv.config({ quiet: true });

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

const port = parsePort(process.env.PORT);

if (port === null) {
  console.error(
    'Invalid PORT configuration. PORT must be an integer between 1 and 65535.',
  );
  process.exit(1);
}

const environment = process.env.NODE_ENV || 'development';
let isShuttingDown = false;

const server = app.listen(port, () => {
  console.log(`BoardLink API server running on http://localhost:${port}`);
  console.log(`Environment: ${environment}`);
});

server.on('error', (error) => {
  if (error?.code === 'EADDRINUSE') {
    console.error(
      `Port ${port} is already in use. Stop the conflicting process or configure a different PORT.`,
    );
  } else {
    console.error(
      `Failed to start BoardLink API server: ${error?.code || error?.name || 'Unknown error'}`,
    );
  }
  process.exit(1);
});

function gracefulShutdown(signal) {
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

  server.close((err) => {
    clearTimeout(forceExitTimer);
    if (err) {
      console.error('Error while closing HTTP server.');
      process.exit(1);
    }
    console.log('BoardLink API server closed cleanly.');
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
