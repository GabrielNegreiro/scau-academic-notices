import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from '../../shared/errors/app-error.js';
import { changePasswordSchema, registerSchema } from './account.schema.js';
import type { AccountService } from './account.service.js';

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'Dados inválidos',
    result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })));
  return result.data;
}

export class AccountController {
  constructor(private readonly service: AccountService) {}

  register: RequestHandler = async (request, response) => {
    const account = await this.service.register(parse(registerSchema, request.body));
    response.status(201).json(account);
  };

  changePassword: RequestHandler = async (request, response) => {
    await this.service.changePassword(request.authUser!.id, parse(changePasswordSchema, request.body));
    response.status(204).send();
  };
}
