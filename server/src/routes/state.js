const express = require('express');
const prisma = require('../prisma');
const { authenticate, requireClient, requireRole } = require('../auth');
const { asyncRoute } = require('../async');
const { ensureState, getState, applyAction, eventsSince } = require('../state');
const { sanitizeAction, actorFromRequest } = require('../security');
const { scopeStateForClient } = require('../scope');
const { syncUsersFromState } = require('../userSync');
const { broadcastStaffAction, broadcastClientInvalidate, onlineUsers } = require('../ws');
const { forbidden, badRequest } = require('../errors');

const router = express.Router();

router.get('/state', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  if (req.user.role === 'client') {
    const scoped = scopeStateForClient(state, req.user.sub);
    if (!scoped) throw forbidden('Клиент не найден');
    return res.json({ data: scoped });
  }
  res.json({ data: state });
}));

router.get('/events', authenticate, requireRole('director', 'admin', 'trainer', 'accountant'), asyncRoute(async (req, res) => {
  const rows = await eventsSince(req.query.since, req.query.limit);
  res.json({ data: rows });
}));

router.post('/actions', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const action = sanitizeAction(req.user, req.body?.action || req.body, state);
  const actor = actorFromRequest(req);
  const result = await applyAction(actor, action, {
    sourceTabId: req.body?.sourceTabId || req.headers['x-tab-id'] || null,
    ip: req.ip,
    channel: req.user.role === 'client' ? 'client' : 'sync'
  });
  if (result.changed) {
    broadcastStaffAction({ action: result.action, seq: result.seq, actor, sourceTabId: req.body?.sourceTabId || null });
    broadcastClientInvalidate({ seq: result.seq, reason: result.action.type });
  }
  if (result.changed && action.collection === 'users') await syncUsersFromState(getState());
  res.json({ data: { changed: result.changed, seq: result.seq || null, action: result.action, revision: result.state?.meta?.revision || null } });
}));

router.get('/audit', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => {
  const { entityType, entityId, userId, from, to, limit = 100 } = req.query;
  const where = {};
  if (entityType) where.entityType = String(entityType);
  if (entityId) where.entityId = String(entityId);
  if (userId) where.userId = String(userId);
  if (from || to) where.createdAt = {};
  if (from) where.createdAt.gte = new Date(String(from));
  if (to) where.createdAt.lte = new Date(String(to));
  const rows = await prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: Math.min(Number(limit) || 100, 500) });
  res.json({ data: rows });
}));

router.get('/presence', authenticate, (req, res) => {
  res.json({ data: onlineUsers() });
});

router.post('/migrate', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const next = req.body?.state;
  if (!next || !next.meta || !Array.isArray(next.users)) throw badRequest('Некорректный JSON состояния');
  const actor = actorFromRequest(req);
  const result = await applyAction(actor, { type: 'IMPORT_STATE', state: next, at: new Date().toISOString() }, { channel: 'sync', ip: req.ip });
  broadcastStaffAction({ action: result.action, seq: result.seq, actor, sourceTabId: req.body?.sourceTabId || null });
  broadcastClientInvalidate({ seq: result.seq, reason: 'state_imported' });
  res.json({ data: { ok: true, seq: result.seq } });
}));

module.exports = router;
