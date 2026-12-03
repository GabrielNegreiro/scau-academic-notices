import { compare, hash } from 'bcryptjs';
import { AppError } from '../../shared/errors/app-error.js';
import type { z } from 'zod';
import type { changePasswordSchema, registerSchema } from './account.schema.js';
import type { PrismaAccountRepository } from './account.repository.js';

export class AccountService {
  constructor(private readonly repository: PrismaAccountRepository) {}

  async register(data: z.infer<typeof registerSchema>) {
    if (await this.repository.emailExists(data.email)) {
      throw new AppError(409, 'EMAIL_ALREADY_USED', 'Este e-mail já está cadastrado');
    }
    return this.repository.createStudent({ nome: data.nome, email: data.email, senhaHash: await hash(data.senha, 12) });
  }

  async changePassword(id: string, data: z.infer<typeof changePasswordSchema>) {
    const state = await this.repository.passwordState(id);
    if (!state || !state.ativo || !await compare(data.senhaAtual, state.senhaHash)) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Senha atual inválida');
    }
    if (await compare(data.novaSenha, state.senhaHash)) {
      throw new AppError(400, 'PASSWORD_REUSE', 'Escolha uma senha diferente da atual');
    }
    const changed = await this.repository.changePassword(id, state.senhaHash, state.versaoSessao,
      await hash(data.novaSenha, 12));
    if (!changed) throw new AppError(409, 'PASSWORD_CHANGED', 'A senha foi alterada em outra sessão. Entre novamente.');
  }
}
