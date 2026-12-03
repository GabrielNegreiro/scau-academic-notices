import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { PerfilUsuario } from '../../generated/prisma/client.js';
import { AppError } from '../errors/app-error.js';
import type { PublicUser } from './user-identity.js';

const secret = Uint8Array.from(Buffer.from(env.JWT_SECRET, 'hex'));
const tokenClaimsSchema = z.object({
  sub: z.uuid(),
  perfil: z.enum(PerfilUsuario),
  versaoSessao: z.number().int().nonnegative().default(0),
  iat: z.number().int(),
  exp: z.number().int(),
});

export const tokenExpiresInSeconds = (() => {
  const match = /^(\d+)(s|m|h|d)$/.exec(env.JWT_EXPIRES_IN)!;
  return Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as 's' | 'm' | 'h' | 'd'];
})();

export class JwtTokenService {
  async sign(user: PublicUser & { versaoSessao?: number }): Promise<string> {
    return new SignJWT({ perfil: user.perfil, versaoSessao: user.versaoSessao ?? 0 })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(env.JWT_EXPIRES_IN)
      .sign(secret);
  }

  async verify(token: string): Promise<{ sub: string; perfil: PerfilUsuario; versaoSessao: number }> {
    try {
      const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
      const claims = tokenClaimsSchema.parse(payload);
      if (claims.exp <= claims.iat) throw new Error('Intervalo temporal inválido');
      return { sub: claims.sub, perfil: claims.perfil, versaoSessao: claims.versaoSessao };
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Token inválido ou expirado');
    }
  }
}
