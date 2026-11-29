import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../../config/env.js';
import { PrismaClient } from '../../generated/prisma/client.js';

declare global {
  // eslint-disable-next-line no-var
  var scauPrisma: PrismaClient | undefined;
}

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5_000,
});

export const prisma = global.scauPrisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  global.scauPrisma = prisma;
}

