import { prisma } from '../../shared/database/prisma.js';
import type { PublicUser } from '../../shared/auth/user-identity.js';

export interface AuthRecord extends PublicUser {
  ativo?: boolean;
  setorAtivo?: boolean;
  versaoSessao?: number;
}

export interface UserWithPassword extends AuthRecord {
  senhaHash: string;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<UserWithPassword | null>;
  findById(id: string): Promise<AuthRecord | null>;
}

const publicFields = {
  id: true,
  nome: true,
  email: true,
  perfil: true,
  setorId: true,
  ativo: true,
  deveAlterarSenha: true,
  versaoSessao: true,
  setor: { select: { ativo: true } },
} as const;

function flatten<T extends { setor: { ativo: boolean } | null }>(user: T | null) {
  if (!user) return null;
  const { setor, ...rest } = user;
  return { ...rest, setorAtivo: setor?.ativo ?? false };
}

export class PrismaAuthRepository implements AuthRepository {
  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const user = await prisma.usuario.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { ...publicFields, senhaHash: true },
    });
    return flatten(user);
  }

  async findById(id: string): Promise<AuthRecord | null> {
    const user = await prisma.usuario.findUnique({
      where: { id },
      select: publicFields,
    });
    return flatten(user);
  }
}
