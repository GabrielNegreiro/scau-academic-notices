import { randomUUID } from 'node:crypto';
import { SignJWT } from 'jose';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { PerfilUsuario, StatusAviso } from '../src/generated/prisma/client.js';
import type { AuthRepository } from '../src/modules/auth/auth.repository.js';
import type { AvisosManagementRepository, CategoryOption, CreatePublishedData, UpdatePublishedData } from '../src/modules/avisos/avisos.management.repository.js';
import type { AvisosRepository } from '../src/modules/avisos/avisos.repository.js';
import type { AvisoDetailRecord } from '../src/modules/avisos/avisos.types.js';
import { JwtTokenService } from '../src/shared/auth/jwt-token.js';
import type { PublicUser } from '../src/shared/auth/user-identity.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const CATEGORY_A = '33333333-3333-4333-8333-333333333333';
const CATEGORY_B = '44444444-4444-4444-8444-444444444444';
const UNKNOWN = '99999999-9999-4999-8999-999999999999';
const NOTICE_ID = '77777777-7777-4777-8777-777777777777';

const student: PublicUser = {
  id: '55555555-5555-4555-8555-555555555555', nome: 'Aluno',
  email: 'aluno@scau.local', perfil: PerfilUsuario.ALUNO, setorId: null,
};
const staffA: PublicUser = {
  id: '66666666-6666-4666-8666-666666666666', nome: 'Agente A',
  email: 'agente.a@scau.local', perfil: PerfilUsuario.SETOR, setorId: A,
};
const staffB: PublicUser = {
  id: '88888888-8888-4888-8888-888888888888', nome: 'Agente B',
  email: 'agente.b@scau.local', perfil: PerfilUsuario.SETOR, setorId: B,
};
const colleagueA: PublicUser = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', nome: 'Colega A',
  email: 'colega.a@scau.local', perfil: PerfilUsuario.SETOR, setorId: A,
};

class AuthMemory implements AuthRepository {
  readonly users = new Map([student, staffA, staffB, colleagueA].map((user) => [user.id, { ...user }]));
  async findByEmail(): Promise<null> { return null; }
  async findById(id: string): Promise<PublicUser | null> { return this.users.get(id) ?? null; }
}

class NoticeMemory implements AvisosRepository, AvisosManagementRepository {
  readonly notices = new Map<string, AvisoDetailRecord & { setorId: string; autorId: string; categoriaId: string }>();
  readonly categories = new Map<string, CategoryOption>([
    [CATEGORY_A, { id: CATEGORY_A, nome: 'Acadêmico', descricao: 'Assuntos acadêmicos' }],
    [CATEGORY_B, { id: CATEGORY_B, nome: 'Eventos', descricao: null }],
  ]);
  readonly users = [staffA, staffB, colleagueA];
  updateCalls = 0;
  archiveCalls = 0;
  lastListOptions?: { status: StatusAviso; skip: number; take: number; setorId?: string };

  constructor() {
    this.notices.set(NOTICE_ID, this.makeNotice({
      id: NOTICE_ID, titulo: 'Aviso original', conteudo: 'Conteúdo original do aviso.',
      categoriaId: CATEGORY_A, setorId: A, autorId: staffA.id,
      publishedAt: new Date('2026-11-29T12:00:00.000Z'),
    }));
  }

  private makeNotice(data: CreatePublishedData & { id: string }) {
    const author = this.users.find((user) => user.id === data.autorId)!;
    const category = this.categories.get(data.categoriaId)!;
    return {
      id: data.id,
      titulo: data.titulo,
      conteudo: data.conteudo,
      status: StatusAviso.PUBLICADO,
      dataPublicacao: data.publishedAt,
      criadoEm: data.publishedAt,
      atualizadoEm: data.publishedAt,
      setorId: data.setorId,
      categoriaId: data.categoriaId,
      autorId: data.autorId,
      setor: { id: data.setorId, nome: data.setorId === A ? 'Setor A' : 'Setor B', sigla: data.setorId === A ? 'A' : 'B' },
      categoria: { id: category.id, nome: category.nome },
      autor: { id: author.id, nome: author.nome, email: author.email, senhaHash: 'segredo-hash' },
    };
  }

