import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { PrismaAuthRepository, type AuthRepository } from './modules/auth/auth.repository.js';
import { createAvisosRouter } from './modules/avisos/avisos.routes.js';
import { PrismaAvisosRepository, type AvisosRepository } from './modules/avisos/avisos.repository.js';
import { JwtTokenService } from './shared/auth/jwt-token.js';

export function createApiRouter(
  authRepository: AuthRepository = new PrismaAuthRepository(),
  avisosRepository: AvisosRepository = new PrismaAvisosRepository(),
): Router {
  const router = Router();
  const tokens = new JwtTokenService();
  router.use('/health', healthRouter);
  router.use('/auth', createAuthRouter(authRepository, tokens));
  router.use('/avisos', createAvisosRouter(authRepository, tokens, avisosRepository));
  return router;
}

