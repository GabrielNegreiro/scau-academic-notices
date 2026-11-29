import { SignJWT } from 'jose';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { PerfilUsuario, StatusAviso } from '../src/generated/prisma/client.js';
import type { AuthRepository } from '../src/modules/auth/auth.repository.js';
import type { AvisosRepository } from '../src/modules/avisos/avisos.repository.js';
import type { AvisoDetailRecord } from '../src/modules/avisos/avisos.types.js';
import { JwtTokenService } from '../src/shared/auth/jwt-token.js';
import type { PublicUser } from '../src/shared/auth/user-identity.js';

const ALUNO_ID = '55555555-5555-4555-8555-555555555555';
const AGENTE_ID = '66666666-6666-4666-8666-666666666666';
const SETOR_ID = '11111111-1111-4111-8111-111111111111';
const avisosIds = {
  antigo: '00000000-0000-4000-8000-000000000001',
  empateA: '00000000-0000-4000-8000-000000000002',
  empateB: '00000000-0000-4000-8000-000000000003',
  semData: '00000000-0000-4000-8000-000000000004',
  rascunho: '00000000-0000-4000-8000-000000000005',
  arquivado: '00000000-0000-4000-8000-000000000006',
  inexistente: '00000000-0000-4000-8000-000000000099',
} as const;

const aluno: PublicUser = {
  id: ALUNO_ID, nome: 'Aluno', email: 'aluno@scau.local',
  perfil: PerfilUsuario.ALUNO, setorId: null,
};
const setor: PublicUser = {
  id: AGENTE_ID, nome: 'Agente', email: 'setor@scau.local',
  perfil: PerfilUsuario.SETOR, setorId: SETOR_ID,
};

class MemoryAuthRepository implements AuthRepository {
  async findByEmail(): Promise<null> { return null; }
  async findById(id: string): Promise<PublicUser | null> {
    return [aluno, setor].find((user) => user.id === id) ?? null;
  }
}

function fixture(id: string, status: StatusAviso, date: string | null): AvisoDetailRecord {
  const author = {
    id: AGENTE_ID,
    nome: 'Agente',
    email: 'privado@scau.local',
    senhaHash: 'hash-que-nao-pode-sair',
  };
  return {
    id,
    titulo: `Aviso ${id.slice(-2)}`,
    conteudo: 'Texto integral com detalhes para consulta.',
    status,
    dataPublicacao: date ? new Date(date) : null,
    criadoEm: new Date('2026-11-27T10:00:00.000Z'),
    atualizadoEm: new Date('2026-11-28T11:00:00.000Z'),
    setor: { id: SETOR_ID, nome: 'Coordenação', sigla: 'CGRAD' },
    categoria: { id: '33333333-3333-4333-8333-333333333333', nome: 'Acadêmico' },
    autor: author,
  };
}

class MemoryAvisosRepository implements AvisosRepository {
  readonly records: AvisoDetailRecord[];
  lastListOptions?: { status: StatusAviso; skip: number; take: number };
  lastDetailStatus?: StatusAviso;

  constructor(records: AvisoDetailRecord[] = allRecords()) {
    this.records = records;
  }

  async list(options: { status: StatusAviso; skip: number; take: number }) {
    this.lastListOptions = options;
    const published = this.records
      .filter((record) => record.status === options.status)
      .sort((a, b) => {
        if (a.dataPublicacao === null) return b.dataPublicacao === null ? a.id.localeCompare(b.id) : 1;
        if (b.dataPublicacao === null) return -1;
        const newestFirst = b.dataPublicacao.getTime() - a.dataPublicacao.getTime();
        return newestFirst || a.id.localeCompare(b.id);
      });
    return { data: published.slice(options.skip, options.skip + options.take), total: published.length };
  }

  async findById(id: string, status: StatusAviso) {
    this.lastDetailStatus = status;
    return this.records.find((record) => record.id === id && record.status === status) ?? null;
  }
}

function allRecords(): AvisoDetailRecord[] {
  return [
    fixture(avisosIds.antigo, StatusAviso.PUBLICADO, '2026-11-27T12:00:00.000Z'),
    fixture(avisosIds.empateB, StatusAviso.PUBLICADO, '2026-11-29T12:00:00.000Z'),
    fixture(avisosIds.empateA, StatusAviso.PUBLICADO, '2026-11-29T12:00:00.000Z'),
    fixture(avisosIds.semData, StatusAviso.PUBLICADO, null),
    fixture(avisosIds.rascunho, StatusAviso.RASCUNHO, '2026-12-01T12:00:00.000Z'),
    fixture(avisosIds.arquivado, StatusAviso.ARQUIVADO, '2026-12-02T12:00:00.000Z'),
  ];
}