  async list({ status, skip, take, setorId }: {
    status: StatusAviso; skip: number; take: number; setorId?: string;
  }) {
    this.lastListOptions = { status, skip, take, ...(setorId ? { setorId } : {}) };
    const matching = [...this.notices.values()]
      .filter((notice) => notice.status === status && (!setorId || notice.setorId === setorId))
      .sort((a, b) => (b.dataPublicacao?.getTime() ?? 0) - (a.dataPublicacao?.getTime() ?? 0) || a.id.localeCompare(b.id));
    return { data: matching.slice(skip, skip + take), total: matching.length };
  }

  async findById(id: string, status: StatusAviso) {
    const notice = this.notices.get(id);
    return notice?.status === status ? notice : null;
  }

  async categoryExists(id: string) { return this.categories.has(id); }
  async listCategories() { return [...this.categories.values()].sort((a, b) => a.nome.localeCompare(b.nome) || a.id.localeCompare(b.id)); }
  async existsOwnedPublished(id: string, setorId: string) {
    const notice = this.notices.get(id);
    return notice?.setorId === setorId && notice.status === StatusAviso.PUBLICADO;
  }

  async createPublished(data: CreatePublishedData) {
    const notice = this.makeNotice({ ...data, id: randomUUID() });
    this.notices.set(notice.id, notice);
    return notice;
  }

  async updatePublishedOwned(id: string, setorId: string, data: UpdatePublishedData) {
    this.updateCalls++;
    const notice = this.notices.get(id);
    if (!notice || notice.setorId !== setorId || notice.status !== StatusAviso.PUBLICADO) return null;
    if (data.titulo !== undefined) notice.titulo = data.titulo;
    if (data.conteudo !== undefined) notice.conteudo = data.conteudo;
    if (data.categoriaId !== undefined) {
      notice.categoriaId = data.categoriaId;
      const category = this.categories.get(data.categoriaId)!;
      notice.categoria = { id: category.id, nome: category.nome };
    }
    notice.atualizadoEm = new Date('2026-12-02T12:00:00.000Z');
    return notice;
  }

  async archivePublishedOwned(id: string, setorId: string) {
    this.archiveCalls++;
    const notice = this.notices.get(id);
    if (!notice || notice.setorId !== setorId || notice.status !== StatusAviso.PUBLICADO) return false;
    notice.status = StatusAviso.ARQUIVADO;
    notice.atualizadoEm = new Date('2026-12-02T12:00:00.000Z');
    return true;
  }
}

function setup() {
  const auth = new AuthMemory();
  const notices = new NoticeMemory();
  return { auth, notices, app: createApp(auth, notices, notices) };
}

async function bearer(user: PublicUser = staffA) {
  return `Bearer ${await new JwtTokenService().sign(user)}`;
}

const validBody = {
  titulo: 'Inscrições abertas para monitoria',
  conteudo: 'Estão abertas as inscrições para monitoria acadêmica.',
  categoriaId: CATEGORY_A,
};

