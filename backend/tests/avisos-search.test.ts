import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { PerfilUsuario, StatusAviso } from '../src/generated/prisma/client.js';
import type { AuthRepository } from '../src/modules/auth/auth.repository.js';
import type { AvisosRepository } from '../src/modules/avisos/avisos.repository.js';
import type { SetoresRepository } from '../src/modules/avisos/avisos.setores.repository.js';
import { escapeLike, fortalezaMidnight, type SearchFilters } from '../src/modules/avisos/avisos.search.js';
import type { AvisoDetailRecord } from '../src/modules/avisos/avisos.types.js';
import { JwtTokenService } from '../src/shared/auth/jwt-token.js';
import type { PublicUser } from '../src/shared/auth/user-identity.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const D = '44444444-4444-4444-8444-444444444444';
const NONE = '99999999-9999-4999-8999-999999999999';
const student: PublicUser = {
  id: '55555555-5555-4555-8555-555555555555', nome: 'Aluno',
  email: 'aluno@scau.local', perfil: PerfilUsuario.ALUNO, setorId: null,
};
const staff: PublicUser = {
  id: '66666666-6666-4666-8666-666666666666', nome: 'Agente',
  email: 'setor@scau.local', perfil: PerfilUsuario.SETOR, setorId: A,
};

class AuthMemory implements AuthRepository {
  async findByEmail(): Promise<null> { return null; }
  async findById(id: string): Promise<PublicUser | null> {
    return [student, staff].find((user) => user.id === id) ?? null;
  }
}

function notice(n: number, title: string, content: string, sector: string, category: string,
  date: string | null, status: StatusAviso = StatusAviso.PUBLICADO): AvisoDetailRecord {
  const id = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  return {
    id, titulo: title, conteudo: content, status, dataPublicacao: date ? new Date(date) : null,
    criadoEm: new Date('2026-10-01T00:00:00.000Z'),
    atualizadoEm: new Date('2026-10-01T00:00:00.000Z'),
    setor: { id: sector, nome: sector === A ? 'Graduação' : 'Biblioteca', sigla: sector === A ? 'CGRAD' : 'BIB' },
    categoria: { id: category, nome: category === C ? 'Acadêmico' : 'Eventos' },
    autor: { id: staff.id, nome: staff.nome, email: 'privado@scau.local', senhaHash: 'hash-privado' },
  };
}

class SearchMemory implements AvisosRepository {
  readonly records = [
    notice(1, 'Monitoria aberta', 'Inscrições acadêmicas', A, C, '2026-11-01T03:00:00.000Z'),
    notice(2, 'Biblioteca universitária', 'Programa de monitoria noturna', B, D, '2026-12-01T02:59:59.999Z'),
    notice(3, 'Matrícula', 'Ajuste acadêmico', A, C, '2026-12-01T03:00:00.000Z'),
    notice(4, 'Monitoria rascunho', 'Não publicar', A, C, '2026-11-15T12:00:00.000Z', StatusAviso.RASCUNHO),
    notice(5, 'Monitoria arquivada', 'Não publicar', A, C, '2026-11-16T12:00:00.000Z', StatusAviso.ARQUIVADO),
    notice(6, 'Carreira 100%_\\ literal', 'Evento', A, D, '2026-11-15T12:00:00.000Z'),
    notice(7, 'Aviso sem data', 'Conteúdo neutro', A, C, null),
  ];
  lastOptions?: { status: StatusAviso; skip: number; take: number; setorId?: string; filters?: SearchFilters };

  async list(options: { status: StatusAviso; skip: number; take: number; setorId?: string; filters?: SearchFilters }) {
    this.lastOptions = options;
    const f = options.filters;
    const filtered = this.records.filter((item) =>
      item.status === options.status
      && (!options.setorId || item.setor.id === options.setorId)
      && (!f?.setorId || item.setor.id === f.setorId)
      && (!f?.categoriaId || item.categoria.id === f.categoriaId)
      && (!f?.q || `${item.titulo} ${item.conteudo}`.toLocaleLowerCase('pt-BR').includes(f.q.toLocaleLowerCase('pt-BR')))
      && (!f?.publishedFrom || !!item.dataPublicacao && item.dataPublicacao >= f.publishedFrom)
      && (!f?.publishedBefore || !!item.dataPublicacao && item.dataPublicacao < f.publishedBefore));
    filtered.sort((a, b) => {
      if (!a.dataPublicacao) return b.dataPublicacao ? 1 : a.id.localeCompare(b.id);
      if (!b.dataPublicacao) return -1;
      return b.dataPublicacao.getTime() - a.dataPublicacao.getTime() || a.id.localeCompare(b.id);
    });
    return { data: filtered.slice(options.skip, options.skip + options.take), total: filtered.length };
  }
  async findById(id: string, status: StatusAviso) {
    return this.records.find((item) => item.id === id && item.status === status) ?? null;
  }
}

