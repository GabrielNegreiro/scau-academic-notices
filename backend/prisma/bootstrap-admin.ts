import { hash } from 'bcryptjs';
import { z } from 'zod';
import 'dotenv/config';
import { Prisma } from '../src/generated/prisma/client.js';
import { prisma } from '../src/shared/database/prisma.js';
import { emailSchema, personNameSchema, temporaryPasswordSchema } from '../src/modules/auth/account.schema.js';

const adminEnvSchema = z.object({
  ADMIN_NAME: personNameSchema,
  ADMIN_EMAIL: emailSchema,
  ADMIN_PASSWORD: temporaryPasswordSchema,
});

async function main() {
  const parsed = adminEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error('Configure ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD fortes no ambiente local.');
  }
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;
  const existing = await prisma.usuario.findFirst({
    where: { email: { equals: ADMIN_EMAIL, mode: 'insensitive' } },
    select: { perfil: true },
  });
  if (existing) {
    if (existing.perfil !== 'ADMIN') throw new Error('E-mail já pertence a uma conta sem perfil ADMIN.');
    console.log('Administrador inicial já existe; credenciais preservadas.');
    return;
  }
  try {
    await prisma.usuario.create({
      data: { nome: ADMIN_NAME, email: ADMIN_EMAIL, senhaHash: await hash(ADMIN_PASSWORD, 12),
        perfil: 'ADMIN', ativo: true, deveAlterarSenha: false }, select: { id: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const raced = await prisma.usuario.findFirst({ where: { email: { equals: ADMIN_EMAIL, mode: 'insensitive' } },
        select: { perfil: true } });
      if (raced?.perfil === 'ADMIN') {
        console.log('Administrador inicial já existe; credenciais preservadas.');
        return;
      }
      throw new Error('E-mail já pertence a outra conta.');
    }
    throw error;
  }
  console.log('Administrador inicial criado com sucesso.');
}

main().catch((error: unknown) => {
  console.error('Bootstrap administrativo falhou:', error instanceof Error ? error.message : 'Erro desconhecido');
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
