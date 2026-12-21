const express = require('express');
const { z } = require('zod');
const os = require('os');
const { asyncRoute } = require('../async');
const config = require('../config');
const domain = require('../../../shared/domain');
const { loginStaff, loginClient, findClientByPhone, rotateRefresh, revokeRefresh, authenticate, clientAuthSettings, safeClient, clientIdentity, issueTokens } = require('../auth');
const { ensureState, getState } = require('../state');
const { publicRegisterClient } = require('../actions');
const { badRequest, conflict, forbidden, notFound, unauthorized } = require('../errors');

const router = express.Router();

// LAN-адреса сервера: красивая кнопка в админке ведёт на числовой адрес.
// Возвращаем все IPv4-адреса (приоритет домашним 192.168.x).
function lanUrls() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  const rank = ip => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : ip.startsWith('172.') ? 2 : 3;
  return Array.from(new Set(ips)).sort((a, b) => rank(a) - rank(b)).map(ip => `http://${ip}:${config.port}/client`);
}
function lanUrl() { return lanUrls()[0] || `http://localhost:${config.port}/client`; }

router.post('/login', asyncRoute(async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const result = await loginStaff(body.email, body.password);
  res.json({ data: result });
}));

// Публичная конфигурация входа/регистрации клиентов.
router.get('/client-config', asyncRoute(async (req, res) => {
  await ensureState();
  const cfg = clientAuthSettings(getState());
  res.json({ data: { ...cfg, studioName: getState().meta?.studioName || 'FitStudio', demoCode: config.isProd ? null : config.demoCode, lanUrl: lanUrl(), lanUrls: lanUrls(), publicUrl: config.ngrokDomain ? `https://${config.ngrokDomain}/client` : null } });
}));

// Имитация отправки кода. Канал (SMS/Viber/Telegram) настраивается в админке.
router.post('/client-code', asyncRoute(async (req, res) => {
  const body = z.object({ phone: z.string().min(5) }).parse(req.body);
  await ensureState();
  const state = getState();
  const cfg = clientAuthSettings(state);
  const client = findClientByPhone(state, body.phone);
  res.json({
    data: {
      exists: !!client,
      sent: cfg.verification !== 'none',
      verification: cfg.verification,
      hint: cfg.verification === 'none' ? null : `Код отправлен через ${cfg.verification === 'sms' ? 'SMS' : cfg.verification === 'viber' ? 'Viber' : 'Telegram'}${config.isProd ? '' : ' · демо-код 1234'}`
    }
  });
}));

router.post('/client-login', asyncRoute(async (req, res) => {
  const body = z.object({ phone: z.string().min(5), code: z.string().optional().default('') }).parse(req.body);
  await ensureState();
  const state = getState();
  const cfg = clientAuthSettings(state);
  if (!findClientByPhone(state, body.phone)) throw notFound('Клиент не найден. Зарегистрируйтесь или обратитесь на ресепшн');
  const code = cfg.verification === 'none' ? config.demoCode : body.code;
  const result = await loginClient(state, body.phone, code);
  res.json({ data: result });
}));

// Самостоятельная регистрация по номеру телефона.
// Подтверждение номера включается в настройках админки (SMS / Viber / Telegram).
router.post('/client-register', asyncRoute(async (req, res) => {
  const body = z.object({
    firstName: z.string().min(1).max(80),
    lastName: z.string().max(80).optional().default(''),
    phone: z.string().min(5).max(40),
    email: z.string().email().or(z.literal('')).optional().default(''),
    contactChannel: z.enum(['telegram', 'instagram', 'viber', 'whatsapp', 'sms']).optional().default('telegram'),
    contactValue: z.string().max(120).optional().default(''),
    code: z.string().optional().default('')
  }).parse(req.body);
  await ensureState();
  const state = getState();
  const cfg = clientAuthSettings(state);
  if (!cfg.allowRegistration) throw forbidden('Самостоятельная регистрация отключена. Напишите нам в Telegram или Instagram');
  if (!domain.isValidPhone(body.phone)) throw badRequest('Некорректный номер телефона');
  if (findClientByPhone(state, body.phone)) throw conflict('Клиент с таким телефоном уже зарегистрирован. Войдите по номеру');
  if (cfg.verification !== 'none' && String(body.code || '') !== config.demoCode) throw unauthorized('Неверный код подтверждения');
  const clientId = domain.uid('cl');
  await publicRegisterClient({ clientId, firstName: body.firstName, lastName: body.lastName, phone: body.phone, email: body.email, contactChannel: body.contactChannel, contactValue: body.contactValue });
  const client = getState().clients.find(c => c.id === clientId);
  if (!client) throw badRequest('Не удалось зарегистрировать клиента');
  res.status(201).json({ data: { client: safeClient(client), tokens: await issueTokens(clientIdentity(client)) } });
}));

router.post('/refresh', asyncRoute(async (req, res) => {
  if (!req.body?.refreshToken) throw badRequest('refreshToken обязателен');
  const result = await rotateRefresh(req.body.refreshToken);
  res.json({ data: result });
}));

router.post('/logout', asyncRoute(async (req, res) => {
  await revokeRefresh(req.body?.refreshToken);
  res.json({ data: { ok: true } });
}));

router.get('/me', authenticate, (req, res) => {
  res.json({ data: { user: req.user } });
});

module.exports = router;
