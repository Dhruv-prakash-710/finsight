import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`FinSight API server listening on http://localhost:${env.PORT}`);
  console.log(`Swagger API Docs available at http://localhost:${env.PORT}/api/docs`);
});

async function shutdown() {
  console.log('Shutting down FinSight API server...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
