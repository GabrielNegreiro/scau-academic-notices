import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { PrismaAuthRepository, type AuthRepository } from './modules/auth/auth.repository.js';
import { createAvisosRouter, createCategoriasRouter, createSetoresRouter } from './modules/avisos/avisos.routes.js';
import { PrismaAvisosRepository, type AvisosRepository } from './modules/avisos/avisos.repository.js';
import { PrismaAvisosManagementRepository, type AvisosManagementRepository } from './modules/avisos/avisos.management.repository.js';
import { PrismaSetoresRepository, type SetoresRepository } from './modules/avisos/avisos.setores.repository.js';
import { JwtTokenService } from './shared/auth/jwt-token.js';
import { createAdminRouter } from './modules/admin/admin.routes.js';

export function createApiRouter(
  authRepository: AuthRepository = new PrismaAuthRepository(),
  avisosRepository: AvisosRepository = new PrismaAvisosRepository(),
  managementRepository: AvisosManagementRepository = new PrismaAvisosManagementRepository(),
  setoresRepository: SetoresRepository = new PrismaSetoresRepository(),
): Router {
  const router = Router();
  const tokens = new JwtTokenService();
  router.use('/health', healthRouter);
  router.use('/auth', createAuthRouter(authRepository, tokens));
  router.use('/admin', createAdminRouter(authRepository, tokens));
  router.use('/avisos', createAvisosRouter(authRepository, tokens, avisosRepository, managementRepository));
  router.use('/categorias', createCategoriasRouter(authRepository, tokens, managementRepository));
  router.use('/setores', createSetoresRouter(authRepository, tokens, setoresRepository));
  return router;
}

