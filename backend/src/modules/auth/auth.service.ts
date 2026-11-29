import { compare } from 'bcryptjs';
import { AppError } from '../../shared/errors/app-error.js';
import { JwtTokenService, tokenExpiresInSeconds } from '../../shared/auth/jwt-token.js';
import type { PublicUser } from '../../shared/auth/user-identity.js';
import type { AuthRepository } from './auth.repository.js';
import type { LoginInput } from './auth.schema.js';

export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly tokens: JwtTokenService,
  ) {}

  async login({ email, senha }: LoginInput): Promise<{
    accessToken: string;
    tokenType: 'Bearer';
    expiresIn: number;
    usuario: PublicUser;
  }> {
    const user = await this.repository.findByEmail(email);
    const passwordMatches = user ? await compare(senha, user.senhaHash) : false;

    if (!user || !passwordMatches || (user.perfil === 'SETOR' && !user.setorId)) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');
    }

    const { senhaHash: _senhaHash, ...usuario } = user;
    return {
      accessToken: await this.tokens.sign(usuario),
      tokenType: 'Bearer',
      expiresIn: tokenExpiresInSeconds,
      usuario,
    };
  }
}
