import { Prisma, StatusAviso } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import type { AvisoDetailRecord, AvisoListRecord } from './avisos.types.js';

export interface AvisosRepository {
  list(options: {
    status: StatusAviso;
    skip: number;
    take: number;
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

export class PrismaAvisosRepository implements AvisosRepository {
  async list({ status, skip, take }: {
    status: StatusAviso;
    skip: number;
    take: number;
  }): Promise<{ data: AvisoListRecord[]; total: number }> {
    const where = { status };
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
      select: {
        ...listSelect,
        criadoEm: true,
        atualizadoEm: true,
        autor: { select: { id: true, nome: true } },
      },
    });
  }
}
