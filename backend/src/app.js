import express from 'express';
import cors from 'cors';
import apiRouter from './routes/index.js';
import { createCorsOptions } from './config/cors.js';
import { createSecurityMiddleware } from './middleware/security.middleware.js';
import { notFoundMiddleware } from './middleware/notFound.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';

/**
 * Create a configured Express application using explicit validated configuration.
 * Keeps module import side-effect free (no server bind, no DB connection, no .env load).
 *
 * @param {object} config
 * @param {ReadonlyArray<string>} config.corsOrigins
 * @param {string} [config.nodeEnv]
 */
export function createApp(config) {
  const corsOrigins = config?.corsOrigins;
  const nodeEnv = config?.nodeEnv ?? process.env.NODE_ENV ?? 'development';

  const corsOptions = createCorsOptions(corsOrigins);
  const securityMiddleware = createSecurityMiddleware({ nodeEnv });

  const app = express();

  app.disable('x-powered-by');

  app.use(securityMiddleware);
  app.use(cors(corsOptions));

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  app.use('/api', apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

export default createApp;
