import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import type { AvisoDetalhe, AvisoResumo, Usuario } from '../types/api';

const sectorId = '11111111-1111-4111-8111-111111111111';
const categoryId = '33333333-3333-4333-8333-333333333333';
const noticeId = '77777777-7777-4777-8777-777777777777';
const student: Usuario = { id: '55555555-5555-4555-8555-555555555555', nome: 'Aluno Demo',
  email: 'aluno@scau.local', perfil: 'ALUNO', setorId: null };
const staff: Usuario = { id: '66666666-6666-4666-8666-666666666666', nome: 'Agente Demo',
  email: 'setor@scau.local', perfil: 'SETOR', setorId: sectorId };
const notice: AvisoResumo = { id: noticeId, titulo: 'Inscrições abertas para monitoria',
  resumo: 'Consulte o calendário de inscrições.', status: 'PUBLICADO', dataPublicacao: '2026-12-02T12:00:00.000Z',
  setor: { id: sectorId, nome: 'Coordenação de Graduação', sigla: 'CGRAD' },
  categoria: { id: categoryId, nome: 'Acadêmico' } };
const detail: AvisoDetalhe = { ...notice, conteudo: 'Consulte o calendário de inscrições.\nPrazo até sexta-feira.',
  criadoEm: '2026-12-02T12:00:00.000Z', atualizadoEm: '2026-12-02T12:00:00.000Z',
  autor: { id: staff.id, nome: staff.nome } };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function apiMock(options: { role?: 'ALUNO' | 'SETOR'; empty?: boolean; loginError?: boolean; listError?: number; postError?: boolean } = {}) {
  const identity = options.role === 'SETOR' ? staff : student;
  const calls: { method: string; path: string; body?: unknown; query: URLSearchParams }[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const method = init?.method || 'GET';
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, path: url.pathname, body, query: url.searchParams });
    if (url.pathname === '/api/auth/login') return options.loginError
      ? json({ error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.' } }, 401)
      : json({ accessToken: 'token-teste', tokenType: 'Bearer', expiresIn: 3600, usuario: identity });
    if (url.pathname === '/api/auth/me') return json(identity);
    if (url.pathname === '/api/categorias') return json({ data: [{ id: categoryId, nome: 'Acadêmico', descricao: null }] });
    if (url.pathname === '/api/setores') return json({ data: [{ id: sectorId, nome: 'Coordenação de Graduação', sigla: 'CGRAD' }] });
    if (url.pathname === '/api/avisos/meu-setor') return json({ data: [notice], pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
    if (url.pathname === `/api/avisos/${noticeId}` && method === 'GET') return json(detail);
    if (url.pathname === `/api/avisos/${noticeId}` && method === 'PATCH') return json({ ...detail, ...body as object });
    if (url.pathname === `/api/avisos/${noticeId}` && method === 'DELETE') return new Response(null, { status: 204 });
    if (url.pathname === '/api/avisos' && method === 'POST') return options.postError
      ? json({ error: { code: 'VALIDATION_ERROR', message: 'Dados do aviso inválidos', details: [{ field: 'titulo', message: 'Título recusado' }] } }, 400)
      : json(detail, 201);
    if (url.pathname === '/api/avisos' && options.listError) return json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Falha temporária' } }, options.listError);
    if (url.pathname === '/api/avisos') return json({ data: options.empty ? [] : [notice],
      pagination: { page: Number(url.searchParams.get('page') || 1), pageSize: 20, total: options.empty ? 0 : 1, totalPages: options.empty ? 0 : 1 } });
    return json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Não encontrado' } }, 404);
  });
  vi.stubGlobal('fetch', fetcher);
  return { fetcher, calls };
}

function open(path: string, authenticated = false) {
  if (authenticated) sessionStorage.setItem('scau_access_token', 'token-teste');
  window.history.replaceState({}, '', path);
  return render(<App />);
}

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute('open', ''); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) {
    this.removeAttribute('open'); this.dispatchEvent(new Event('close'));
  } });
});
afterEach(() => vi.restoreAllMocks());