describe('RF05 — publicação', () => {
  it('publica como SETOR com associação, data, Location e resposta pública', async () => {
    const { app, notices } = setup();
    const response = await request(app).post('/api/avisos')
      .set('Authorization', await bearer()).send(validBody);
    expect(response.status).toBe(201);
    expect(response.headers.location).toBe(`/api/avisos/${response.body.id}`);
    expect(response.body).toMatchObject({
      titulo: validBody.titulo, conteudo: validBody.conteudo,
      status: 'PUBLICADO', setor: { id: A }, categoria: { id: CATEGORY_A },
      autor: { id: staffA.id, nome: staffA.nome },
    });
    expect(new Date(response.body.dataPublicacao).getTime()).toBeGreaterThan(0);
    expect(notices.notices.get(response.body.id)?.setorId).toBe(A);
    expect(notices.notices.get(response.body.id)?.autorId).toBe(staffA.id);
    expect(response.text).not.toContain('segredo-hash');
    expect(response.text).not.toContain(staffA.email);
  });

  it('aparece no feed e no detalhe para ALUNO após publicação', async () => {
    const { app } = setup();
    const created = await request(app).post('/api/avisos')
      .set('Authorization', await bearer()).send(validBody);
    const studentToken = await bearer(student);
    const list = await request(app).get('/api/avisos').set('Authorization', studentToken);
    const detail = await request(app).get(`/api/avisos/${created.body.id}`).set('Authorization', studentToken);
    expect(list.status).toBe(200);
    expect(list.body.data.some((notice: { id: string }) => notice.id === created.body.id)).toBe(true);
    expect(detail.status).toBe(200);
    expect(detail.body.conteudo).toBe(validBody.conteudo);
  });

  it('rejeita ALUNO com 403 e não cria aviso', async () => {
    const { app, notices } = setup();
    const response = await request(app).post('/api/avisos')
      .set('Authorization', await bearer(student)).send(validBody);
    expect(response.status).toBe(403);
    expect(notices.notices.size).toBe(1);
  });

  it('rejeita ausência de token e token inválido/expirado', async () => {
    const { app } = setup();
    const absent = await request(app).post('/api/avisos').send(validBody);
    const invalid = await request(app).post('/api/avisos')
      .set('Authorization', 'Bearer token-invalido').send(validBody);
    const now = Math.floor(Date.now() / 1000);
    const expiredToken = await new SignJWT({ perfil: 'SETOR' })
      .setProtectedHeader({ alg: 'HS256' }).setSubject(staffA.id)
      .setIssuedAt(now - 7200).setExpirationTime(now - 3600)
      .sign(Uint8Array.from(Buffer.from(env.JWT_SECRET, 'hex')));
    const expired = await request(app).post('/api/avisos')
      .set('Authorization', `Bearer ${expiredToken}`).send(validBody);
    expect([absent.status, invalid.status, expired.status]).toEqual([401, 401, 401]);
  });

  it('retorna 403 para SETOR cujo vínculo foi perdido', async () => {
    const { app, auth } = setup();
    auth.users.get(staffA.id)!.setorId = null;
    const response = await request(app).post('/api/avisos')
      .set('Authorization', await bearer()).send(validBody);
    expect(response.status).toBe(403);
  });

  it.each([
    [{ ...validBody, titulo: '' }, 'titulo'],
    [{ ...validBody, titulo: 'abcd' }, 'titulo'],
    [{ ...validBody, titulo: 'x'.repeat(201) }, 'titulo'],
    [{ ...validBody, conteudo: '   ' }, 'conteudo'],
    [{ ...validBody, conteudo: 'curto' }, 'conteudo'],
    [{ ...validBody, conteudo: 'x'.repeat(10001) }, 'conteudo'],
    [{ titulo: validBody.titulo, categoriaId: CATEGORY_A }, 'conteudo'],
    [{ ...validBody, categoriaId: 'invalido' }, 'categoriaId'],
  ])('rejeita entrada inválida no campo %s', async (body, field) => {
    const { app, notices } = setup();
    const response = await request(app).post('/api/avisos')
      .set('Authorization', await bearer()).send(body);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
    expect(notices.notices.size).toBe(1);
  });

  it('rejeita categoria inexistente com 400 e campo identificado', async () => {
    const { app, notices } = setup();
    const response = await request(app).post('/api/avisos')
      .set('Authorization', await bearer()).send({ ...validBody, categoriaId: UNKNOWN });
    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'CATEGORY_NOT_FOUND', message: 'Categoria não encontrada', details: { field: 'categoriaId' },
    });
    expect(notices.notices.size).toBe(1);
  });

  it.each(['setorId', 'autorId', 'status', 'id', 'dataPublicacao', 'criadoEm', 'atualizadoEm'])
    ('rejeita manipulação de campo protegido %s', async (field) => {
      const { app, notices } = setup();
      const response = await request(app).post('/api/avisos')
        .set('Authorization', await bearer()).send({ ...validBody, [field]: 'valor-forjado' });
      expect(response.status).toBe(400);
      expect(notices.notices.size).toBe(1);
    });
});

