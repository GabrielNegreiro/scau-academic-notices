import { prisma } from '../../shared/database/prisma.js';

export interface HealthRepository {
  canConnect(): Promise<boolean>;
}

export class PrismaHealthRepository implements HealthRepository {
  async canConnect(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}

