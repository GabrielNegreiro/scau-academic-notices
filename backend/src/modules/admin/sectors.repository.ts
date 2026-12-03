import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';

const select = { id: true, nome: true, sigla: true, ativo: true, criadoEm: true,
  _count: { select: { usuarios: true, avisos: true } } } as const;

export interface SectorInput { nome: string; sigla: string }
export interface SectorQuery { page: number; pageSize: number; ativo?: 'true' | 'false' }

export class PrismaAdminSectorsRepository {
  options() {
    return prisma.setor.findMany({ where: { ativo: true }, select: { id: true, nome: true, sigla: true },
      orderBy: [{ nome: 'asc' }, { id: 'asc' }] });
  }

  async list(query: SectorQuery) {
    const where = query.ativo === undefined ? {} : { ativo: query.ativo === 'true' };
    const [data, total] = await prisma.$transaction([
      prisma.setor.findMany({ where, select, orderBy: [{ nome: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
      prisma.setor.count({ where }),
    ]);
    return { data, total };
  }

  get(id: string) { return prisma.setor.findUnique({ where: { id }, select }); }

  async create(data: SectorInput) {
    try { return await prisma.setor.create({ data: { ...data, ativo: true }, select }); }
    catch (error) { throw this.conflict(error); }
  }

  async update(id: string, data: Partial<SectorInput>) {
    try { return await prisma.setor.update({ where: { id }, data, select }); }
    catch (error) { throw this.conflict(error); }
  }

  async status(id: string, ativo: boolean) {
    try { return await prisma.$transaction(async (tx) => {
      const current = await tx.setor.findUnique({ where: { id }, select: { ativo: true } });
      if (!current) throw new AppError(404, 'SECTOR_NOT_FOUND', 'Setor não encontrado');
      const sector = await tx.setor.update({ where: { id }, data: { ativo }, select });
      if (current.ativo !== ativo) {
        await tx.usuario.updateMany({ where: { setorId: id }, data: { versaoSessao: { increment: 1 } } });
      }
      return sector;
    }); }
    catch (error) { throw this.conflict(error); }
  }

  private conflict(error: unknown): unknown {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return new AppError(409, 'SECTOR_EXISTS', 'Esta sigla já está cadastrada');
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return new AppError(404, 'SECTOR_NOT_FOUND', 'Setor não encontrado');
    }
    return error;
  }
}
