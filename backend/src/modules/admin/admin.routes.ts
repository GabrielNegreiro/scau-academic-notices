import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { requirePasswordChanged } from '../../middlewares/require-password-changed.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import type { JwtTokenService } from '../../shared/auth/jwt-token.js';
import { AdminSectorsController } from './sectors.controller.js';
import { AdminSectorsService } from './sectors.service.js';
import { PrismaAdminSectorsRepository } from './sectors.repository.js';
import { AdminUsersController } from './users.controller.js';
import { AdminUsersService } from './users.service.js';
import { PrismaAdminUsersRepository } from './users.repository.js';
import { PrismaDashboardRepository } from './dashboard.repository.js';

export function createAdminRouter(authRepository: AuthRepository, tokens: JwtTokenService,
  sectorsRepository = new PrismaAdminSectorsRepository(), usersRepository = new PrismaAdminUsersRepository(),
  dashboardRepository = new PrismaDashboardRepository()): Router {
  const router = Router();
  const sectors = new AdminSectorsController(new AdminSectorsService(sectorsRepository));
  const users = new AdminUsersController(new AdminUsersService(usersRepository));
  router.use(authenticate(authRepository, tokens), requirePasswordChanged, authorize('ADMIN'));
  router.get('/dashboard', async (_request, response) => response.json(await dashboardRepository.counts()));
  router.get('/setores', sectors.list);
  router.get('/setores/options', sectors.options);
  router.post('/setores', sectors.create);
  router.get('/setores/:id', sectors.get);
  router.patch('/setores/:id', sectors.update);
  router.patch('/setores/:id/status', sectors.status);
  router.post('/responsaveis', users.createResponsible);
  router.post('/responsaveis/:id/reset-password', users.resetPassword);
  router.get('/usuarios', users.list);
  router.get('/usuarios/:id', users.get);
  router.patch('/usuarios/:id/status', users.status);
  return router;
}