class SectorsMemory implements SetoresRepository {
  async list() {
    return [
      { id: B, nome: 'Biblioteca', sigla: 'BIB' },
      { id: A, nome: 'Graduação', sigla: 'CGRAD' },
    ];
  }
}

function setup() {
  const repository = new SearchMemory();
  return { repository, app: createApp(new AuthMemory(), repository, undefined, new SectorsMemory()) };
}

async function bearer(user: PublicUser = student) {
  return `Bearer ${await new JwtTokenService().sign(user)}`;
}

async function get(path: string, user: PublicUser = student) {
  const { app, repository } = setup();
  const response = await request(app).get(path).set('Authorization', await bearer(user));
  return { response, repository };
}

function ids(response: { body: { data: { id: string }[] } }) {
  return response.body.data.map((item) => item.id.slice(-1));
}

describe('RF08 — busca textual', () => {
  it('encontra título, conteúdo e correspondência parcial, sem distinguir caixa', async () => {
    for (const [term, expected] of [['Monitoria', ['2', '1']], ['noturna', ['2']], ['MONITOR', ['2', '1']]] as const) {
      const { response, repository } = await get(`/api/avisos?q=${term}`);
      expect(response.status).toBe(200);
      expect(ids(response)).toEqual(expected);
      expect(repository.lastOptions?.filters?.q).toBe(term);
    }
  });

  it('remove espaços externos e trata q vazio como ausência de busca', async () => {
    const { response, repository } = await get('/api/avisos?q=%20monitoria%20');
    expect(response.status).toBe(200);
    expect(repository.lastOptions?.filters?.q).toBe('monitoria');
    expect(ids(response)).toEqual(['2', '1']);
    for (const path of ['/api/avisos?q=', '/api/avisos?q=%20%20', '/api/avisos']) {
      const result = await get(path);
      expect(result.response.status).toBe(200);
      expect(result.response.body.pagination.total).toBe(5);
      expect(result.repository.lastOptions?.filters).toBeUndefined();
    }
  });

  it('retorna 200 e total zero para termo sem resultados', async () => {
    const { response } = await get('/api/avisos?q=inexistente');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 } });
  });

  it.each([
    '/api/avisos?q=' + 'a'.repeat(151), '/api/avisos?q=a&q=b',
    '/api/avisos?q[]=a', '/api/avisos?q[texto]=a',
  ])('rejeita estrutura ou tamanho inválido em %s', async (path) => {
    const { response } = await get(path);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('trata %, _ e barra invertida como texto literal no contrato de busca', async () => {
    for (const term of ['%', '_', '\\']) {
      const { response } = await get(`/api/avisos?q=${encodeURIComponent(term)}`);
      expect(response.status).toBe(200);
      expect(ids(response)).toEqual(['6']);
    }
    expect(escapeLike('100%_\\')).toBe('100\\%\\_\\\\');
  });

  it('trata expressão semelhante a SQL como dado e mantém PUBLICADO', async () => {
    const { response, repository } = await get(`/api/avisos?q=${encodeURIComponent("' OR 1=1 --")}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(repository.lastOptions?.status).toBe(StatusAviso.PUBLICADO);
  });

  it('não retorna rascunhos ou arquivados, nem informações privadas', async () => {
    const { response } = await get('/api/avisos?q=monitoria');
    expect(ids(response)).toEqual(['2', '1']);
    expect(response.text).not.toContain('hash-privado');
    expect(response.text).not.toContain('privado@scau.local');
  });
});

describe('RF09 — filtros e paginação', () => {
  it('filtra setor, categoria e combinação de ambos', async () => {
    const bySector = await get(`/api/avisos?setorId=${B}`);
    expect(ids(bySector.response)).toEqual(['2']);
    const byCategory = await get(`/api/avisos?categoriaId=${D}`);
    expect(ids(byCategory.response)).toEqual(['2', '6']);
    const both = await get(`/api/avisos?setorId=${A}&categoriaId=${D}`);
    expect(ids(both.response)).toEqual(['6']);
  });

  it.each([`setorId=${NONE}`, `categoriaId=${NONE}`])('UUID válido sem registros retorna 200: %s', async (query) => {
    const { response } = await get(`/api/avisos?${query}`);
    expect(response.status).toBe(200);
    expect(response.body.pagination.total).toBe(0);
  });

  it.each([
    'setorId=abc', 'categoriaId=abc', 'dataInicio=2026-02-30', 'dataFim=2026-13-01',
    'dataInicio=2026/11/01', 'dataFim=2026-11-31',
    'dataInicio=2026-12-01&dataFim=2026-11-01', 'page=0', 'pageSize=101',
    'page=999999999999999999', 'status=ARQUIVADO', 'setorId=' + A + '&setorId=' + B,
  ])('rejeita parâmetro inválido: %s', async (query) => {
    const { response } = await get(`/api/avisos?${query}`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('usa dias locais de Fortaleza e limites [início, dia seguinte)', async () => {
    expect(fortalezaMidnight('2026-11-01').toISOString()).toBe('2026-11-01T03:00:00.000Z');
    const from = await get('/api/avisos?dataInicio=2026-11-01');
    expect(ids(from.response)).toEqual(['3', '2', '6', '1']);
    expect(from.repository.lastOptions?.filters?.publishedFrom?.toISOString()).toBe('2026-11-01T03:00:00.000Z');
    const until = await get('/api/avisos?dataFim=2026-11-30');
    expect(ids(until.response)).toEqual(['2', '6', '1']);
    expect(until.repository.lastOptions?.filters?.publishedBefore?.toISOString()).toBe('2026-12-01T03:00:00.000Z');
    const range = await get('/api/avisos?dataInicio=2026-11-01&dataFim=2026-11-30');
    expect(ids(range.response)).toEqual(['2', '6', '1']);
  });

  it('combina busca, setor, categoria e período com total filtrado', async () => {
    const { response, repository } = await get(`/api/avisos?q=monitoria&setorId=${A}&categoriaId=${C}&dataInicio=2026-11-01&dataFim=2026-11-30`);
    expect(response.status).toBe(200);
    expect(ids(response)).toEqual(['1']);
    expect(response.body.pagination.total).toBe(1);
    expect(repository.lastOptions?.filters).toMatchObject({ q: 'monitoria', setorId: A, categoriaId: C });
  });

  it('preserva ordenação, paginação e página além do fim após filtrar', async () => {
    const first = await get(`/api/avisos?setorId=${A}&page=1&pageSize=2`);
    expect(ids(first.response)).toEqual(['3', '6']);
    expect(first.response.body.pagination).toEqual({ page: 1, pageSize: 2, total: 4, totalPages: 2 });
    const next = await get(`/api/avisos?setorId=${A}&page=2&pageSize=2`);
    expect(ids(next.response)).toEqual(['1', '7']);
    const empty = await get(`/api/avisos?setorId=${A}&page=3&pageSize=2`);
    expect(empty.response.status).toBe(200);
    expect(empty.response.body.pagination.total).toBe(4);
    expect(empty.response.body.data).toEqual([]);
  });

  it('mantém /meu-setor restrito ao setor autenticado e rejeita filtros gerais', async () => {
    const { response, repository } = await get('/api/avisos/meu-setor', staff);
    expect(response.status).toBe(200);
    expect(response.body.pagination.total).toBe(4);
    expect(repository.lastOptions?.setorId).toBe(A);
    expect(repository.lastOptions?.filters).toBeUndefined();
    const rejected = await get(`/api/avisos/meu-setor?setorId=${B}`, staff);
    expect(rejected.response.status).toBe(400);
  });
});

describe('segurança e setores auxiliares', () => {
  it('exige token válido para busca e setores', async () => {
    const { app } = setup();
    for (const path of ['/api/avisos?q=monitoria', '/api/setores']) {
      expect((await request(app).get(path)).status).toBe(401);
      expect((await request(app).get(path).set('Authorization', 'Bearer inválido')).status).toBe(401);
    }
  });

  it('permite consulta como ALUNO e SETOR', async () => {
    expect((await get('/api/avisos?q=monitoria', student)).response.status).toBe(200);
    expect((await get('/api/avisos?q=monitoria', staff)).response.status).toBe(200);
  });

  it('lista setores autenticados, ordenados e sem usuários vinculados', async () => {
    const { response } = await get('/api/setores');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [
      { id: B, nome: 'Biblioteca', sigla: 'BIB' },
      { id: A, nome: 'Graduação', sigla: 'CGRAD' },
    ] });
    expect(response.text).not.toContain('usuarios');
  });
});
