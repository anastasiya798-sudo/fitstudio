const http = require('http');
const config = require('./config');
const { createApp } = require('./app');
const { initWs } = require('./ws');
const { ensureState } = require('./state');
const prisma = require('./prisma');

async function main() {
  await ensureState();
  const app = createApp();
  const server = http.createServer(app);
  initWs(server);
  server.listen(config.port, '0.0.0.0', () => {
    console.log(`FitStudio server: http://localhost:${config.port}`);
    console.log(`Client portal:    http://localhost:${config.port}/client`);
    console.log(`WebSocket:        ws://localhost:${config.port}/ws`);
  });
  const shutdown = async () => {
    console.log('\nОстанавливаю сервер…');
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
main().catch(e => { console.error(e); process.exit(1); });
