const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('./prisma');
const config = require('./config');
const domain = require('../../shared/domain');
const { unauthorized, forbidden } = require('./errors');

const sha256 = s => crypto.createHash('sha256').update(String(s)).digest('hex');

function signAccess(identity) {
  return jwt.sign(
    { sub: identity.sub, role: identity.role, clientId: identity.clientId || null, trainerId: identity.trainerId || null, name: identity.name, avatarColor: identity.avatarColor || '#7C3AED' },
    config.jwtSecret,
    { expiresIn: config.accessTtl }
  );
}

async function issueTokens(identity) {
  const accessToken = signAccess(identity);
  const refreshToken = jwt.sign(
    { sub: identity.sub, role: identity.role, type: 'refresh', jti: crypto.randomUUID() },
    config.refreshSecret,
    { expiresIn: `${config.refreshTtlDays}d` }
  );
  const expiresAt = new Date(Date.now() + config.refreshTtlDays * 86400000);
  await prisma.refreshToken.create({
    data: {
      tokenHash: sha256(refreshToken),
      userId: identity.role === 'client' ? null : identity.sub,
      clientId: identity.role === 'client' ? (identity.clientId || identity.sub) : null,
      role: identity.role,
      expiresAt
    }
  });
  return { accessToken, refreshToken, expiresAt: expiresAt.toISOString() };
}

function verifyAccess(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (e) {
    throw unauthorized('Токен недействителен или истёк');
  }
}

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw unauthorized();
    req.user = verifyAccess(token);
    next();
  } catch (e) {
    next(e);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden(`Роль «${req.user.role}» не имеет доступа`));
    next();
  };
}

function requireClient(req, res, next) {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== 'client') return next(forbidden('Доступно только клиенту'));
  req.clientId = req.user.sub;
  next();
}

function safeUser(u) {
  return { id: u.id, email: u.email, role: u.role, name: u.name, avatarColor: u.avatarColor, clientId: u.clientId || null, trainerId: u.trainerId || null };
}

async function loginStaff(email, password) {
  const u = await prisma.user.findUnique({ where: { email: String(email || '').trim().toLowerCase() } });
  if (!u || !u.active) throw unauthorized('Пользователь с таким email не найден');
  const ok = await bcrypt.compare(String(password || ''), u.passwordHash);
  if (!ok) throw unauthorized('Неверный пароль');
  const identity = { sub: u.id, role: u.role, clientId: u.clientId || null, trainerId: u.trainerId || null, name: u.name, avatarColor: u.avatarColor };
  return { user: safeUser(u), tokens: await issueTokens(identity) };
}

function phoneKey(phone) {
  let n = domain.normalizePhone(phone);
  if (n.startsWith('80')) n = '375' + n.slice(2);
  else if (n.length === 9) n = '375' + n;
  else if (n.startsWith('0') && n.length === 10) n = '375' + n.slice(1);
  return (n.startsWith('375') && n.length >= 12) ? n.slice(-9) : null;
}

function phoneTail(phone) {
  const n = domain.normalizePhone(phone);
  return n.length > 10 ? n.slice(-10) : n;
}

function findClientByPhone(state, phone) {
  const key = phoneKey(phone);
  if (!key) return null;
  return state.clients.find(c => phoneKey(c.phone) === key) || null;
}

function clientIdentity(client) {
  return {
    sub: client.id,
    role: 'client',
    clientId: client.id,
    name: `${client.firstName} ${client.lastName}`.trim(),
    avatarColor: '#f59e0b'
  };
}

// Настройки входа клиентов (редактируются в админке → Настройки).
function clientAuthSettings(state) {
  const raw = state?.settings?.clientAuth || {};
  const verification = ['none', 'sms', 'viber', 'telegram'].includes(raw.verification) ? raw.verification : 'none';
  return {
    verification,
    allowRegistration: raw.allowRegistration !== false,
    allowPurchase: raw.allowPurchase === true,
    contactTelegram: raw.contactTelegram || '',
    contactInstagram: raw.contactInstagram || ''
  };
}

function safeClient(c) {
  return c ? { id: c.id, firstName: c.firstName, lastName: c.lastName, phone: c.phone, email: c.email || '', birthDate: c.birthDate || '', avatarColor: '#f59e0b' } : null;
}

async function loginClient(state, phone, code) {
  const client = findClientByPhone(state, phone);
  if (!client) throw unauthorized('Клиент не найден. Зарегистрируйтесь или запишитесь на пробное');
  if (String(code || '') !== String(config.demoCode)) throw unauthorized('Неверный код подтверждения');
  const identity = clientIdentity(client);
  return {
    client: safeClient(client),
    tokens: await issueTokens(identity)
  };
}

async function rotateRefresh(refreshToken) {
  let payload;
  try {
    payload = jwt.verify(String(refreshToken || ''), config.refreshSecret);
  } catch {
    throw unauthorized('Refresh-токен недействителен');
  }
  if (payload.type !== 'refresh') throw unauthorized('Некорректный refresh-токен');
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
  if (!row || row.revokedAt || row.expiresAt < new Date()) throw unauthorized('Сессия истекла, войдите заново');

  let identity;
  if (payload.role === 'client') {
    const { getState } = require('./state');
    const state = getState();
    const client = state.clients.find(c => c.id === payload.sub);
    if (!client) throw unauthorized('Клиент не найден');
    identity = clientIdentity(client);
  } else {
    const u = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!u || !u.active) throw unauthorized('Пользователь не найден');
    identity = { sub: u.id, role: u.role, clientId: u.clientId || null, trainerId: u.trainerId || null, name: u.name, avatarColor: u.avatarColor };
  }
  await prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
  const tokens = await issueTokens(identity);
  return { tokens, identity };
}

async function revokeRefresh(refreshToken) {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
}

module.exports = {
  authenticate, requireRole, requireClient, safeUser, safeClient, clientAuthSettings, loginStaff, loginClient, findClientByPhone,
  clientIdentity, rotateRefresh, revokeRefresh, verifyAccess, issueTokens, phoneTail
};
