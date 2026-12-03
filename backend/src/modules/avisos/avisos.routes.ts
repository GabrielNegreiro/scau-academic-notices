import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { requirePasswordChanged } from '../../middlewares/require-password-changed.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import type { JwtTokenService } from '../../shared/auth/jwt-token.js';
import { AvisosController } from './avisos.controller.js';
import type { AvisosRepository } from './avisos.repository.js';
import { AvisosService } from './avisos.service.js';
import { AvisosManagementController } from './avisos.management.controller.js';
import type { AvisosManagementRepository } from './avisos.management.repository.js';
import { AvisosManagementService } from './avisos.management.service.js';
import { SetoresController } from './avisos.setores.controller.js';
import type { SetoresRepository } from './avisos.setores.repository.js';
import { SetoresService } from './avisos.setores.service.js';

export function createAvisosRouter(
  authRepository: AuthRepository,
  tokens: JwtTokenService,
  avisosRepository: AvisosRepository,
  managementRepository: AvisosManagementRepository,
): Router {
  const controller = new AvisosController(new AvisosService(avisosRepository));
  const management = new AvisosManagementController(new AvisosManagementService(managementRepository));
  const router = Router();

  router.use(authenticate(authRepository, tokens), requirePasswordChanged);
  router.get('/', controller.list);
  router.get('/meu-setor', authorize('SETOR'), controller.listOwn);
  router.get('/:id', controller.detail);
  router.post('/', authorize('SETOR'), management.publish);
  router.patch('/:id', authorize('SETOR'), management.edit);
  router.delete('/:id', authorize('SETOR'), management.archive);

  return router;
}

export function createCategoriasRouter(
  authRepository: AuthRepository,
  tokens: JwtTokenService,
  managementRepository: AvisosManagementRepository,
): Router {
  const controller = new AvisosManagementController(new AvisosManagementService(managementRepository));
  const router = Router();
  router.use(authenticate(authRepository, tokens), requirePasswordChanged);
  router.get('/', controller.categories);
  return router;
}

export function createSetoresRouter(
  authRepository: AuthRepository,
  tokens: JwtTokenService,
  setoresRepository: SetoresRepository,
): Router {
  const controller = new SetoresController(new SetoresService(setoresRepository));
  const router = Router();
  router.use(authenticate(authRepository, tokens), requirePasswordChanged);
  router.get('/', controller.list);
  return router;
}
