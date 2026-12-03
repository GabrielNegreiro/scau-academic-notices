import { Prisma, StatusAviso } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import type { AvisoDetailRecord, AvisoListRecord } from './avisos.types.js';
import { escapeLike, type SearchFilters } from './avisos.search.js';

export interface AvisosRepository {
  list(options: {
    status: StatusAviso;
    skip: number;
    take: number;
    setorId?: string;
    filters?: SearchFilters;
  }): Promise<{ data: AvisoListRecord[]; total: number }>;
  findById(id: string, status: StatusAviso): Promise<AvisoDetailRecord | null>;
}

const listSelect = {
  id: true,
  titulo: true,
  conteudo: true,
  status: true,
  dataPublicacao: true,
  setor: { select: { id: true, nome: true, sigla: true } },
  categoria: { select: { id: true, nome: true } },
} as const;

export const avisoDetailSelect = {
  ...listSelect,
  criadoEm: true,
  atualizadoEm: true,
  autor: { select: { id: true, nome: true } },
} as const;

export class PrismaAvisosRepository implements AvisosRepository {
  async list({ status, skip, take, setorId, filters }: {
    status: StatusAviso;
    skip: number;
    take: number;
    setorId?: string;
    filters?: SearchFilters;
  }): Promise<{ data: AvisoListRecord[]; total: number }> {
    const term = filters?.q ? escapeLike(filters.q) : undefined;
    const where = {
      status,
      ...(setorId ? { setorId } : filters?.setorId ? { setorId: filters.setorId } : {}),
      ...(filters?.categoriaId ? { categoriaId: filters.categoriaId } : {}),
      ...(term ? { OR: [
        { titulo: { contains: term, mode: 'insensitive' as const } },
        { conteudo: { contains: term, mode: 'insensitive' as const } },
      ] } : {}),
      ...(filters?.publishedFrom || filters?.publishedBefore ? { dataPublicacao: {
        ...(filters.publishedFrom ? { gte: filters.publishedFrom } : {}),
        ...(filters.publishedBefore ? { lt: filters.publishedBefore } : {}),
      } } : {}),
    };
    const [total, data] = await prisma.$transaction([
      prisma.aviso.count({ where }),
      prisma.aviso.findMany({
        where,
        skip,
        take,
        orderBy: [
          { dataPublicacao: { sort: 'desc', nulls: 'last' } },
          { id: 'asc' },
        ],
        select: listSelect,
      }),
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

    return { data, total };
  }

  findById(id: string, status: StatusAviso): Promise<AvisoDetailRecord | null> {
    return prisma.aviso.findFirst({
      where: { id, status },
      select: avisoDetailSelect,
    });
  }
}
