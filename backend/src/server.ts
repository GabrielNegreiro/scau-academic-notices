import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './shared/database/prisma.js';

const httpServer = createServer(createApp());

httpServer.listen(env.PORT, () => {
  console.log(`SCAU API disponível em http://localhost:${env.PORT}`);
});

async function shutdown(signal: string) {
  console.log(`${signal} recebido. Encerrando a aplicação...`);

  httpServer.close(async (error) => {
    await prisma.$disconnect();

    if (error) {
      console.error('Falha ao encerrar o servidor:', error);
      process.exit(1);
    }

    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

