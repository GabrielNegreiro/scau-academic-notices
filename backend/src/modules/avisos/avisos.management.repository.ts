import { Prisma, StatusAviso } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { avisoDetailSelect } from './avisos.repository.js';
import type { AvisoDetailRecord } from './avisos.types.js';

export interface CategoryOption {
  id: string;
  nome: string;
  descricao: string | null;
}

export interface CreatePublishedData {
  titulo: string;
  conteudo: string;
  categoriaId: string;
  setorId: string;
  autorId: string;
  publishedAt: Date;
}

export interface UpdatePublishedData {
  titulo?: string;
  conteudo?: string;
  categoriaId?: string;
}

export interface AvisosManagementRepository {
  categoryExists(id: string): Promise<boolean>;
  listCategories(): Promise<CategoryOption[]>;
  existsOwnedPublished(id: string, setorId: string): Promise<boolean>;
  createPublished(data: CreatePublishedData): Promise<AvisoDetailRecord>;
  updatePublishedOwned(id: string, setorId: string, data: UpdatePublishedData, actorId?: string): Promise<AvisoDetailRecord | null>;
  archivePublishedOwned(id: string, setorId: string, actorId?: string): Promise<boolean>;
}

async function canWrite(transaction: Prisma.TransactionClient, setorId: string, actorId: string): Promise<boolean> {
  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT u.id FROM usuarios u JOIN setores s ON s.id = u.setor_id
    WHERE u.id = ${actorId}::uuid AND s.id = ${setorId}::uuid
      AND u.perfil = 'SETOR' AND u.ativo = true AND s.ativo = true
      AND u.deve_alterar_senha = false
    FOR UPDATE OF u, s`;
  return rows.length === 1;
}

export class PrismaAvisosManagementRepository implements AvisosManagementRepository {
  async categoryExists(id: string): Promise<boolean> {
    const category = await prisma.categoria.findUnique({ where: { id }, select: { id: true } });
    return category !== null;
  }

  listCategories(): Promise<CategoryOption[]> {
    return prisma.categoria.findMany({
      select: { id: true, nome: true, descricao: true },
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
  }

  async existsOwnedPublished(id: string, setorId: string): Promise<boolean> {
    const notice = await prisma.aviso.findFirst({
      where: { id, setorId, status: StatusAviso.PUBLICADO },
      select: { id: true },
    });
    return notice !== null;
  }

  createPublished({ titulo, conteudo, categoriaId, setorId, autorId, publishedAt }: CreatePublishedData): Promise<AvisoDetailRecord> {
    return prisma.$transaction(async (tx) => {
      if (!await canWrite(tx, setorId, autorId)) {
        throw new AppError(403, 'FORBIDDEN', 'Conta ou setor indisponível para publicação');
      }
      return tx.aviso.create({
      data: {
        titulo,
        conteudo,
        categoriaId,
        setorId,
        autorId,
        status: StatusAviso.PUBLICADO,
        dataPublicacao: publishedAt,
      },
      select: avisoDetailSelect,
    });
    });
  }

  updatePublishedOwned(id: string, setorId: string, data: UpdatePublishedData, actorId?: string): Promise<AvisoDetailRecord | null> {
    return prisma.$transaction(async (transaction) => {
      if (!actorId || !await canWrite(transaction, setorId, actorId)) return null;
      const result = await transaction.aviso.updateMany({
        where: { id, setorId, status: StatusAviso.PUBLICADO },
        data: {
          ...(data.titulo !== undefined ? { titulo: data.titulo } : {}),
          ...(data.conteudo !== undefined ? { conteudo: data.conteudo } : {}),
          ...(data.categoriaId !== undefined ? { categoriaId: data.categoriaId } : {}),
        },
      });
      if (result.count === 0) return null;

      return transaction.aviso.findUnique({ where: { id }, select: avisoDetailSelect });
    });
  }

  async archivePublishedOwned(id: string, setorId: string, actorId?: string): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
    if (!actorId || !await canWrite(tx, setorId, actorId)) return false;
    const result = await tx.aviso.updateMany({
      where: { id, setorId, status: StatusAviso.PUBLICADO },
      data: { status: StatusAviso.ARQUIVADO },
    });
    return result.count === 1;
    });
  }
}
