import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import 'dotenv/config';
import {
  PerfilUsuario,
  PrismaClient,
  StatusAviso,
} from '../src/generated/prisma/client.js';

const databaseUrl = z
  .string()
  .min(1, 'DATABASE_URL é obrigatória para o seed')
  .parse(process.env.DATABASE_URL);
const adapter = new PrismaPg({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 5_000,
});
const prisma = new PrismaClient({ adapter });

const seedEnvSchema = z.object({
  SEED_USER_PASSWORD: z
    .string()
    .min(12, 'SEED_USER_PASSWORD deve possuir pelo menos 12 caracteres'),
});

async function main() {
  const { SEED_USER_PASSWORD } = seedEnvSchema.parse(process.env);
  const senhaHash = await hash(SEED_USER_PASSWORD, 12);

  const graduacao = await prisma.setor.upsert({
    where: { sigla: 'CGRAD' },
    update: {
      nome: 'Coordenação de Graduação',
      descricao: 'Setor fictício responsável por comunicados da graduação.',
    },
    create: {
      id: '11111111-1111-4111-8111-111111111111',
      nome: 'Coordenação de Graduação',
      sigla: 'CGRAD',
      descricao: 'Setor fictício responsável por comunicados da graduação.',
    },
  });

  await prisma.setor.upsert({
    where: { sigla: 'BIB' },
    update: {
      nome: 'Biblioteca Universitária',
      descricao: 'Setor fictício responsável pelos serviços da biblioteca.',
    },
    create: {
      id: '22222222-2222-4222-8222-222222222222',
      nome: 'Biblioteca Universitária',
      sigla: 'BIB',
      descricao: 'Setor fictício responsável pelos serviços da biblioteca.',
    },
  });

  const academico = await prisma.categoria.upsert({
    where: { nome: 'Acadêmico' },
    update: { descricao: 'Prazos, matrículas e atividades acadêmicas.' },
    create: {
      id: '33333333-3333-4333-8333-333333333333',
      nome: 'Acadêmico',
      descricao: 'Prazos, matrículas e atividades acadêmicas.',
    },
  });

  await prisma.categoria.upsert({
    where: { nome: 'Eventos' },
    update: { descricao: 'Eventos e atividades da comunidade universitária.' },
    create: {
      id: '44444444-4444-4444-8444-444444444444',
      nome: 'Eventos',
      descricao: 'Eventos e atividades da comunidade universitária.',
    },
  });

  await prisma.usuario.upsert({
    where: { email: 'aluno.demo@scau.local' },
    update: { nome: 'Aluno Demonstração', senhaHash },
    create: {
      id: '55555555-5555-4555-8555-555555555555',
      nome: 'Aluno Demonstração',
      email: 'aluno.demo@scau.local',
      senhaHash,
      perfil: PerfilUsuario.ALUNO,
      matricula: 'DEMO2026001',
    },
  });

  const usuarioSetor = await prisma.usuario.upsert({
    where: { email: 'setor.demo@scau.local' },
    update: { nome: 'Agente de Setor Demonstração', senhaHash, setorId: graduacao.id },
    create: {
      id: '66666666-6666-4666-8666-666666666666',
      nome: 'Agente de Setor Demonstração',
      email: 'setor.demo@scau.local',
      senhaHash,
      perfil: PerfilUsuario.SETOR,
      setorId: graduacao.id,
    },
  });

  await prisma.aviso.upsert({
    where: { id: '77777777-7777-4777-8777-777777777777' },
    update: {
      titulo: 'Período de ajuste de matrícula',
      conteudo: 'Consulte o calendário acadêmico para verificar os prazos de ajuste.',
      status: StatusAviso.PUBLICADO,
      setorId: graduacao.id,
      categoriaId: academico.id,
      autorId: usuarioSetor.id,
      dataPublicacao: new Date('2026-11-29T12:00:00.000Z'),
    },
    create: {
      id: '77777777-7777-4777-8777-777777777777',
      titulo: 'Período de ajuste de matrícula',
      conteudo: 'Consulte o calendário acadêmico para verificar os prazos de ajuste.',
      status: StatusAviso.PUBLICADO,
      setorId: graduacao.id,
      categoriaId: academico.id,
      autorId: usuarioSetor.id,
      dataPublicacao: new Date('2026-11-29T12:00:00.000Z'),
    },
  });

  console.log('Seed do SCAU concluído sem duplicar registros.');
}

main()
  .catch((error: unknown) => {
    console.error('Falha ao executar o seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
