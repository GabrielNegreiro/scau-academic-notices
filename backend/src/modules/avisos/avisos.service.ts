import { StatusAviso } from '../../generated/prisma/client.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { AvisosRepository } from './avisos.repository.js';
import type { AvisoDetailRecord } from './avisos.types.js';
import { searchFilters, type SearchFilters } from './avisos.search.js';
import type { SearchQuery } from './avisos.schema.js';

const RESUMO_LENGTH = 160;
const MAX_SKIP = 2_147_483_647;

function resumo(conteudo: string): string {
  const characters = Array.from(conteudo.replace(/\s+/g, ' ').trim());
  const preview = characters.slice(0, RESUMO_LENGTH).join('');
  return characters.length > RESUMO_LENGTH ? `${preview}…` : preview;
}

function isoDate(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

export class AvisosService {
  constructor(private readonly repository: AvisosRepository) {}

  async list(page: number, pageSize: number, setorId?: string, filters?: SearchFilters) {
    const skip = (page - 1) * pageSize;
    if (!Number.isSafeInteger(skip) || skip > MAX_SKIP) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Página fora do intervalo permitido');
    }

    const { data, total } = await this.repository.list({
      status: StatusAviso.PUBLICADO,
      skip,
      take: pageSize,
      ...(setorId ? { setorId } : {}),
      ...(filters && Object.keys(filters).length ? { filters } : {}),
    });

    return {
      data: data.map((aviso) => ({
        id: aviso.id,
        titulo: aviso.titulo,
        resumo: resumo(aviso.conteudo),
        status: aviso.status,
        dataPublicacao: isoDate(aviso.dataPublicacao),
        setor: {
          id: aviso.setor.id,
          nome: aviso.setor.nome,
          sigla: aviso.setor.sigla,
        },
        categoria: {
          id: aviso.categoria.id,
          nome: aviso.categoria.nome,
        },
      })),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  listSearch(query: SearchQuery) {
    return this.list(query.page ?? 1, query.pageSize ?? 20, undefined, searchFilters(query));
  }

  async findPublishedById(id: string) {
    const aviso = await this.repository.findById(id, StatusAviso.PUBLICADO);
    if (!aviso) {
      throw new AppError(404, 'AVISO_NOT_FOUND', 'Aviso não encontrado');
    }

    return AvisosService.toDetail(aviso);
  }

  static toDetail(aviso: AvisoDetailRecord) {
    return {
      id: aviso.id,
      titulo: aviso.titulo,
      conteudo: aviso.conteudo,
      status: aviso.status,
      dataPublicacao: isoDate(aviso.dataPublicacao),
      criadoEm: aviso.criadoEm.toISOString(),
      atualizadoEm: aviso.atualizadoEm.toISOString(),
      setor: {
        id: aviso.setor.id,
        nome: aviso.setor.nome,
        sigla: aviso.setor.sigla,
      },
      categoria: {
        id: aviso.categoria.id,
        nome: aviso.categoria.nome,
      },
      autor: {
        id: aviso.autor.id,
        nome: aviso.autor.nome,
      },
    };
  }
}
