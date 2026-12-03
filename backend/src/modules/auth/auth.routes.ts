import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { JwtTokenService } from '../../shared/auth/jwt-token.js';
import { AuthController } from './auth.controller.js';
import type { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { PrismaAccountRepository } from './account.repository.js';
import { AccountService } from './account.service.js';
import { AccountController } from './account.controller.js';

export function createAuthRouter(repository: AuthRepository, tokens = new JwtTokenService()): Router {
  const service = new AuthService(repository, tokens);
  const controller = new AuthController(service);
  const accounts = new AccountController(new AccountService(new PrismaAccountRepository()));
  const router = Router();

  router.post('/login', controller.login);
  router.post('/register', accounts.register);
  router.get('/me', authenticate(repository, tokens), controller.me);
  router.post('/change-password', authenticate(repository, tokens), accounts.changePassword);

  return router;
}
