import type { RequestHandler } from 'express';
import type { AuthRepository } from '../modules/auth/auth.repository.js';
import type { JwtTokenService } from '../shared/auth/jwt-token.js';
import { AppError } from '../shared/errors/app-error.js';

export function authenticate(repository: AuthRepository, tokens: JwtTokenService): RequestHandler {
  return async (request, _response, next) => {
    try {
      const authorization = request.get('Authorization');
      const parts = authorization?.split(' ');
      if (!parts || parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
        throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Autenticação necessária');
      }

      const claims = await tokens.verify(parts[1]);
      const user = await repository.findById(claims.sub);
      if (!user || user.perfil !== claims.perfil || user.ativo === false ||
        (user.versaoSessao ?? 0) !== claims.versaoSessao ||
        (user.perfil === 'SETOR' && user.setorAtivo === false)) {
        throw new AppError(401, 'INVALID_TOKEN', 'Token inválido ou expirado');
      }

      if (user.perfil === 'SETOR' && !user.setorId) {
        throw new AppError(403, 'FORBIDDEN', 'Vínculo institucional não disponível');
      }

      request.authUser = {
        id: user.id,
        nome: user.nome,
        email: user.email,
        perfil: user.perfil,
        setorId: user.setorId,
        ...(user.deveAlterarSenha === undefined ? {} : { deveAlterarSenha: user.deveAlterarSenha }),
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