async function bearer(user: PublicUser = aluno) {
  return `Bearer ${await new JwtTokenService().sign(user)}`;
}

describe('RF02 — GET /api/avisos', () => {
  it('lista somente publicados para ALUNO com campos públicos e valores padrão', async () => {
    const repository = new MemoryAvisosRepository();
    const response = await request(createApp(new MemoryAuthRepository(), repository))
      .get('/api/avisos').set('Authorization', await bearer());
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(4);
    expect(response.body.pagination).toEqual({ page: 1, pageSize: 20, total: 4, totalPages: 1 });
    expect(repository.lastListOptions).toEqual({ status: StatusAviso.PUBLICADO, skip: 0, take: 20 });
    expect(response.body.data[0]).toEqual({
      id: avisosIds.empateA,
      titulo: `Aviso ${avisosIds.empateA.slice(-2)}`,
      resumo: 'Texto integral com detalhes para consulta.',
      status: 'PUBLICADO',
      dataPublicacao: '2026-11-29T12:00:00.000Z',
      setor: { id: SETOR_ID, nome: 'Coordenação', sigla: 'CGRAD' },
      categoria: { id: '33333333-3333-4333-8333-333333333333', nome: 'Acadêmico' },
    });
    expect(response.text).not.toContain('hash-que-nao-pode-sair');
    expect(response.text).not.toContain('privado@scau.local');
    expect(response.text).not.toContain('conteudo');
  });

  it('permite consultar como SETOR e mantém apenas avisos publicados', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get('/api/avisos').set('Authorization', await bearer(setor));
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(4);
    expect(response.body.data.every((item: { status: string }) => item.status === 'PUBLICADO')).toBe(true);
  });

  it('ordena datas decrescentes, empates por ID e datas nulas ao final', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get('/api/avisos').set('Authorization', await bearer());
    expect(response.body.data.map((item: { id: string }) => item.id)).toEqual([
      avisosIds.empateA, avisosIds.empateB, avisosIds.antigo, avisosIds.semData,
    ]);
    expect(response.body.data[3].dataPublicacao).toBeNull();
  });

  it('pagina no repositório e retorna total e metadados coerentes', async () => {
    const repository = new MemoryAvisosRepository();
    const response = await request(createApp(new MemoryAuthRepository(), repository))
      .get('/api/avisos?page=2&pageSize=2').set('Authorization', await bearer());
    expect(response.status).toBe(200);
    expect(repository.lastListOptions).toEqual({ status: StatusAviso.PUBLICADO, skip: 2, take: 2 });
    expect(response.body.pagination).toEqual({ page: 2, pageSize: 2, total: 4, totalPages: 2 });
    expect(response.body.data.map((item: { id: string }) => item.id)).toEqual([
      avisosIds.antigo, avisosIds.semData,
    ]);
  });

  it('aceita pageSize 100 e retorna página além do fim como coleção vazia', async () => {
    const app = createApp(new MemoryAuthRepository(), new MemoryAvisosRepository());
    const token = await bearer();
    const max = await request(app).get('/api/avisos?pageSize=100').set('Authorization', token);
    expect(max.status).toBe(200);
    expect(max.body.pagination.pageSize).toBe(100);

    const beyond = await request(app).get('/api/avisos?page=3&pageSize=2').set('Authorization', token);
    expect(beyond.status).toBe(200);
    expect(beyond.body).toEqual({
      data: [], pagination: { page: 3, pageSize: 2, total: 4, totalPages: 2 },
    });
  });

  it('rejeita parâmetros de paginação duplicados', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get('/api/avisos?page=1&page=2').set('Authorization', await bearer());
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it.each([
    'page=0', 'page=-1', 'page=abc', 'page=1.5', 'page=1e2',
    'page=999999999999999999999', 'page=2147483649',
    'pageSize=0', 'pageSize=-1', 'pageSize=abc', 'pageSize=101',
    'setorId=qualquer',
  ])('rejeita parâmetros inválidos: %s', async (query) => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get(`/api/avisos?${query}`).set('Authorization', await bearer());
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('retorna coleção vazia com total zero', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository([])))
      .get('/api/avisos').set('Authorization', await bearer());
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 } });
  });

  it('exige autenticação', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get('/api/avisos');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('gera resumo previsível de conteúdo longo sem modificar o registro', async () => {
    const record = fixture(avisosIds.empateA, StatusAviso.PUBLICADO, '2026-11-29T12:00:00.000Z');
    record.conteudo = `  ${'á '.repeat(85)}\n detalhes finais`;
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository([record])))
      .get('/api/avisos').set('Authorization', await bearer());
    expect(response.status).toBe(200);
    expect(Array.from(response.body.data[0].resumo).length).toBe(161);
    expect(response.body.data[0].resumo.endsWith('…')).toBe(true);
    expect(record.conteudo).toContain('\n');
  });
});

