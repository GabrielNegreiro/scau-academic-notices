import { hash } from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import { registerSchema, changePasswordSchema, temporaryPasswordSchema } from '../src/modules/auth/account.schema.js';
import { AccountService } from '../src/modules/auth/account.service.js';
import type { PrismaAccountRepository } from '../src/modules/auth/account.repository.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import type { AuthRepository, UserWithPassword } from '../src/modules/auth/auth.repository.js';
import { JwtTokenService } from '../src/shared/auth/jwt-token.js';
import { AdminUsersService } from '../src/modules/admin/users.service.js';
import type { PrismaAdminUsersRepository } from '../src/modules/admin/users.repository.js';
import { AdminSectorsService } from '../src/modules/admin/sectors.service.js';
import type { PrismaAdminSectorsRepository } from '../src/modules/admin/sectors.repository.js';

const studentId = '55555555-5555-4555-8555-555555555555';
const sectorId = '11111111-1111-4111-8111-111111111111';

describe('cadastro público e senhas', () => {
  it('normaliza e-mail e nome, mas preserva a senha exatamente', () => {
    const result = registerSchema.parse({ nome: '  Nome do Aluno  ', email: '  ALUNO@EXAMPLE.COM  ', senha: ' abcdef12 ' });
    expect(result).toEqual({ nome: 'Nome do Aluno', email: 'aluno@example.com', senha: ' abcdef12 ' });
  });
  it.each(['perfil', 'setorId', 'ativo', 'deveAlterarSenha', 'id', 'senhaHash'])('rejeita atribuição de %s', (field) => {
    expect(registerSchema.safeParse({ nome: 'Nome Aluno', email: 'aluno@example.com', senha: 'abcdefgh', [field]: 'ADMIN' }).success).toBe(false);
  });
  it('rejeita senha acima de 72 bytes UTF-8', () => {
    expect(registerSchema.safeParse({ nome: 'Nome Aluno', email: 'aluno@example.com', senha: 'á'.repeat(37) }).success).toBe(false);
  });
  it('exige senha temporária forte e corpo estrito na troca', () => {
    expect(temporaryPasswordSchema.safeParse('fraca12345678').success).toBe(false);
    expect(temporaryPasswordSchema.safeParse('Forte123456!').success).toBe(true);
    expect(changePasswordSchema.safeParse({ senhaAtual: 'a', novaSenha: 'abcdefgh', perfil: 'ADMIN' }).success).toBe(false);
  });
  it('impede e-mail duplicado antes da criação', async () => {
    const repository = { emailExists: vi.fn().mockResolvedValue(true), createStudent: vi.fn() };
    const service = new AccountService(repository as unknown as PrismaAccountRepository);
    await expect(service.register({ nome: 'Nome Aluno', email: 'aluno@example.com', senha: 'abcdefgh' }))
      .rejects.toMatchObject({ statusCode: 409, code: 'EMAIL_ALREADY_USED' });
    expect(repository.createStudent).not.toHaveBeenCalled();
  });
  it('cria somente ALUNO sem retornar senha ou hash', async () => {
    const repository = { emailExists: vi.fn().mockResolvedValue(false), createStudent: vi.fn(async (data: any) => ({
      id: studentId, nome: data.nome, email: data.email, perfil: 'ALUNO', setorId: null, ativo: true, deveAlterarSenha: false,
    })) };
    const service = new AccountService(repository as unknown as PrismaAccountRepository);
    const result = await service.register({ nome: 'Nome Aluno', email: 'aluno@example.com', senha: 'abcdefgh' });
    expect(result.perfil).toBe('ALUNO');
    expect(result).not.toHaveProperty('senha');
    expect(result).not.toHaveProperty('senhaHash');
    expect(repository.createStudent.mock.calls[0][0].senhaHash).not.toBe('abcdefgh');
  });
  it('altera senha com comparação e versão, rejeitando reutilização', async () => {
    const senhaHash = await hash('senhaAtual123!', 4);
    const repository = { passwordState: vi.fn().mockResolvedValue({ senhaHash, versaoSessao: 2, ativo: true }),
      changePassword: vi.fn().mockResolvedValue(true) };
    const service = new AccountService(repository as unknown as PrismaAccountRepository);
    await expect(service.changePassword(studentId, { senhaAtual: 'senhaAtual123!', novaSenha: 'senhaAtual123!' }))
      .rejects.toMatchObject({ code: 'PASSWORD_REUSE' });
    await service.changePassword(studentId, { senhaAtual: 'senhaAtual123!', novaSenha: 'outraSenha123!' });
    expect(repository.changePassword).toHaveBeenCalledWith(studentId, senhaHash, 2, expect.not.stringMatching(/^outraSenha123!$/));
  });
});

describe('identidade e administração', () => {
  const base: UserWithPassword = { id: studentId, nome: 'Nome Aluno', email: 'aluno@example.com', perfil: 'ALUNO',
    setorId: null, senhaHash: '', ativo: true, versaoSessao: 0, deveAlterarSenha: false };
  it('login nega conta inativa e setor inativo com resposta genérica', async () => {
    const senhaHash = await hash('senhaAtual123!', 4);
    const record = { ...base, senhaHash, ativo: false };
    const repository: AuthRepository = { findByEmail: async () => record, findById: async () => record };
    const service = new AuthService(repository, new JwtTokenService());
    await expect(service.login({ email: record.email, senha: 'senhaAtual123!' })).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    record.ativo = true;
    const sector = { ...record, perfil: 'SETOR' as const, setorId: sectorId, setorAtivo: false };
    repository.findByEmail = async () => sector;
    await expect(service.login({ email: sector.email, senha: 'senhaAtual123!' })).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });
  it('ADMIN autentica sem vínculo SETOR e não recebe campos internos', async () => {
    const record: UserWithPassword = { ...base, senhaHash: await hash('senhaAtual123!', 4), perfil: 'ADMIN' };
    const repository: AuthRepository = { findByEmail: async () => record, findById: async () => record };
    const response = await new AuthService(repository, new JwtTokenService()).login({ email: record.email, senha: 'senhaAtual123!' });
    expect(response.usuario.perfil).toBe('ADMIN');
    expect(response.usuario).not.toHaveProperty('senhaHash');
    expect(response.usuario).not.toHaveProperty('versaoSessao');
  });
  it('não altera conta ADMIN e rejeita autorreativação', async () => {
    const repository = { setStatus: vi.fn() };
    const service = new AdminUsersService(repository as unknown as PrismaAdminUsersRepository);
    await expect(service.status(studentId, false, studentId)).rejects.toMatchObject({ code: 'SELF_CHANGE_FORBIDDEN' });
    expect(repository.setStatus).not.toHaveBeenCalled();
  });
  it('pagina setores com total do repositório', async () => {
    const repository = { list: vi.fn().mockResolvedValue({ data: [{ id: sectorId, nome: 'Setor A', sigla: 'A', ativo: true,
      criadoEm: new Date(), _count: { usuarios: 2, avisos: 3 } }], total: 11 }) };
    const result = await new AdminSectorsService(repository as unknown as PrismaAdminSectorsRepository).list({ page: 2, pageSize: 10 });
    expect(result.pagination.totalPages).toBe(2);
    expect(result.data[0].totalResponsaveis).toBe(2);
  });
});
