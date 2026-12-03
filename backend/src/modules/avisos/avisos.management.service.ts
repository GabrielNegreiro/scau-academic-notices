import type { PublicUser } from '../../shared/auth/user-identity.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { CreateAvisoInput, UpdateAvisoInput } from './avisos.schema.js';
import type { AvisosManagementRepository } from './avisos.management.repository.js';
import { AvisosService } from './avisos.service.js';

function requireSector(user: PublicUser): string {
  if (user.perfil !== 'SETOR' || !user.setorId) {
    throw new AppError(403, 'FORBIDDEN', 'Vínculo institucional não disponível');
  }
  return user.setorId;
}

function noticeNotFound(): AppError {
  return new AppError(404, 'AVISO_NOT_FOUND', 'Aviso não encontrado');
}

export class AvisosManagementService {
  constructor(private readonly repository: AvisosManagementRepository) {}

  listCategories() {
    return this.repository.listCategories();
  }

  async publish(user: PublicUser, input: CreateAvisoInput) {
    const setorId = requireSector(user);
    if (!(await this.repository.categoryExists(input.categoriaId))) {
      throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Categoria não encontrada', { field: 'categoriaId' });
    }

    const created = await this.repository.createPublished({
      titulo: input.titulo,
      conteudo: input.conteudo,
      categoriaId: input.categoriaId,
      setorId,
      autorId: user.id,
      publishedAt: new Date(),
    });
    return AvisosService.toDetail(created);
  }

  async edit(user: PublicUser, id: string, input: UpdateAvisoInput) {
    const setorId = requireSector(user);
    if (!(await this.repository.existsOwnedPublished(id, setorId))) throw noticeNotFound();

    if (input.categoriaId && !(await this.repository.categoryExists(input.categoriaId))) {
      throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Categoria não encontrada', { field: 'categoriaId' });
    }

    const updated = await this.repository.updatePublishedOwned(id, setorId, {
      ...(input.titulo !== undefined ? { titulo: input.titulo } : {}),
      ...(input.conteudo !== undefined ? { conteudo: input.conteudo } : {}),
      ...(input.categoriaId !== undefined ? { categoriaId: input.categoriaId } : {}),
    }, user.id);
    if (!updated) throw noticeNotFound();
    return AvisosService.toDetail(updated);
  }

  async archive(user: PublicUser, id: string): Promise<void> {
    const setorId = requireSector(user);
    if (!(await this.repository.archivePublishedOwned(id, setorId, user.id))) throw noticeNotFound();
  }
}
