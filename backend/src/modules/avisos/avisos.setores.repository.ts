import { prisma } from '../../shared/database/prisma.js';

export interface PublicSector {
  id: string;
  nome: string;
  sigla: string;
}

export interface SetoresRepository {
  list(): Promise<PublicSector[]>;
}

export class PrismaSetoresRepository implements SetoresRepository {
  list(): Promise<PublicSector[]> {
    return prisma.setor.findMany({
      select: { id: true, nome: true, sigla: true },
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
  }
}
