import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';

const select = { id: true, nome: true, email: true, perfil: true, ativo: true,
  deveAlterarSenha: true, criadoEm: true, setorId: true,
  setor: { select: { id: true, nome: true, sigla: true, ativo: true } } } as const;

export interface UserQuery {
  page: number;
  pageSize: number;
  q?: string;
  perfil?: 'ALUNO' | 'SETOR' | 'ADMIN';
  ativo?: 'true' | 'false';
}
export interface ResponsibleData { nome: string; email: string; senhaHash: string; setorId: string }

export class PrismaAdminUsersRepository {
  async emailExists(email: string): Promise<boolean> {
    return !!await prisma.usuario.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true } });
  }

  async list(query: UserQuery) {
    const q = query.q?.replace(/[\\%_]/g, '\\$&');
    const where: Prisma.UsuarioWhereInput = {
      ...(query.perfil ? { perfil: query.perfil } : {}),
      ...(query.ativo ? { ativo: query.ativo === 'true' } : {}),
      ...(q ? { OR: [
        { nome: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ] } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.usuario.findMany({ where, select, orderBy: [{ nome: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
      prisma.usuario.count({ where }),
    ]);
    return { data, total };
  }

  async get(id: string) { return prisma.usuario.findUnique({ where: { id }, select }); }

  async createResponsible(data: ResponsibleData) {
    try {
      return await prisma.$transaction(async (tx) => {
        const sectors = await tx.$queryRaw<{ ativo: boolean }[]>`
          SELECT ativo FROM setores WHERE id = ${data.setorId}::uuid FOR UPDATE`;
        if (!sectors.length) throw new AppError(404, 'SECTOR_NOT_FOUND', 'Setor não encontrado');
        if (!sectors[0]?.ativo) throw new AppError(409, 'SECTOR_INACTIVE', 'O setor está inativo');
        return tx.usuario.create({
          data: { ...data, perfil: 'SETOR', ativo: true, deveAlterarSenha: true }, select,
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(409, 'EMAIL_ALREADY_USED', 'Este e-mail já está cadastrado');
      }
      throw error;
    }
  }

  async setStatus(id: string, ativo: boolean) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.usuario.findUnique({ where: { id }, select: { perfil: true, setorId: true } });
      if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Usuário não encontrado');
      if (user.perfil === 'ADMIN') throw new AppError(403, 'ADMIN_IMMUTABLE', 'Contas administrativas não podem ser alteradas aqui');
      if (ativo && user.perfil === 'SETOR') {
        const sector = await tx.setor.findUnique({ where: { id: user.setorId! }, select: { ativo: true } });
        if (!sector?.ativo) throw new AppError(409, 'SECTOR_INACTIVE', 'Ative o setor antes de reativar esta conta');
      }
      const updated = await tx.usuario.updateMany({
        where: { id, perfil: { in: ['ALUNO', 'SETOR'] },
          ...(ativo && user.perfil === 'SETOR' ? { setor: { is: { ativo: true } } } : {}) },
        data: { ativo, versaoSessao: { increment: 1 } },
      });
      if (!updated.count) throw new AppError(409, 'STATE_CHANGED', 'O estado da conta mudou. Atualize a página.');
      return tx.usuario.findUniqueOrThrow({ where: { id }, select });
    });
  }

  async resetPassword(id: string, senhaHash: string): Promise<boolean> {
    const result = await prisma.usuario.updateMany({ where: { id, perfil: 'SETOR' },
      data: { senhaHash, deveAlterarSenha: true, versaoSessao: { increment: 1 } } });
    return result.count === 1;
  }
}
