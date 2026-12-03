import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { config } from 'dotenv';
import pg from 'pg';

config({ path: '.env', quiet: true });
const base = `http://localhost:${process.env.PORT || 3333}/api`;
const marker = `SCAU61${Date.now().toString(36)}`;
const email = `${marker.toLowerCase()}@example.com`;
const responsibleEmail = `${marker.toLowerCase()}.setor@example.com`;
const studentPassword = `${randomBytes(12).toString('hex')}Aa1!`;
const temporaryPassword = `${randomBytes(12).toString('hex')}Aa1!`;
const newPassword = `${randomBytes(12).toString('hex')}Bb2@`;
const resetPassword = `${randomBytes(12).toString('hex')}Cc3#`;
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
let studentId: string | undefined;
let sectorId: string | undefined;
let responsibleId: string | undefined;
let noticeId: string | undefined;

async function request(path: string, method = 'GET', body?: object, token?: string) {
  const response = await fetch(base + path, { method, headers: {
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const payload = response.status === 204 ? null : await response.json();
  return { status: response.status, payload };
}
function token(value: { payload: any }) { return value.payload.accessToken as string; }

await client.connect();
try {
  const registered = await request('/auth/register', 'POST', { nome: `Aluno ${marker}`, email: email.toUpperCase(), senha: studentPassword });
  assert.equal(registered.status, 201);
  assert.equal(registered.payload.perfil, 'ALUNO');
  assert.equal(registered.payload.email, email);
  assert.equal('senhaHash' in registered.payload, false);
  studentId = registered.payload.id;
  assert.equal((await request('/auth/register', 'POST', { nome: `Aluno ${marker}`, email, senha: studentPassword })).status, 409);
  assert.equal((await request('/auth/register', 'POST', { nome: 'Invasor', email: `${marker}@example.com`, senha: studentPassword, perfil: 'ADMIN' })).status, 400);
  const studentLogin = await request('/auth/login', 'POST', { email, senha: studentPassword });
  assert.equal(studentLogin.status, 200);
  const studentToken = token(studentLogin);

  const adminLogin = await request('/auth/login', 'POST', { email: process.env.ADMIN_EMAIL, senha: process.env.ADMIN_PASSWORD });
  assert.equal(adminLogin.status, 200);
  const adminToken = token(adminLogin);
  assert.equal(adminLogin.payload.usuario.perfil, 'ADMIN');
  assert.equal((await request('/avisos', 'GET', undefined, adminToken)).status, 200);
  assert.equal((await request('/avisos/meu-setor', 'GET', undefined, adminToken)).status, 403);
  assert.equal((await request('/admin/dashboard', 'GET', undefined, studentToken)).status, 403);
  const dashboard = await request('/admin/dashboard', 'GET', undefined, adminToken);
  assert.equal(dashboard.status, 200);
  assert.ok(dashboard.payload.alunos >= 1);

  const sector = await request('/admin/setores', 'POST', { nome: `Setor ${marker}`, sigla: marker.slice(-12).toUpperCase() }, adminToken);
  assert.equal(sector.status, 201);
  sectorId = sector.payload.id;
  assert.equal((await request('/admin/setores', 'POST', { nome: 'Duplicado', sigla: sector.payload.sigla }, adminToken)).status, 409);
  assert.equal((await request('/admin/setores/options', 'GET', undefined, adminToken)).payload.some((row: any) => row.id === sectorId), true);
  const edited = await request(`/admin/setores/${sectorId}`, 'PATCH', { nome: `Setor atualizado ${marker}` }, adminToken);
  assert.equal(edited.status, 200);

  const responsible = await request('/admin/responsaveis', 'POST', { nome: `Responsável ${marker}`, email: responsibleEmail,
    senhaTemporaria: temporaryPassword, setorId: sectorId }, adminToken);
  assert.equal(responsible.status, 201);
  responsibleId = responsible.payload.id;
  assert.equal(responsible.payload.perfil, 'SETOR');
  assert.equal(responsible.payload.deveAlterarSenha, true);
  assert.equal('senhaHash' in responsible.payload, false);
  assert.equal((await request('/admin/responsaveis', 'POST', { nome: 'Outro Responsável', email: `${marker}.outro@example.com`,
    senhaTemporaria: temporaryPassword, setorId: sectorId, perfil: 'ADMIN' }, adminToken)).status, 400);
  const pending = await request('/auth/login', 'POST', { email: responsibleEmail, senha: temporaryPassword });
  assert.equal(pending.status, 200);
  assert.equal((await request('/avisos', 'GET', undefined, token(pending))).status, 403);
  assert.equal((await request('/auth/change-password', 'POST', { senhaAtual: temporaryPassword, novaSenha: newPassword }, token(pending))).status, 204);
  assert.equal((await request('/auth/me', 'GET', undefined, token(pending))).status, 401);
  const activeLogin = await request('/auth/login', 'POST', { email: responsibleEmail, senha: newPassword });
  assert.equal(activeLogin.status, 200);
  let responsibleToken = token(activeLogin);

  const notice = await request('/avisos', 'POST', { titulo: `Aviso ${marker}`, conteudo: `Comunicado de integração ${marker}`,
    categoriaId: '33333333-3333-4333-8333-333333333333' }, responsibleToken);
  assert.equal(notice.status, 201);
  noticeId = notice.payload.id;
  assert.equal(notice.payload.setor.id, sectorId);
  assert.equal((await request('/avisos', 'POST', { titulo: 'Teste indevido', conteudo: 'Conteúdo não autorizado',
    categoriaId: '33333333-3333-4333-8333-333333333333' }, adminToken)).status, 403);
  assert.equal((await request(`/avisos/${noticeId}`, 'GET', undefined, studentToken)).status, 200);

  const users = await request(`/admin/usuarios?q=${marker}&perfil=SETOR&page=1`, 'GET', undefined, adminToken);
  assert.equal(users.status, 200);
  assert.equal(users.payload.pagination.total, 1);
  assert.equal(users.payload.data[0].id, responsibleId);
  assert.equal('senhaHash' in users.payload.data[0], false);
  assert.equal((await request(`/admin/usuarios/${responsibleId}/status`, 'PATCH', { ativo: false }, adminToken)).status, 200);
  assert.equal((await request('/auth/me', 'GET', undefined, responsibleToken)).status, 401);
  assert.equal((await request('/auth/login', 'POST', { email: responsibleEmail, senha: newPassword })).status, 401);
  assert.equal((await request(`/admin/usuarios/${responsibleId}/status`, 'PATCH', { ativo: true }, adminToken)).status, 200);
  assert.equal((await request('/auth/me', 'GET', undefined, responsibleToken)).status, 401);
  responsibleToken = token(await request('/auth/login', 'POST', { email: responsibleEmail, senha: newPassword }));

  assert.equal((await request(`/admin/setores/${sectorId}/status`, 'PATCH', { ativo: false }, adminToken)).status, 200);
  assert.equal((await request('/admin/responsaveis', 'POST', { nome: 'Outro Responsável', email: `${marker}.outro@example.com`,
    senhaTemporaria: temporaryPassword, setorId: sectorId }, adminToken)).status, 409);
  assert.equal((await request('/auth/me', 'GET', undefined, responsibleToken)).status, 401);
  assert.equal((await request('/auth/login', 'POST', { email: responsibleEmail, senha: newPassword })).status, 401);
  assert.equal((await request(`/avisos/${noticeId}`, 'GET', undefined, studentToken)).status, 200);
  assert.equal((await request(`/admin/usuarios/${responsibleId}/status`, 'PATCH', { ativo: false }, adminToken)).status, 200);
  assert.equal((await request(`/admin/usuarios/${responsibleId}/status`, 'PATCH', { ativo: true }, adminToken)).status, 409);
  assert.equal((await request(`/admin/setores/${sectorId}/status`, 'PATCH', { ativo: true }, adminToken)).status, 200);
  assert.equal((await request(`/admin/usuarios/${responsibleId}/status`, 'PATCH', { ativo: true }, adminToken)).status, 200);
  responsibleToken = token(await request('/auth/login', 'POST', { email: responsibleEmail, senha: newPassword }));

  assert.equal((await request(`/admin/responsaveis/${responsibleId}/reset-password`, 'POST', { senhaTemporaria: resetPassword }, adminToken)).status, 204);
  assert.equal((await request('/auth/me', 'GET', undefined, responsibleToken)).status, 401);
  const afterReset = await request('/auth/login', 'POST', { email: responsibleEmail, senha: resetPassword });
  assert.equal(afterReset.status, 200);
  assert.equal(afterReset.payload.usuario.deveAlterarSenha, true);
  const persisted = await client.query('SELECT perfil, ativo, deve_alterar_senha FROM usuarios WHERE id=$1', [responsibleId]);
  assert.deepEqual(persisted.rows[0], { perfil: 'SETOR', ativo: true, deve_alterar_senha: true });
  console.log('Fluxo real aprovado: cadastro, administração, senha, permissões, aviso e sessões.');
} finally {
  if (noticeId) await client.query('DELETE FROM avisos WHERE id=$1 AND titulo LIKE $2', [noticeId, `%${marker}%`]);
  if (responsibleId) await client.query('DELETE FROM usuarios WHERE id=$1 AND email=$2', [responsibleId, responsibleEmail]);
  if (studentId) await client.query('DELETE FROM usuarios WHERE id=$1 AND email=$2', [studentId, email]);
  if (sectorId) await client.query('DELETE FROM setores WHERE id=$1 AND nome LIKE $2', [sectorId, `%${marker}%`]);
  await client.end();
}
