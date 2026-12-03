import { hash } from 'bcryptjs';
import { AppError } from '../../shared/errors/app-error.js';
import { pagination } from './admin.validation.js';
import type { PrismaAdminUsersRepository, UserQuery } from './users.repository.js';

export class AdminUsersService {
  constructor(private readonly repository: PrismaAdminUsersRepository) {}

  async list(query: UserQuery) {
    const result = await this.repository.list(query);
    return { data: result.data, pagination: pagination(query.page, query.pageSize, result.total) };
  }

  async get(id: string) {
    const user = await this.repository.get(id);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Usuário não encontrado');
    return user;
  }

  async createResponsible(data: { nome: string; email: string; setorId: string; senhaTemporaria: string }) {
    if (await this.repository.emailExists(data.email)) {
      throw new AppError(409, 'EMAIL_ALREADY_USED', 'Este e-mail já está cadastrado');
    }
    return this.repository.createResponsible({ nome: data.nome, email: data.email, setorId: data.setorId,
      senhaHash: await hash(data.senhaTemporaria, 12) });
  }

  async status(id: string, active: boolean, administratorId: string) {
    if (id === administratorId) throw new AppError(403, 'SELF_CHANGE_FORBIDDEN', 'Não é possível alterar a própria conta');
    return this.repository.setStatus(id, active);
  }

  async resetPassword(id: string, temporaryPassword: string) {
    if (!await this.repository.resetPassword(id, await hash(temporaryPassword, 12))) {
      throw new AppError(404, 'RESPONSIBLE_NOT_FOUND', 'Responsável não encontrado');
    }
  }
}
