import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Client } from 'pg';
import { expect, test } from '@playwright/test';

const password = process.env.SEED_USER_PASSWORD;
const databaseUrl = process.env.DATABASE_URL;
const evidence = resolve(import.meta.dirname, '../../docs/evidencias/frontend');

test.skip(!password || !databaseUrl, 'Configure backend/.env com seed e banco antes do teste ponta a ponta.');

test.beforeAll(async () => { await mkdir(evidence, { recursive: true }); });

test('ALUNO: login, consulta, busca, filtros, bloqueio de gestão e logout', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Entre na sua conta' })).toBeVisible();
  await page.screenshot({ path: resolve(evidence, 'login-desktop.png'), fullPage: true });
  await page.getByLabel('E-mail').fill('aluno.demo@scau.local');
  await page.getByLabel('Senha', { exact: true }).fill(password!);
  await page.getByLabel('Senha', { exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Avisos universitários' })).toBeVisible();
  await expect(page.getByText('Período de ajuste de matrícula')).toBeVisible();
  await page.screenshot({ path: resolve(evidence, 'feed-desktop.png'), fullPage: true });

  await page.getByRole('link', { name: 'Ver detalhes' }).first().click();
  await expect(page.getByText('Consulte o calendário acadêmico para verificar os prazos de ajuste.')).toBeVisible();
  await page.screenshot({ path: resolve(evidence, 'detalhe-desktop.png'), fullPage: true });
  await page.getByRole('link', { name: 'Voltar aos avisos' }).click();

  await page.getByRole('searchbox', { name: 'Pesquisar avisos' }).fill('matrícula');
  await expect(page).toHaveURL(/q=matr/);
  await expect(page.getByText('Busca: matrícula')).toBeVisible();
  await page.getByLabel('Setor').selectOption({ label: 'Coordenação de Graduação (CGRAD)' });
  await page.getByLabel('Categoria').selectOption({ label: 'Acadêmico' });
  await page.getByLabel('De', { exact: true }).fill('2026-11-29');
  await page.getByLabel('Até', { exact: true }).fill('2026-11-29');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/dataInicio=2026-11-29/);
  await expect(page.getByRole('heading', { name: '1 aviso encontrado' })).toBeVisible();
  await page.screenshot({ path: resolve(evidence, 'filtros-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page).toHaveURL(/\/avisos$/);
  await page.goto('/gerenciamento');
  await expect(page.getByRole('heading', { name: 'Acesso não autorizado' })).toBeVisible();
  await page.goto('/avisos');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('heading', { name: 'Entre na sua conta' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('SETOR: publicar, editar, cancelar e confirmar exclusão com PostgreSQL', async ({ page }) => {
  const marker = `SCAU6${Date.now().toString(36)}`;
  const createdTitle = `${marker} Comunicado temporário`;
  const editedTitle = `${marker} Comunicado atualizado`;
  let createdId: string | null = null;
  let authorId: string | null = null;
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill('setor.demo@scau.local');
    await page.getByLabel('Senha', { exact: true }).fill(password!);
    await page.getByRole('button', { name: /^Entrar/ }).click();
    await expect(page.getByRole('heading', { name: 'Avisos universitários' })).toBeVisible();
    await page.getByRole('link', { name: 'Gerenciar avisos' }).click();
    await expect(page.getByRole('heading', { name: 'Gerenciar avisos' })).toBeVisible();
    await page.screenshot({ path: resolve(evidence, 'gerenciamento-desktop.png'), fullPage: true });
    await page.getByRole('link', { name: 'Publicar novo aviso' }).click();
    await page.getByLabel(/Título/).fill(createdTitle);
    await page.getByLabel(/Conteúdo/).fill('Este é um comunicado temporário de integração ponta a ponta.');
    await page.getByLabel(/Categoria/).selectOption({ label: 'Acadêmico' });
    await page.screenshot({ path: resolve(evidence, 'publicacao-desktop.png'), fullPage: true });
    const createdResponse = page.waitForResponse((response) => response.url().endsWith('/api/avisos') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Publicar aviso' }).click();
    const post = await createdResponse;
    expect(post.status()).toBe(201);
    const created = await post.json();
    createdId = created.id as string;
    authorId = created.autor.id as string;
    await expect(page.getByText('Aviso publicado com sucesso.')).toBeVisible();
    const persisted = await client.query('SELECT status FROM avisos WHERE id = $1 AND autor_id = $2', [createdId, authorId]);
    expect(persisted.rows[0]?.status).toBe('PUBLICADO');

    await page.getByRole('link', { name: `Editar ${createdTitle}` }).click();
    await expect(page.getByRole('heading', { name: 'Editar aviso' })).toBeVisible();
    await page.getByLabel(/Título/).fill(editedTitle);
    const patchResponse = page.waitForResponse((response) => response.request().method() === 'PATCH' && response.url().includes(createdId!));
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    expect((await patchResponse).status()).toBe(200);
    await expect(page.getByText('Aviso atualizado com sucesso.')).toBeVisible();

    let deletes = 0;
    page.on('request', (request) => { if (request.method() === 'DELETE' && request.url().includes(createdId!)) deletes++; });
    await page.getByRole('button', { name: `Excluir ${editedTitle}` }).click();
    await expect(page.getByRole('dialog').getByText(new RegExp(marker))).toBeVisible();
    await page.screenshot({ path: resolve(evidence, 'exclusao-confirmacao-desktop.png'), fullPage: true });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: `Excluir ${editedTitle}` })).toBeFocused();
    expect(deletes).toBe(0);
    await page.getByRole('button', { name: `Excluir ${editedTitle}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
    expect(deletes).toBe(0);
    expect((await client.query('SELECT status FROM avisos WHERE id = $1', [createdId])).rows[0]?.status).toBe('PUBLICADO');
    await page.getByRole('button', { name: `Excluir ${editedTitle}` }).click();
    const deletedResponse = page.waitForResponse((response) => response.request().method() === 'DELETE' && response.url().includes(createdId!));
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmar exclusão' }).click();
    expect((await deletedResponse).status()).toBe(204);
    await expect(page.getByText('Aviso excluído com sucesso.')).toBeVisible();
    expect((await client.query('SELECT status FROM avisos WHERE id = $1', [createdId])).rows[0]?.status).toBe('ARQUIVADO');
    await page.goto(`/avisos?q=${marker}`);
    await expect(page.getByRole('heading', { name: 'Nenhum aviso encontrado' })).toBeVisible();
  } finally {
    if (createdId && authorId) {
      const removed = await client.query('DELETE FROM avisos WHERE id = $1 AND autor_id = $2 AND titulo LIKE $3',
        [createdId, authorId, `${marker}%`]);
      expect(removed.rowCount).toBe(1);
    }
    await client.end();
  }
});

test('responsividade: conteúdo e navegação disponíveis em 360, 390, 768, 1024 e 1440 px', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('aluno.demo@scau.local');
  await page.getByLabel('Senha', { exact: true }).fill(password!);
  await page.getByRole('button', { name: /^Entrar/ }).click();
  await expect(page.getByRole('heading', { name: 'Avisos universitários' })).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Avisos universitários' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `rolagem horizontal em ${width}px`).toBeLessThanOrEqual(1);
    if (width <= 390) {
      await page.getByRole('button', { name: 'Abrir menu' }).click();
      await expect(page.locator('aside[aria-label="Navegação principal"]')).toBeVisible();
      await page.getByRole('button', { name: 'Fechar menu' }).last().click();
      await expect(page.locator('aside[aria-label="Navegação principal"]')).not.toHaveClass(/sidebar-open/);
      if (width === 390) await page.screenshot({ path: resolve(evidence, 'feed-mobile-390.png'), fullPage: true });
    }
  }
});
