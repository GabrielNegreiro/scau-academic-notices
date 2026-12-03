import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import type { Usuario } from '../types/api';

const sectorId = '11111111-1111-4111-8111-111111111111';
const student: Usuario = { id: '55555555-5555-4555-8555-555555555555', nome: 'Aluno Teste', email: 'aluno@example.com', perfil: 'ALUNO', setorId: null };
const admin: Usuario = { id: '88888888-8888-4888-8888-888888888888', nome: 'Admin Teste', email: 'admin@example.com', perfil: 'ADMIN', setorId: null };
const pending: Usuario = { id: '66666666-6666-4666-8666-666666666666', nome: 'Responsável Teste', email: 'resp@example.com', perfil: 'SETOR', setorId: sectorId, deveAlterarSenha: true };
const sector = { id: sectorId, nome: 'Coordenação de Graduação', sigla: 'CGRAD', ativo: true, criadoEm: '2026-12-01T12:00:00Z', totalResponsaveis: 1, totalAvisos: 1 };
function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }); }
function mockApi(identity: Usuario = admin) {
  const calls: { path: string; method: string; body?: unknown }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), 'http://localhost').pathname;
    const method = init?.method || 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ path, method, body });
    if (path === '/api/auth/me') return json(identity);
    if (path === '/api/auth/login') return json({ accessToken: 'admin-token', tokenType: 'Bearer', expiresIn: 3600, usuario: identity });
    if (path === '/api/auth/register') return json({ id: student.id, nome: body.nome, email: body.email, perfil: 'ALUNO', setorId: null }, 201);
    if (path === '/api/auth/change-password') return new Response(null, { status: 204 });
    if (path === '/api/admin/dashboard') return json({ alunos: 3, responsaveis: 1, setoresAtivos: 2, setoresInativos: 0, avisosPublicados: 1 });
    if (path === '/api/admin/setores/options') return json([{ id: sectorId, nome: sector.nome, sigla: sector.sigla }]);
    if (path === '/api/admin/setores' && method === 'POST') return json(sector, 201);
    if (path === '/api/admin/setores') return json({ data: [sector], pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 } });
    if (path === '/api/admin/responsaveis') return json({ ...pending, ativo: true }, 201);
    if (path === '/api/setores') return json({ data: [{ id: sectorId, nome: sector.nome, sigla: sector.sigla }] });
    return json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Não encontrado' } }, 404);
  }));
  return calls;
}
function open(path: string, authenticated = false) {
  if (authenticated) sessionStorage.setItem('scau_access_token', 'admin-token');
  window.history.replaceState({}, '', path);
  return render(<App />);
}
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute('open', ''); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute('open'); } });
});

describe('Etapa 6.1 na interface', () => {
  it('cadastro público valida confirmação e envia somente campos ALUNO', async () => {
    const calls = mockApi(student); const user = userEvent.setup(); open('/cadastro');
    await user.type(screen.getByLabelText('Nome completo'), 'Aluno Novo');
    await user.type(screen.getByLabelText('E-mail'), 'novo@example.com');
    await user.type(screen.getByLabelText('Senha', { exact: true }), 'Senha123!');
    await user.type(screen.getByLabelText('Confirme a senha'), 'diferente');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('As senhas não coincidem')).toBeTruthy();
    expect(calls.some((call) => call.path === '/api/auth/register')).toBe(false);
    await user.clear(screen.getByLabelText('Confirme a senha'));
    await user.type(screen.getByLabelText('Confirme a senha'), 'Senha123!');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('Conta criada. Entre com suas credenciais.')).toBeTruthy();
    expect(calls.find((call) => call.path === '/api/auth/register')?.body).toEqual({ nome: 'Aluno Novo', email: 'novo@example.com', senha: 'Senha123!' });
  });
  it('ADMIN entra no painel e vê métricas da API', async () => {
    const calls = mockApi(); const user = userEvent.setup(); open('/login');
    await user.type(screen.getByLabelText('E-mail'), 'admin@example.com');
    await user.type(screen.getByLabelText('Senha', { exact: true }), 'Senha123!');
    await user.click(screen.getByRole('button', { name: /^Entrar/ }));
    expect(await screen.findByRole('heading', { name: 'Painel administrativo' })).toBeTruthy();
    expect(await screen.findByText('3')).toBeTruthy();
    expect(calls.some((call) => call.path === '/api/admin/dashboard')).toBe(true);
  });
  it('ALUNO não consulta rota ADMIN por URL direta', async () => {
    const calls = mockApi(student); open('/admin', true);
    expect(await screen.findByRole('heading', { name: 'Acesso não autorizado' })).toBeTruthy();
    expect(calls.some((call) => call.path === '/api/admin/dashboard')).toBe(false);
  });
  it('senha temporária bloqueia gestão e permite alteração', async () => {
    const calls = mockApi(pending); const user = userEvent.setup(); open('/gerenciamento', true);
    expect(await screen.findByRole('heading', { name: 'Alterar senha' })).toBeTruthy();
    expect(calls.some((call) => call.path === '/api/avisos/meu-setor')).toBe(false);
    await user.type(screen.getByLabelText('Senha atual'), 'Temporaria123!');
    await user.type(screen.getByLabelText('Nova senha', { exact: true }), 'NovaSenha123!');
    await user.type(screen.getByLabelText('Confirme a nova senha'), 'NovaSenha123!');
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));
    expect(await screen.findByRole('heading', { name: 'Entre na sua conta' })).toBeTruthy();
    expect(calls.find((call) => call.path === '/api/auth/change-password')?.body).toEqual({ senhaAtual: 'Temporaria123!', novaSenha: 'NovaSenha123!' });
  });
  it('cancelar desativação do setor não envia PATCH', async () => {
    const calls = mockApi(); const user = userEvent.setup(); open('/admin/setores', true);
    const row = await screen.findByText('Coordenação de Graduação');
    await user.click(within(row.closest('article')!).getByRole('button', { name: 'Desativar' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.some((call) => call.method === 'PATCH')).toBe(false);
  });
});
