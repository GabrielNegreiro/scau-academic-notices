import { hash } from 'bcryptjs';
import express from 'express';
import { jwtVerify, SignJWT } from 'jose';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { PerfilUsuario } from '../src/generated/prisma/client.js';
import { authenticate } from '../src/middlewares/authenticate.js';
import { authorize } from '../src/middlewares/authorize.js';
import { errorHandler } from '../src/middlewares/error-handler.js';
import type { AuthRepository, UserWithPassword } from '../src/modules/auth/auth.repository.js';
import { JwtTokenService } from '../src/shared/auth/jwt-token.js';

const ALUNO_ID = '55555555-5555-4555-8555-555555555555';
const SETOR_ID = '11111111-1111-4111-8111-111111111111';
const AGENTE_ID = '66666666-6666-4666-8666-666666666666';
const TEST_PASSWORD = 'senha-de-teste-forte';

class MemoryAuthRepository implements AuthRepository {
  readonly users = new Map<string, UserWithPassword>();

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<UserWithPassword | null> {
    return this.users.get(id) ?? null;
  }
}

let senhaHash: string;

beforeAll(async () => {
  senhaHash = await hash(TEST_PASSWORD, 4);
});

function createRepository(): MemoryAuthRepository {
  const repository = new MemoryAuthRepository();
  repository.users.set(ALUNO_ID, {
    id: ALUNO_ID,
    nome: 'Aluno de Teste',
    email: 'aluno@scau.local',
    perfil: PerfilUsuario.ALUNO,
    setorId: null,
    senhaHash,
  });
  repository.users.set(AGENTE_ID, {
    id: AGENTE_ID,
    nome: 'Agente de Teste',
    email: 'setor@scau.local',
    perfil: PerfilUsuario.SETOR,
    setorId: SETOR_ID,
    senhaHash,
  });
  return repository;
}

async function login(repository: AuthRepository, email = 'aluno@scau.local') {
  return request(createApp(repository))
    .post('/api/auth/login')
    .send({ email, senha: TEST_PASSWORD });
}

