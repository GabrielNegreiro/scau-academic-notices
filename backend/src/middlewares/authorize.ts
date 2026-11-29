import type { RequestHandler } from 'express';
import type { PerfilUsuario } from '../generated/prisma/client.js';
import { AppError } from '../shared/errors/app-error.js';

export function authorize(...allowedProfiles: PerfilUsuario[]): RequestHandler {
  return (request, _response, next) => {
    const user = request.authUser;
    if (!user) {
      next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Autenticação necessária'));
      return;
    }

    if (!allowedProfiles.includes(user.perfil)) {
      next(new AppError(403, 'FORBIDDEN', 'Acesso não permitido para este perfil'));
      return;
    }

    if (user.perfil === 'SETOR' && !user.setorId) {
      next(new AppError(403, 'FORBIDDEN', 'Vínculo institucional não disponível'));
      return;
    }

    next();
  };
}
