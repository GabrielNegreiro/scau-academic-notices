import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import { loginSchema } from './auth.schema.js';
import type { AuthService } from './auth.service.js';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  login: RequestHandler = async (request, response) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Dados de login inválidos',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })));
    }

    response.status(200).json(await this.service.login(parsed.data));
  };

  me: RequestHandler = (request, response) => {
    response.status(200).json(request.authUser);
  };
}
