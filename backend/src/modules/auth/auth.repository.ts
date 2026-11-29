import { prisma } from '../../shared/database/prisma.js';
import type { PublicUser } from '../../shared/auth/user-identity.js';

export interface UserWithPassword extends PublicUser {
  senhaHash: string;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<UserWithPassword | null>;
  findById(id: string): Promise<PublicUser | null>;
}

const publicFields = {
  id: true,
  nome: true,
  email: true,
  perfil: true,
  setorId: true,
} as const;

export class PrismaAuthRepository implements AuthRepository {
  findByEmail(email: string): Promise<UserWithPassword | null> {
    return prisma.usuario.findUnique({
      where: { email },
      select: { ...publicFields, senhaHash: true },
    });
  }

  findById(id: string): Promise<PublicUser | null> {
    return prisma.usuario.findUnique({
      where: { id },
      select: publicFields,
    });
  }
}
