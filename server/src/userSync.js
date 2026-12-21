const bcrypt = require('bcryptjs');
const prisma = require('./prisma');
const config = require('./config');

// Синхронизирует учётные записи входа (Prisma User) с карточками сотрудников
// в состоянии студии. Пароли не переносим из UI (там SHA-256): для новых
// пользователей ставится демо-код, существующие хэши сохраняются.
async function syncUsersFromState(state) {
  const users = Array.isArray(state?.users) ? state.users : [];
  if (!users.length) return;
  const passwordHash = await bcrypt.hash(config.demoCode, 10);
  for (const u of users) {
    const data = {
      email: String(u.email || '').trim().toLowerCase(),
      role: u.role,
      name: u.name || u.email || u.id,
      avatarColor: u.avatarColor || '#7C3AED',
      trainerId: u.trainerId || null,
      clientId: u.clientId || null,
      active: u.active !== false
    };
    if (!data.email || !data.role) continue;
    await prisma.user.upsert({
      where: { id: u.id },
      update: data,
      create: { id: u.id, passwordHash, ...data }
    });
  }
  const ids = users.map(u => u.id);
  await prisma.user.deleteMany({ where: { id: { notIn: ids } } });
}

module.exports = { syncUsersFromState };
