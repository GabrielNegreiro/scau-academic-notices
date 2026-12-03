import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { config } from 'dotenv';
import pg from 'pg';

config({ path: '.env', quiet: true });
if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL localmente.');
const name = `scau_61_validation_${randomBytes(5).toString('hex')}`;
const url = new URL(process.env.DATABASE_URL);
const validationUrl = new URL(url);
validationUrl.pathname = `/${name}`;
const admin = new pg.Client({ connectionString: url.toString() });
await admin.connect();
let created = false;
try {
  await admin.query(`CREATE DATABASE "${name}"`);
  created = true;
  const result = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    cwd: process.cwd(), env: { ...process.env, DATABASE_URL: validationUrl.toString() }, encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(`Migration falhou no banco isolado: ${result.stderr || result.stdout}`);
  const isolated = new pg.Client({ connectionString: validationUrl.toString() });
  await isolated.connect();
  try {
    const rows = await isolated.query("SELECT (SELECT count(*)::int FROM usuarios) AS usuarios, (SELECT count(*)::int FROM setores) AS setores, (SELECT count(*)::int FROM avisos) AS avisos, (SELECT count(*)::int FROM categorias) AS categorias");
    assert.deepEqual(rows.rows[0], { usuarios: 0, setores: 0, avisos: 0, categorias: 0 });
    const enumRows = await isolated.query("SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid=pg_type.oid WHERE typname='PerfilUsuario'");
    assert.ok(enumRows.rows.some((row) => row.enumlabel === 'ADMIN'));
    console.log('Migration inicial e aditiva aprovadas em banco novo isolado.');
  } finally { await isolated.end(); }
} finally {
  if (created) await admin.query(`DROP DATABASE "${name}"`);
  await admin.end();
}