describe('autenticação e autorização', () => {
  it('redireciona rota protegida ao login e mostra campos acessíveis', async () => {
    apiMock(); open('/avisos');
    expect(await screen.findByRole('heading', { name: 'Entre na sua conta' })).toBeTruthy();
    expect(screen.getByLabelText('E-mail')).toBeTruthy();
    expect(screen.getByLabelText('Senha')).toBeTruthy();
    expect(window.location.pathname).toBe('/login');
  });

  it('valida campos, permite mostrar senha e autentica sem seletor de perfil', async () => {
    const { calls } = apiMock(); const user = userEvent.setup(); open('/login');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Informe um e-mail válido')).toBeTruthy();
    expect(screen.getByText('Informe sua senha')).toBeTruthy();
    await user.type(screen.getByLabelText('E-mail'), 'aluno@scau.local');
    await user.type(screen.getByLabelText('Senha'), 'senha-local');
    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect((screen.getByLabelText('Senha') as HTMLInputElement).type).toBe('text');
    await user.click(screen.getByRole('button', { name: /^Entrar/ }));
    expect(await screen.findByRole('heading', { name: 'Avisos universitários' })).toBeTruthy();
    expect(calls.find((call) => call.path === '/api/auth/login')?.body).toEqual({ email: 'aluno@scau.local', senha: 'senha-local' });
    expect(sessionStorage.getItem('scau_access_token')).toBe('token-teste');
  });

  it('mostra erro genérico de credenciais sem apagar os campos', async () => {
    apiMock({ loginError: true }); const user = userEvent.setup(); open('/login');
    await user.type(screen.getByLabelText('E-mail'), 'aluno@scau.local');
    await user.type(screen.getByLabelText('Senha'), 'errada');
    await user.click(screen.getByRole('button', { name: /^Entrar/ }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'E-mail ou senha inválidos.');
    expect((screen.getByLabelText('E-mail') as HTMLInputElement).value).toBe('aluno@scau.local');
  });

  it('bloqueia ALUNO no gerenciamento mesmo por URL direta', async () => {
    const { calls } = apiMock(); open('/gerenciamento', true);
    expect(await screen.findByRole('heading', { name: 'Acesso não autorizado' })).toBeTruthy();
    expect(calls.some((call) => call.path === '/api/avisos/meu-setor')).toBe(false);
  });

  it('sair limpa token e volta ao login', async () => {
    apiMock(); const user = userEvent.setup(); open('/avisos', true);
    await screen.findByRole('heading', { name: 'Avisos universitários' });
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Entre na sua conta' })).toBeTruthy();
    expect(sessionStorage.getItem('scau_access_token')).toBeNull();
  });
});

describe('feed, busca e detalhes', () => {
  it('renderiza dados reais do contrato, quantidade e detalhe com quebras de linha', async () => {
    apiMock(); const user = userEvent.setup(); open('/avisos', true);
    expect(await screen.findByRole('heading', { name: '1 aviso encontrado' })).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Ver detalhes' }));
    expect(await screen.findByText(/Prazo até sexta-feira/)).toBeTruthy();
    expect(screen.getByText('Agente Demo')).toBeTruthy();
  });

  it('mostra estado vazio e oferece limpeza de filtros', async () => {
    apiMock({ empty: true }); open('/avisos?q=inexistente', true);
    expect(await screen.findByRole('heading', { name: 'Nenhum aviso encontrado' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Limpar filtros' }).length).toBeGreaterThan(0);
  });

  it('mostra falha de API separada de lista vazia', async () => {
    apiMock({ listError: 500 }); open('/avisos', true);
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Falha temporária'));
    expect(screen.getByRole('button', { name: /Tentar novamente/ })).toBeTruthy();
  });

  it('aplica busca com debounce, reinicia página e preserva filtros', async () => {
    const { calls } = apiMock(); const user = userEvent.setup(); open(`/avisos?setorId=${sectorId}&page=2`, true);
    await screen.findByRole('heading', { name: '1 aviso encontrado' });
    await user.type(screen.getByRole('searchbox', { name: 'Pesquisar avisos' }), 'monitoria');
    await waitFor(() => expect(calls.some((call) => call.path === '/api/avisos' && call.query.get('q') === 'monitoria')).toBe(true), { timeout: 1800 });
    expect(window.location.search).toContain('setorId=');
    expect(window.location.search).not.toContain('page=2');
  });

  it('combina setor, categoria e período e mostra filtros ativos', async () => {
    const { calls } = apiMock(); const user = userEvent.setup(); open('/avisos', true);
    await screen.findByRole('heading', { name: '1 aviso encontrado' });
    await user.selectOptions(screen.getByLabelText('Setor'), sectorId);
    await user.selectOptions(screen.getByLabelText('Categoria'), categoryId);
    await user.type(screen.getByLabelText('De'), '2026-11-01');
    await user.type(screen.getByLabelText('Até'), '2026-11-30');
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
    await waitFor(() => expect(calls.some((call) => call.path === '/api/avisos' && call.query.get('setorId') === sectorId
      && call.query.get('categoriaId') === categoryId && call.query.get('dataInicio') === '2026-11-01'
      && call.query.get('dataFim') === '2026-11-30')).toBe(true));
    expect(screen.getByLabelText('Filtros ativos')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(window.location.search).toBe('');
  });
});

describe('gestão dos comunicados', () => {
  it('usa o endpoint do próprio setor e cancela exclusão sem DELETE', async () => {
    const { calls } = apiMock({ role: 'SETOR' }); const user = userEvent.setup(); open('/gerenciamento', true);
    expect(await screen.findByRole('heading', { name: 'Gerenciar avisos' })).toBeTruthy();
    expect(await screen.findByText('1 aviso')).toBeTruthy();
    expect(calls.some((call) => call.path === '/api/avisos/meu-setor')).toBe(true);
    await user.click(screen.getByRole('button', { name: `Excluir ${notice.titulo}` }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Inscrições abertas para monitoria/)).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);
  });

  it('confirma exclusão e trata 204 sem tentar ler JSON', async () => {
    const { calls } = apiMock({ role: 'SETOR' }); const user = userEvent.setup(); open('/gerenciamento', true);
    await screen.findByText('1 aviso');
    await user.click(screen.getByRole('button', { name: `Excluir ${notice.titulo}` }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar exclusão' }));
    await waitFor(() => expect(calls.some((call) => call.method === 'DELETE' && call.path === `/api/avisos/${noticeId}`)).toBe(true));
    expect(await screen.findByText('Aviso excluído com sucesso.')).toBeTruthy();
  });

  it('valida publicação antes de enviar e preserva dados após erro da API', async () => {
    const { calls } = apiMock({ role: 'SETOR', postError: true }); const user = userEvent.setup(); open('/gerenciamento/novo', true);
    await screen.findByRole('button', { name: 'Publicar aviso' });
    await user.click(screen.getByRole('button', { name: 'Publicar aviso' }));
    expect(await screen.findByText('O título deve ter pelo menos 5 caracteres')).toBeTruthy();
    expect(calls.some((call) => call.method === 'POST' && call.path === '/api/avisos')).toBe(false);
    await user.type(screen.getByLabelText(/Título/), 'Monitoria acadêmica');
    await user.type(screen.getByLabelText(/Conteúdo/), 'Inscrições abertas para o próximo semestre.');
    await user.selectOptions(screen.getByLabelText(/Categoria/), categoryId);
    await user.click(screen.getByRole('button', { name: 'Publicar aviso' }));
    expect(await screen.findByText('Título recusado')).toBeTruthy();
    expect((screen.getByLabelText(/Título/) as HTMLInputElement).value).toBe('Monitoria acadêmica');
    const post = calls.find((call) => call.method === 'POST' && call.path === '/api/avisos');
    expect(post?.body).toEqual({ titulo: 'Monitoria acadêmica', conteudo: 'Inscrições abertas para o próximo semestre.', categoriaId: categoryId });
  });

  it('bloqueia edição direta de aviso de outro setor', async () => {
    const { calls } = apiMock({ role: 'SETOR' });
    const different = { ...detail, setor: { id: '22222222-2222-4222-8222-222222222222', nome: 'Biblioteca', sigla: 'BIB' } };
    const originalFetch = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes(`/api/avisos/${noticeId}`)) return json(different);
      return originalFetch(input, init);
    }));
    open(`/gerenciamento/${noticeId}/editar`, true);
    expect(await screen.findByText('Aviso indisponível ou não gerenciável.')).toBeTruthy();
    expect(calls.some((call) => call.method === 'PATCH')).toBe(false);
  });
});
