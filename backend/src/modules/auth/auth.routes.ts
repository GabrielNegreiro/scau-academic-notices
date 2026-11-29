import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { JwtTokenService } from '../../shared/auth/jwt-token.js';
import { AuthController } from './auth.controller.js';
import type { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';

export function createAuthRouter(repository: AuthRepository): Router {
  const tokens = new JwtTokenService();
  const service = new AuthService(repository, tokens);
  const controller = new AuthController(service);
  const router = Router();

  router.post('/login', controller.login);
  router.get('/me', authenticate(repository, tokens), controller.me);

  return router;
}
