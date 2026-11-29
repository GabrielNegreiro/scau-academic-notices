import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getCorsOptions } from './config/cors.js';
import { errorHandler } from './middlewares/error-handler.js';
import { notFound } from './middlewares/not-found.js';
import type { AuthRepository } from './modules/auth/auth.repository.js';
import { createApiRouter } from './routes.js';

export function createApp(authRepository?: AuthRepository) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(getCorsOptions()));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(authRepository));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

