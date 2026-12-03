import { prisma } from '../../shared/database/prisma.js';

export class PrismaDashboardRepository {
  async counts() {
    const [alunos, responsaveis, setoresAtivos, setoresInativos, avisosPublicados] = await Promise.all([
      prisma.usuario.count({ where: { perfil: 'ALUNO' } }),
      prisma.usuario.count({ where: { perfil: 'SETOR' } }),
      prisma.setor.count({ where: { ativo: true } }),
      prisma.setor.count({ where: { ativo: false } }),
      prisma.aviso.count({ where: { status: 'PUBLICADO' } }),
    ]);
    return { alunos, responsaveis, setoresAtivos, setoresInativos, avisosPublicados };
  }
}
