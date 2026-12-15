import 'dotenv/config';
import app from './app.js';
import { prisma } from './db.js';

const port = Number(process.env.PORT) || 3001;
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`ANC-Track API listening on http://127.0.0.1:${port}`);
});

async function shutdown(signal: string) {
  console.log(`${signal} received; shutting down ANC-Track API.`);
  server.close(async (error) => {
    if (error) {
      console.error('HTTP server shutdown failed.', error);
      process.exitCode = 1;
    }
    await prisma.$disconnect();
    process.exit();
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