describe('RF06 — edição', () => {
  it('edita título, conteúdo e categoria pelo próprio setor com resposta pública', async () => {
    const { app, notices } = setup();
    const response = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer()).send({
        titulo: 'Título editado', conteudo: 'Conteúdo editado com detalhes.', categoriaId: CATEGORY_B,
      });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      titulo: 'Título editado', conteudo: 'Conteúdo editado com detalhes.',
      categoria: { id: CATEGORY_B }, autor: { id: staffA.id }, setor: { id: A },
    });
    expect(response.body.dataPublicacao).toBe('2026-11-29T12:00:00.000Z');
    expect(response.body.atualizadoEm).toBe('2026-12-02T12:00:00.000Z');
    expect(notices.notices.get(NOTICE_ID)?.autorId).toBe(staffA.id);
    expect(response.text).not.toContain('segredo-hash');
  });

  it('aceita edição parcial e preserva campos não enviados', async () => {
    const { app } = setup();
    const response = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer()).send({ titulo: 'Título alterado' });
    expect(response.status).toBe(200);
    expect(response.body.titulo).toBe('Título alterado');
    expect(response.body.conteudo).toBe('Conteúdo original do aviso.');
    expect(response.body.categoria.id).toBe(CATEGORY_A);
  });

  it('permite edição por colega do mesmo setor, preservando o autor', async () => {
    const { app } = setup();
    const response = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer(colleagueA)).send({ titulo: 'Aviso do mesmo setor' });
    expect(response.status).toBe(200);
    expect(response.body.autor.id).toBe(staffA.id);
  });

  it('retorna dados editados no feed e detalhe', async () => {
    const { app } = setup();
    await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer()).send({ titulo: 'Novo título do aviso' });
    const token = await bearer(student);
    const list = await request(app).get('/api/avisos').set('Authorization', token);
    const detail = await request(app).get(`/api/avisos/${NOTICE_ID}`).set('Authorization', token);
    expect(list.body.data[0].titulo).toBe('Novo título do aviso');
    expect(detail.body.titulo).toBe('Novo título do aviso');
  });

  it('rejeita ALUNO e ausência de token', async () => {
    const { app } = setup();
    const studentAttempt = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer(student)).send({ titulo: 'Não permitido' });
    const anonymous = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .send({ titulo: 'Não permitido' });
    expect([studentAttempt.status, anonymous.status]).toEqual([403, 401]);
  });

  it('retorna 404 uniforme para outro setor, inexistente e arquivado', async () => {
    const { app, notices } = setup();
    const token = await bearer(staffB);
    const other = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', token).send({ titulo: 'Não permitido' });
    const missing = await request(app).patch(`/api/avisos/${UNKNOWN}`)
      .set('Authorization', await bearer()).send({ titulo: 'Novo título' });
    notices.notices.get(NOTICE_ID)!.status = StatusAviso.ARQUIVADO;
    const archived = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer()).send({ titulo: 'Não permitido' });
    expect([other.status, missing.status, archived.status]).toEqual([404, 404, 404]);
    expect(other.body.error).toEqual(missing.body.error);
    expect(archived.body.error).toEqual(missing.body.error);
    expect(notices.notices.get(NOTICE_ID)!.titulo).toBe('Aviso original');
  });

  it('rejeita UUID inválido, corpo vazio e categoria inexistente', async () => {
    const { app } = setup();
    const token = await bearer();
    const invalidId = await request(app).patch('/api/avisos/invalido')
      .set('Authorization', token).send({ titulo: 'Novo título' });
    const empty = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', token).send({});
    const category = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', token).send({ categoriaId: UNKNOWN });
    expect([invalidId.status, empty.status, category.status]).toEqual([400, 400, 400]);
    expect(empty.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'body' })]));
    expect(category.body.error.details).toEqual({ field: 'categoriaId' });
  });

  it.each(['autorId', 'setorId', 'status', 'id', 'dataPublicacao', 'criadoEm', 'atualizadoEm'])
    ('rejeita alteração de campo protegido %s', async (field) => {
      const { app, notices } = setup();
      const response = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
        .set('Authorization', await bearer()).send({ [field]: 'forjado' });
      expect(response.status).toBe(400);
      expect(notices.notices.get(NOTICE_ID)?.titulo).toBe('Aviso original');
    });

  it('mantém 404 se o aviso mudar de status entre a verificação e a escrita', async () => {
    const { app, notices } = setup();
    const original = notices.updatePublishedOwned.bind(notices);
    notices.updatePublishedOwned = async (id, setorId, data) => {
      notices.notices.get(id)!.status = StatusAviso.ARQUIVADO;
      return original(id, setorId, data);
    };
    const response = await request(app).patch(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer()).send({ titulo: 'Não deve ser salvo' });
    expect(response.status).toBe(404);
    expect(notices.notices.get(NOTICE_ID)?.titulo).toBe('Aviso original');
  });
});