describe('RF01 — login', () => {
  it('autentica ALUNO, assina HS256 e retorna apenas dados públicos', async () => {
    const response = await login(createRepository());
    expect(response.status).toBe(200);
    expect(response.body.tokenType).toBe('Bearer');
    expect(response.body.expiresIn).toBe(3600);
    expect(response.body.usuario).toEqual({
      id: ALUNO_ID,
      nome: 'Aluno de Teste',
      email: 'aluno@scau.local',
      perfil: 'ALUNO',
      setorId: null,
    });
    expect(response.text).not.toContain('senhaHash');
    expect(response.text).not.toContain(TEST_PASSWORD);

    const key = Uint8Array.from(Buffer.from(env.JWT_SECRET, 'hex'));
    const { payload, protectedHeader } = await jwtVerify(response.body.accessToken, key, {
      algorithms: ['HS256'],
    });
    expect(protectedHeader.alg).toBe('HS256');
    expect(payload.sub).toBe(ALUNO_ID);
    expect(payload.perfil).toBe('ALUNO');
    expect(payload.iat).toEqual(expect.any(Number));
    expect(payload.exp! - payload.iat!).toBe(3600);
    expect(payload).not.toHaveProperty('senhaHash');
    expect(payload).not.toHaveProperty('email');
  });

  it('autentica SETOR com vínculo institucional', async () => {
    const response = await login(createRepository(), 'setor@scau.local');
    expect(response.status).toBe(200);
    expect(response.body.usuario.perfil).toBe('SETOR');
    expect(response.body.usuario.setorId).toBe(SETOR_ID);
    expect(response.text).not.toContain('senhaHash');
  });

  it('rejeita senha incorreta com resposta genérica e sem token', async () => {
    const response = await request(createApp(createRepository()))
      .post('/api/auth/login')
      .send({ email: 'aluno@scau.local', senha: 'incorreta' });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.' },
    });
    expect(response.text).not.toContain('accessToken');
  });

  it('rejeita usuário inexistente com a mesma mensagem', async () => {
    const response = await request(createApp(createRepository()))
      .post('/api/auth/login')
      .send({ email: 'desconhecido@scau.local', senha: TEST_PASSWORD });
    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail ou senha inválidos.',
    });
  });

  it.each([
    { email: 'invalido', senha: TEST_PASSWORD },
    { email: 'aluno@scau.local' },
    { email: 'aluno@scau.local', senha: 123 },
  ])('responde 400 para entrada inválida %#', async (body) => {
    const response = await request(createApp(createRepository()))
      .post('/api/auth/login').send(body);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: expect.any(String), message: expect.any(String) }),
    ]));
    expect(response.text).not.toContain(TEST_PASSWORD);
  });

  it('responde 400 para JSON malformado', async () => {
    const response = await request(createApp(createRepository()))
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'JSON da requisição inválido',
    });
  });

  it('rejeita usuário SETOR sem vínculo institucional', async () => {
    const repository = createRepository();
    repository.users.get(AGENTE_ID)!.setorId = null;
    const response = await login(repository, 'setor@scau.local');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('RF01 — identidade e JWT', () => {
  it('retorna os dados atuais em /me, sem hash', async () => {
    const repository = createRepository();
    const signed = await login(repository);
    repository.users.get(ALUNO_ID)!.nome = 'Nome Atualizado';
    const response = await request(createApp(repository))
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signed.body.accessToken}`);
    expect(response.status).toBe(200);
    expect(response.body.nome).toBe('Nome Atualizado');
    expect(response.body).not.toHaveProperty('senhaHash');
    expect(response.text).not.toContain(TEST_PASSWORD);
  });

  it('rejeita ausência de token', async () => {
    const response = await request(createApp(createRepository())).get('/api/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it.each(['Basic abc', 'Bearer', 'Bearer token extra', 'bearer abc'])
    ('rejeita cabeçalho fora do formato Bearer (%s)', async (authorization) => {
      const response = await request(createApp(createRepository()))
        .get('/api/auth/me').set('Authorization', authorization);
      expect(response.status).toBe(401);
    });

  it('rejeita token com assinatura inválida', async () => {
    const forged = await new SignJWT({ perfil: 'ALUNO' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(ALUNO_ID)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(Uint8Array.from(Buffer.from('ab'.repeat(32), 'hex')));
    const response = await request(createApp(createRepository()))
      .get('/api/auth/me').set('Authorization', `Bearer ${forged}`);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
    expect(response.text).not.toContain('signature');
  });

  it('rejeita token expirado', async () => {
    const now = Math.floor(Date.now() / 1000);
    const expired = await new SignJWT({ perfil: 'ALUNO' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(ALUNO_ID)
      .setIssuedAt(now - 7200)
      .setExpirationTime(now - 3600)
      .sign(Uint8Array.from(Buffer.from(env.JWT_SECRET, 'hex')));
    const response = await request(createApp(createRepository()))
      .get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejeita token de usuário removido', async () => {
    const repository = createRepository();
    const signed = await login(repository);
    repository.users.delete(ALUNO_ID);
    const response = await request(createApp(repository))
      .get('/api/auth/me').set('Authorization', `Bearer ${signed.body.accessToken}`);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejeita token após mudança de perfil', async () => {
    const repository = createRepository();
    const signed = await login(repository);
    repository.users.get(ALUNO_ID)!.perfil = PerfilUsuario.SETOR;
    repository.users.get(ALUNO_ID)!.setorId = SETOR_ID;
    const response = await request(createApp(repository))
      .get('/api/auth/me').set('Authorization', `Bearer ${signed.body.accessToken}`);
    expect(response.status).toBe(401);
  });
});

describe('RF01 — autorização reutilizável', () => {
  function protectedApp(repository: AuthRepository) {
    const app = express();
    app.get('/setor', authenticate(repository, new JwtTokenService()), authorize('SETOR'),
      (request, response) => response.status(200).json({ setorId: request.authUser!.setorId }));
    app.use(errorHandler);
    return app;
  }

  it('retorna 403 para ALUNO e 200 para SETOR com setor atual', async () => {
    const repository = createRepository();
    const student = await login(repository);
    const denied = await request(protectedApp(repository))
      .get('/setor').set('Authorization', `Bearer ${student.body.accessToken}`);
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe('FORBIDDEN');

    const staff = await login(repository, 'setor@scau.local');
    const allowed = await request(protectedApp(repository))
      .get('/setor').set('Authorization', `Bearer ${staff.body.accessToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body).toEqual({ setorId: SETOR_ID });
  });

  it('retorna 401 se authorize for usado sem autenticação', async () => {
    const app = express();
    app.get('/setor', authorize('SETOR'), (_request, response) => response.sendStatus(204));
    app.use(errorHandler);
    const response = await request(app).get('/setor');
    expect(response.status).toBe(401);
  });
});
