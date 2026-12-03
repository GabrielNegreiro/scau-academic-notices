import type { RequestHandler } from 'express';
import { AppError } from '../shared/errors/app-error.js';

export const requirePasswordChanged: RequestHandler = (request, _response, next) => {
  if (request.authUser?.deveAlterarSenha) {
    next(new AppError(403, 'PASSWORD_CHANGE_REQUIRED', 'Altere sua senha antes de continuar'));
    return;
  }
  next();
};
