import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';

export interface PublicAccount {
  id: string;
  nome: string;
  email: string;
  perfil: 'ALUNO' | 'SETOR' | 'ADMIN';
  setorId: string | null;
  ativo: boolean;
  deveAlterarSenha: boolean;
}

const accountSelect = { id: true, nome: true, email: true, perfil: true,
  setorId: true, ativo: true, deveAlterarSenha: true } as const;

export class PrismaAccountRepository {
  async emailExists(email: string): Promise<boolean> {
    return !!await prisma.usuario.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true } });
  }

  async createStudent(data: { nome: string; email: string; senhaHash: string }): Promise<PublicAccount> {
    try {
      return await prisma.usuario.create({
        data: { ...data, perfil: 'ALUNO', ativo: true, deveAlterarSenha: false },
        select: accountSelect,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(409, 'EMAIL_ALREADY_USED', 'Este e-mail já está cadastrado');
      }
      throw error;
    }
  }

  async passwordState(id: string) {
    return prisma.usuario.findUnique({ where: { id }, select: { senhaHash: true, versaoSessao: true, ativo: true } });
  }

  async changePassword(id: string, priorHash: string, version: number, newHash: string): Promise<boolean> {
    const result = await prisma.usuario.updateMany({
      where: { id, senhaHash: priorHash, versaoSessao: version, ativo: true },
      data: { senhaHash: newHash, deveAlterarSenha: false, versaoSessao: { increment: 1 } },
    });
    return result.count === 1;
  }
}