describe('RF07 — arquivamento', () => {
  it('arquiva como SETOR, retorna 204 vazio e preserva setor/autor', async () => {
    const { app, notices } = setup();
    const response = await request(app).delete(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer());
    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(notices.notices.get(NOTICE_ID)?.status).toBe(StatusAviso.ARQUIVADO);
    expect(notices.notices.get(NOTICE_ID)?.setorId).toBe(A);
    expect(notices.notices.get(NOTICE_ID)?.autorId).toBe(staffA.id);
  });

  it('retira o aviso do feed e do detalhe, mas preserva o registro', async () => {
    const { app, notices } = setup();
    await request(app).delete(`/api/avisos/${NOTICE_ID}`).set('Authorization', await bearer());
    const token = await bearer(student);
    const list = await request(app).get('/api/avisos').set('Authorization', token);
    const detail = await request(app).get(`/api/avisos/${NOTICE_ID}`).set('Authorization', token);
    expect(list.body.data).toEqual([]);
    expect(detail.status).toBe(404);
    expect(notices.notices.has(NOTICE_ID)).toBe(true);
  });

  it('rejeita ALUNO, ausência de token e outro setor sem alteração', async () => {
    const { app, notices } = setup();
    const studentAttempt = await request(app).delete(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer(student));
    const anonymous = await request(app).delete(`/api/avisos/${NOTICE_ID}`);
    const other = await request(app).delete(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer(staffB));
    expect([studentAttempt.status, anonymous.status, other.status]).toEqual([403, 401, 404]);
    expect(notices.notices.get(NOTICE_ID)?.status).toBe(StatusAviso.PUBLICADO);
  });

  it('rejeita UUID inválido, aviso inexistente e segunda exclusão', async () => {
    const { app } = setup();
    const token = await bearer();
    const invalid = await request(app).delete('/api/avisos/invalido').set('Authorization', token);
    const missing = await request(app).delete(`/api/avisos/${UNKNOWN}`).set('Authorization', token);
    const first = await request(app).delete(`/api/avisos/${NOTICE_ID}`).set('Authorization', token);
    const second = await request(app).delete(`/api/avisos/${NOTICE_ID}`).set('Authorization', token);
    expect([invalid.status, missing.status, first.status, second.status]).toEqual([400, 404, 204, 404]);
    expect(missing.body.error).toEqual(second.body.error);
  });

  it('rejeita arquivamento se o status mudar antes da escrita', async () => {
    const { app, notices } = setup();
    notices.notices.get(NOTICE_ID)!.status = StatusAviso.ARQUIVADO;
    const response = await request(app).delete(`/api/avisos/${NOTICE_ID}`)
      .set('Authorization', await bearer());
    expect(response.status).toBe(404);
  });
});

describe('endpoints auxiliares', () => {
  it('lista categorias reais do repository em ordem e exige autenticação', async () => {
    const { app } = setup();
    const allowed = await request(app).get('/api/categorias').set('Authorization', await bearer(student));
    const denied = await request(app).get('/api/categorias');
    expect(allowed.status).toBe(200);
    expect(allowed.body.data).toEqual([
      { id: CATEGORY_A, nome: 'Acadêmico', descricao: 'Assuntos acadêmicos' },
      { id: CATEGORY_B, nome: 'Eventos', descricao: null },
    ]);
    expect(denied.status).toBe(401);
  });

  it('meu-setor usa setor autenticado, pagina e oculta avisos alheios', async () => {
    const { app, notices } = setup();
    const other = await notices.createPublished({
      titulo: 'Aviso do outro setor', conteudo: 'Conteúdo do outro setor.',
      categoriaId: CATEGORY_A, setorId: B, autorId: staffB.id, publishedAt: new Date(),
    });
    const response = await request(app).get('/api/avisos/meu-setor?page=1&pageSize=1')
      .set('Authorization', await bearer());
    expect(response.status).toBe(200);
    expect(response.body.pagination).toEqual({ page: 1, pageSize: 1, total: 1, totalPages: 1 });
    expect(response.body.data[0].id).toBe(NOTICE_ID);
    expect(response.body.data[0].id).not.toBe(other.id);
    expect(notices.lastListOptions?.setorId).toBe(A);
  });

  it('meu-setor rejeita ALUNO, token ausente e setorId arbitrário', async () => {
    const { app } = setup();
    const studentAttempt = await request(app).get('/api/avisos/meu-setor')
      .set('Authorization', await bearer(student));
    const anonymous = await request(app).get('/api/avisos/meu-setor');
    const arbitrary = await request(app).get(`/api/avisos/meu-setor?setorId=${B}`)
      .set('Authorization', await bearer());
    expect([studentAttempt.status, anonymous.status, arbitrary.status]).toEqual([403, 401, 400]);
  });

  it('propaga erro de persistência inesperado como 500, sem mascarar como 404', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const { app, notices } = setup();
      notices.archivePublishedOwned = async () => { throw new Error('falha-interna-do-banco'); };
      const response = await request(app).delete(`/api/avisos/${NOTICE_ID}`)
        .set('Authorization', await bearer());
      expect(response.status).toBe(500);
      expect(response.text).not.toContain('falha-interna-do-banco');
    } finally {
      log.mockRestore();
    }
  });
});