describe('RF03 — GET /api/avisos/:id', () => {
  it('retorna o aviso publicado com conteúdo integral e autor público', async () => {
    const repository = new MemoryAvisosRepository();
    const response = await request(createApp(new MemoryAuthRepository(), repository))
      .get(`/api/avisos/${avisosIds.empateA}`).set('Authorization', await bearer());
    expect(response.status).toBe(200);
    expect(repository.lastDetailStatus).toBe(StatusAviso.PUBLICADO);
    expect(response.body).toEqual({
      id: avisosIds.empateA,
      titulo: `Aviso ${avisosIds.empateA.slice(-2)}`,
      conteudo: 'Texto integral com detalhes para consulta.',
      status: 'PUBLICADO',
      dataPublicacao: '2026-11-29T12:00:00.000Z',
      criadoEm: '2026-11-27T10:00:00.000Z',
      atualizadoEm: '2026-11-28T11:00:00.000Z',
      setor: { id: SETOR_ID, nome: 'Coordenação', sigla: 'CGRAD' },
      categoria: { id: '33333333-3333-4333-8333-333333333333', nome: 'Acadêmico' },
      autor: { id: AGENTE_ID, nome: 'Agente' },
    });
    expect(response.text).not.toContain('hash-que-nao-pode-sair');
    expect(response.text).not.toContain('privado@scau.local');
  });

  it('permite detalhes também ao usuário SETOR', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get(`/api/avisos/${avisosIds.antigo}`).set('Authorization', await bearer(setor));
    expect(response.status).toBe(200);
  });

  it('retorna 404 para UUID inexistente', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get(`/api/avisos/${avisosIds.inexistente}`).set('Authorization', await bearer());
    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({ code: 'AVISO_NOT_FOUND', message: 'Aviso não encontrado' });
  });

  it('retorna 400 para ID malformado', async () => {
    const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
      .get('/api/avisos/abc').set('Authorization', await bearer());
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it.each([avisosIds.rascunho, avisosIds.arquivado])
    ('oculta aviso não publicado: %s', async (id) => {
      const response = await request(createApp(new MemoryAuthRepository(), new MemoryAvisosRepository()))
        .get(`/api/avisos/${id}`).set('Authorization', await bearer());
      expect(response.status).toBe(404);
      expect(response.body.error).toEqual({ code: 'AVISO_NOT_FOUND', message: 'Aviso não encontrado' });
      expect(response.text).not.toContain('Texto integral');
    });

  it('rejeita token inválido e token expirado', async () => {
    const app = createApp(new MemoryAuthRepository(), new MemoryAvisosRepository());
    const invalid = await request(app)
      .get(`/api/avisos/${avisosIds.empateA}`).set('Authorization', 'Bearer token-invalido');
    expect(invalid.status).toBe(401);

    const now = Math.floor(Date.now() / 1000);
    const expiredToken = await new SignJWT({ perfil: 'ALUNO' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(ALUNO_ID)
      .setIssuedAt(now - 7200)
      .setExpirationTime(now - 3600)
      .sign(Uint8Array.from(Buffer.from(env.JWT_SECRET, 'hex')));
    const expired = await request(app)
      .get(`/api/avisos/${avisosIds.empateA}`).set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe('INVALID_TOKEN');
  });

  it('não expõe erros internos do repository', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const repository = new MemoryAvisosRepository();
      repository.findById = async () => { throw new Error('detalhes-internos-do-banco'); };
      const response = await request(createApp(new MemoryAuthRepository(), repository))
        .get(`/api/avisos/${avisosIds.empateA}`).set('Authorization', await bearer());
      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.text).not.toContain('detalhes-internos-do-banco');
    } finally {
      log.mockRestore();
    }
  });
});
