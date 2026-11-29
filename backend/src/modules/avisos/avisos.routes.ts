import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import type { JwtTokenService } from '../../shared/auth/jwt-token.js';
import { AvisosController } from './avisos.controller.js';
import type { AvisosRepository } from './avisos.repository.js';
import { AvisosService } from './avisos.service.js';

export function createAvisosRouter(
  authRepository: AuthRepository,
  tokens: JwtTokenService,
  avisosRepository: AvisosRepository,
): Router {
  const controller = new AvisosController(new AvisosService(avisosRepository));
  const router = Router();

  router.use(authenticate(authRepository, tokens));
  router.get('/', controller.list);
  router.get('/:id', controller.detail);

  return router;
}
