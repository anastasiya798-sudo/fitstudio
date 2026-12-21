const bcrypt = require('bcryptjs');
const prisma = require('./prisma');
const domain = require('../../shared/domain');

async function main() {
  const reset = process.argv.includes('--reset');
  const state = domain.createSeed(new Date());
  const passwordHash = await bcrypt.hash('1234', 10);

  await prisma.appState.upsert({
    where: { id: 1 },
    update: { json: JSON.stringify(state), revision: Number(state.meta?.revision) || 1 },
    create: { id: 1, json: JSON.stringify(state), revision: Number(state.meta?.revision) || 1 }
  });

  for (const u of state.users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, avatarColor: u.avatarColor, trainerId: u.trainerId || null, clientId: u.clientId || null, active: true },
      create: { id: u.id, email: u.email, passwordHash, role: u.role, name: u.name, avatarColor: u.avatarColor, trainerId: u.trainerId || null, clientId: u.clientId || null }
    });
  }

  if (reset) {
    await prisma.event.deleteMany({});
    await prisma.auditLog.deleteMany({});
    await prisma.refreshToken.deleteMany({});
  }

  console.log(`Seed готов: ${state.clients.length} клиентов, ${state.classInstances.length} занятий, ${state.reviews?.length || 0} отзывов, ${state.users.length} пользователей.`);
  console.log('Демо-пароль: 1234 (staff), код клиента: 1234');
  await prisma.$disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
