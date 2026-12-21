// Переключает Prisma на PostgreSQL при облачном деплое (Render/Railway).
// Локально ничего не меняет: provider остаётся sqlite, пока DATABASE_URL
// не указывает на postgres и не выставлен RENDER / DEPLOY_TARGET.
const fs = require('fs');
const path = require('path');

const dbUrl = process.env.DATABASE_URL || '';
const isCloud = !!process.env.RENDER || process.env.DEPLOY_TARGET === 'postgres' || dbUrl.startsWith('postgres');
if (!isCloud) {
  console.log('[deploy] локальный режим: схема Prisma остаётся sqlite');
  process.exit(0);
}

const file = path.join(__dirname, '..', 'prisma', 'schema.prisma');
let schema = fs.readFileSync(file, 'utf8');
if (schema.includes('provider = "postgresql"')) {
  console.log('[deploy] схема уже переключена на postgresql');
  process.exit(0);
}
schema = schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
fs.writeFileSync(file, schema);
console.log('[deploy] Prisma переключена на PostgreSQL');
