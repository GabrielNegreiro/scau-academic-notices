import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { PrismaAuthRepository, type AuthRepository } from './modules/auth/auth.repository.js';

export function createApiRouter(authRepository: AuthRepository = new PrismaAuthRepository()): Router {
  const router = Router();
  router.use('/health', healthRouter);
  router.use('/auth', createAuthRouter(authRepository));
  return router;
}

