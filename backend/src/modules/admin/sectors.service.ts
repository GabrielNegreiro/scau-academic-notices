import { AppError } from '../../shared/errors/app-error.js';
import { pagination } from './admin.validation.js';
import type { PrismaAdminSectorsRepository, SectorInput, SectorQuery } from './sectors.repository.js';

export class AdminSectorsService {
  constructor(private readonly repository: PrismaAdminSectorsRepository) {}

  options() { return this.repository.options(); }

  async list(query: SectorQuery) {
    const result = await this.repository.list(query);
    return { data: result.data.map(this.present), pagination: pagination(query.page, query.pageSize, result.total) };
  }

  async get(id: string) {
    const sector = await this.repository.get(id);
    if (!sector) throw new AppError(404, 'SECTOR_NOT_FOUND', 'Setor não encontrado');
    return this.present(sector);
  }

  async create(data: SectorInput) { return this.present(await this.repository.create(data)); }
  async update(id: string, data: Partial<SectorInput>) { return this.present(await this.repository.update(id, data)); }
  async status(id: string, ativo: boolean) { return this.present(await this.repository.status(id, ativo)); }

  private present(sector: { _count: { usuarios: number; avisos: number }; id: string; nome: string; sigla: string; ativo: boolean; criadoEm: Date }) {
    const { _count, ...rest } = sector;
    return { ...rest, totalResponsaveis: _count.usuarios, totalAvisos: _count.avisos };
  }
}
