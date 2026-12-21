const express = require('express');
const crypto = require('crypto');
const { authenticate, requireRole, requireClient } = require('../auth');
const { asyncRoute } = require('../async');
const { ensureState, getState, applyAction } = require('../state');
const { sanitizeAction, actorFromRequest } = require('../security');
const { scopeStateForClient } = require('../scope');
const { broadcastStaffAction, broadcastClientInvalidate } = require('../ws');
const domain = require('../../../shared/domain');
const { badRequest, notFound, forbidden, conflict } = require('../errors');

const router = express.Router();
const TAB = req => req.headers['x-tab-id'] || req.body?.sourceTabId || null;

async function mutate(req, action, meta = {}) {
  await ensureState();
  const state = getState();
  const safe = sanitizeAction(req.user, action, state);
  const actor = actorFromRequest(req);
  const result = await applyAction(actor, safe, { ip: req.ip, sourceTabId: TAB(req), ...meta });
  if (result.changed) {
    broadcastStaffAction({ action: result.action, seq: result.seq, actor, sourceTabId: TAB(req) });
    broadcastClientInvalidate({ seq: result.seq, reason: result.action.type });
  }
  return result;
}
function page(list, req) {
  const limit = Math.min(Number(req.query.limit) || 200, 500);
  const offset = Number(req.query.offset) || 0;
  return { items: list.slice(offset, offset + limit), total: list.length, limit, offset };
}
function matches(obj, q, fields) {
  if (!q) return true;
  const s = String(q).toLowerCase();
  return fields.some(f => String(obj[f] ?? '').toLowerCase().includes(s));
}
const id = prefix => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;

// ─── КЛИЕНТЫ ───
router.get('/clients', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  if (req.user.role === 'client') {
    const c = state.clients.find(x => x.id === req.user.sub);
    if (!c) throw notFound('Клиент не найден');
    return res.json({ data: page([c], req) });
  }
  if (!['director', 'admin', 'trainer'].includes(req.user.role)) throw forbidden();
  let list = state.clients.slice();
  if (req.user.role === 'trainer') {
    const ids = new Set();
    state.bookings.forEach(b => { const ci = state.classInstances.find(c => c.id === b.classInstanceId); if (ci?.trainerId === req.user.trainerId) ids.add(b.clientId); });
    state.visits.filter(v => v.trainerId === req.user.trainerId).forEach(v => ids.add(v.clientId));
    list = list.filter(c => ids.has(c.id));
  }
  if (req.query.status) list = list.filter(c => domain.clientStatus(state, c) === req.query.status);
  if (req.query.q) list = list.filter(c => matches(c, req.query.q, ['firstName', 'lastName', 'phone', 'email']));
  res.json({ data: page(list, req) });
}));
router.get('/clients/:id', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  if (req.user.role === 'client' && req.params.id !== req.user.sub) throw forbidden('IDOR: чужой клиент');
  const c = state.clients.find(x => x.id === req.params.id);
  if (!c) throw notFound('Клиент не найден');
  const data = {
    ...c, status: domain.clientStatus(state, c),
    subscriptions: state.subscriptions.filter(s => s.clientId === c.id),
    bookings: state.bookings.filter(b => b.clientId === c.id),
    visits: state.visits.filter(v => v.clientId === c.id),
    payments: state.payments.filter(p => p.clientId === c.id),
    reviews: (state.reviews || []).filter(r => r.clientId === c.id)
  };
  res.json({ data });
}));
router.post('/clients', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const body = req.body || {};
  if (!body.firstName || !body.lastName || !body.phone) throw badRequest('firstName, lastName, phone обязательны');
  const state = getState();
  if (state.clients.some(c => domain.normalizePhone(c.phone) === domain.normalizePhone(body.phone))) throw conflict('Клиент с таким телефоном уже есть', 'DUPLICATE_PHONE');
  const item = { id: id('cl'), photo: null, status: 'lead', tags: [], notes: '', createdAt: domain.todayISO(), lifetimeValue: 0, nextVisit: null, visitsCount: 0, ...body };
  const r = await mutate(req, { type: 'UPSERT', collection: 'clients', item });
  res.status(201).json({ data: { client: r.state.clients.find(c => c.id === item.id), seq: r.seq } });
}));
router.patch('/clients/:id', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const current = state.clients.find(c => c.id === req.params.id);
  if (!current) throw notFound('Клиент не найден');
  if (req.user.role === 'client' && req.params.id !== req.user.sub) throw forbidden('IDOR: чужой клиент');
  const item = { ...current, ...req.body, id: current.id };
  const r = await mutate(req, { type: 'UPSERT', collection: 'clients', item });
  res.json({ data: { client: r.state.clients.find(c => c.id === item.id), seq: r.seq } });
}));
router.delete('/clients/:id', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'REMOVE', collection: 'clients', id: req.params.id });
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));

// ─── ЗАНЯТИЯ ───
router.get('/class-instances', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  if (req.user.role === 'client') {
    const scoped = scopeStateForClient(state, req.user.sub);
    return res.json({ data: page(scoped.classInstances, req) });
  }
  let list = state.classInstances.slice();
  if (req.query.from) list = list.filter(ci => ci.date >= req.query.from);
  if (req.query.to) list = list.filter(ci => ci.date <= req.query.to);
  if (req.query.hallId) list = list.filter(ci => ci.hallId === req.query.hallId);
  if (req.query.typeId) list = list.filter(ci => ci.classTypeId === req.query.typeId);
  if (req.query.trainerId) list = list.filter(ci => ci.trainerId === req.query.trainerId);
  res.json({ data: page(list.sort((a, b) => (a.date + a.timeStart).localeCompare(b.date + b.timeStart)), req) });
}));
router.get('/class-instances/:id', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const ci = getState().classInstances.find(c => c.id === req.params.id);
  if (!ci) throw notFound('Занятие не найдено');
  const info = domain.classInfo(getState(), ci);
  res.json({ data: { ...ci, type: info.type, trainer: info.trainer, hall: info.hall, bookings: info.all, waitlist: info.wait, occupancy: info.occupancy } });
}));
router.post('/class-instances', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const b = req.body || {};
  if (!b.classTypeId || !b.trainerId || !b.hallId || !b.date || !b.timeStart) throw badRequest('Заполните тип, тренера, зал, дату и время');
  const item = { id: id('ci'), templateId: null, classTypeId: b.classTypeId, trainerId: b.trainerId, hallId: b.hallId, date: b.date, timeStart: b.timeStart, capacity: Number(b.capacity) || 15, priceSingle: Number(b.priceSingle) || 0, description: b.description || '', status: 'scheduled' };
  const r = await mutate(req, { type: 'CREATE_INSTANCES', instances: [item] });
  res.status(201).json({ data: { instance: r.state.classInstances.find(x => x.id === item.id), seq: r.seq } });
}));
router.patch('/class-instances/:id', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'UPDATE_INSTANCE', instanceId: req.params.id, patch: req.body || {} });
  res.json({ data: { instance: r.state.classInstances.find(x => x.id === req.params.id), seq: r.seq } });
}));
router.delete('/class-instances/:id', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'CANCEL_CLASS', instanceId: req.params.id, opId: domain.uid('op'), reason: req.body?.reason || '' });
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));

// ─── ЗАПИСИ ───
router.get('/bookings', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  let list = state.bookings.slice();
  if (req.user.role === 'client') list = list.filter(b => b.clientId === req.user.sub);
  else if (req.user.role === 'trainer') list = list.filter(b => state.classInstances.find(ci => ci.id === b.classInstanceId)?.trainerId === req.user.trainerId);
  if (req.query.clientId && req.user.role !== 'client') list = list.filter(b => b.clientId === req.query.clientId);
  if (req.query.classInstanceId) list = list.filter(b => b.classInstanceId === req.query.classInstanceId);
  if (req.query.status) list = list.filter(b => b.status === req.query.status);
  res.json({ data: page(list.sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt)), req) });
}));
router.post('/bookings', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const clientId = req.user.role === 'client' ? req.user.sub : req.body?.clientId;
  const instanceId = req.body?.classInstanceId;
  if (!clientId || !instanceId) throw badRequest('clientId и classInstanceId обязательны');
  const ci = state.classInstances.find(c => c.id === instanceId);
  if (!ci || ci.status === 'cancelled') throw conflict('Занятие недоступно', 'INSTANCE_NOT_AVAILABLE');
  if (state.bookings.some(b => b.clientId === clientId && b.classInstanceId === instanceId && ['booked', 'waitlist', 'attended', 'late'].includes(b.status))) throw conflict('Клиент уже записан на это занятие', 'ALREADY_BOOKED');
  if (req.user.role === 'client') {
    const sub = domain.activeSub(state, clientId);
    if (!sub) throw forbidden('Нет активного абонемента');
    if (sub.visitsTotal != null && sub.visitsUsed >= sub.visitsTotal) throw forbidden('Лимит визитов исчерпан');
  }
  const r = await mutate(req, { type: 'BOOK_CLASS', clientId, instanceId, bookingId: id('b'), isTrial: !!req.body?.isTrial });
  const booking = r.state.bookings.slice().reverse().find(b => b.clientId === clientId && b.classInstanceId === instanceId);
  res.status(201).json({ data: { booking, seq: r.seq, waitlist: booking?.status === 'waitlist' } });
}));
router.patch('/bookings/:id', authenticate, asyncRoute(async (req, res) => {
  const status = req.body?.status;
  if (!['attended', 'late', 'missed'].includes(status)) throw badRequest('status: attended | late | missed');
  const action = status === 'missed' ? { type: 'MARK_NO_SHOW', bookingId: req.params.id } : { type: 'MARK_ATTENDANCE', bookingId: req.params.id, visitId: id('v'), late: status === 'late' };
  const r = await mutate(req, action);
  res.json({ data: { booking: r.state.bookings.find(b => b.id === req.params.id), seq: r.seq } });
}));
router.delete('/bookings/:id', authenticate, asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'CANCEL_BOOKING', bookingId: req.params.id, opId: domain.uid('op') });
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));

// ─── АБОНЕМЕНТЫ ───
router.get('/subscriptions', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  let list = state.subscriptions.slice();
  if (req.user.role === 'client') list = list.filter(s => s.clientId === req.user.sub);
  else if (!['director', 'admin', 'accountant'].includes(req.user.role)) throw forbidden();
  if (req.query.status) list = list.filter(s => s.status === req.query.status);
  res.json({ data: page(list, req) });
}));
router.post('/subscriptions', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const clientId = req.user.role === 'client' ? req.user.sub : req.body?.clientId;
  const plan = state.subscriptionPlans.find(p => p.id === req.body?.planId);
  if (!clientId || !plan) throw badRequest('clientId и planId обязательны');
  if (req.user.role === 'client' && !['director', 'admin'].includes(req.user.role)) {
    // клиент может купить только себе, цена берётся с сервера
  }
  const price = req.user.role === 'client' ? plan.price : Number(req.body?.price ?? plan.price);
  const subId = id('sub'), payId = id('pay');
  const r = await mutate(req, {
    type: 'SELL_SUBSCRIPTION', clientId, planId: plan.id, startDate: req.body?.startDate || domain.todayISO(),
    price, method: req.body?.method || 'card', promoCode: '', promoCodeId: null,
    paymentId: payId, subscriptionId: subId, autoRenew: !!req.body?.autoRenew, opId: domain.uid('op')
  });
  res.status(201).json({ data: { subscription: r.state.subscriptions.find(s => s.id === subId), payment: r.state.payments.find(p => p.id === payId), seq: r.seq } });
}));
router.patch('/subscriptions/:id', authenticate, asyncRoute(async (req, res) => {
  const body = req.body || {};
  let action;
  if (body.op === 'unfreeze') action = { type: 'UNFREEZE_SUBSCRIPTION', subscriptionId: req.params.id };
  else action = { type: 'FREEZE_SUBSCRIPTION', subscriptionId: req.params.id, from: body.from, to: body.to, reason: body.reason || '', opId: domain.uid('op') };
  const r = await mutate(req, action);
  res.json({ data: { subscription: r.state.subscriptions.find(s => s.id === req.params.id), seq: r.seq, changed: r.changed } });
}));
router.delete('/subscriptions/:id', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'CANCEL_SUBSCRIPTION', subscriptionId: req.params.id, reason: req.body?.reason || '' });
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));
router.get('/subscription-plans', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  res.json({ data: getState().subscriptionPlans });
}));
router.post('/subscription-plans', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const item = { id: id('sp'), active: true, freezeAllowed: false, freezeDaysMax: 0, category: 'month', ...req.body };
  const r = await mutate(req, { type: 'UPSERT', collection: 'subscriptionPlans', item });
  res.status(201).json({ data: { plan: r.state.subscriptionPlans.find(p => p.id === item.id), seq: r.seq } });
}));
router.patch('/subscription-plans/:id', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const current = getState().subscriptionPlans.find(p => p.id === req.params.id);
  if (!current) throw notFound('Тариф не найден');
  const r = await mutate(req, { type: 'UPSERT', collection: 'subscriptionPlans', item: { ...current, ...req.body, id: current.id } });
  res.json({ data: { plan: r.state.subscriptionPlans.find(p => p.id === req.params.id), seq: r.seq } });
}));
router.delete('/subscription-plans/:id', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'REMOVE', collection: 'subscriptionPlans', id: req.params.id });
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));

// ─── ПЛАТЕЖИ ───
router.get('/payments', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  if (!['director', 'accountant', 'admin', 'client'].includes(req.user.role)) throw forbidden();
  let list = state.payments.slice();
  if (req.user.role === 'client') list = list.filter(p => p.clientId === req.user.sub);
  if (req.query.type) list = list.filter(p => p.type === req.query.type);
  if (req.query.status) list = list.filter(p => p.status === req.query.status);
  res.json({ data: page(list.sort((a, b) => b.date.localeCompare(a.date)), req) });
}));
router.post('/payments', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => {
  if (req.body?.refundFor) {
    const r = await mutate(req, { type: 'REFUND_PAYMENT', paymentId: req.body.refundFor, reason: req.body.reason || 'Возврат', amount: req.body.amount, refundId: id('pay'), opId: domain.uid('op') });
    return res.status(201).json({ data: { seq: r.seq } });
  }
  const item = { id: id('pay'), clientId: req.body.clientId, amount: Number(req.body.amount), type: req.body.type || 'single', method: req.body.method || 'cash', date: req.body.date || domain.todayISO(), subscriptionId: req.body.subscriptionId || null, description: req.body.description || '', status: req.body.status || 'paid' };
  const r = await mutate(req, { type: 'UPSERT', collection: 'payments', item });
  res.status(201).json({ data: { payment: r.state.payments.find(p => p.id === item.id), seq: r.seq } });
}));

// ─── УВЕДОМЛЕНИЯ ───
router.get('/notifications', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  let list = state.notifications.slice();
  if (req.user.role === 'client') {
    const cu = state.users.find(u => u.clientId === req.user.sub);
    list = list.filter(n => n.clientId === req.user.sub || n.userId === cu?.id);
  } else list = list.filter(n => n.userId === req.user.sub || !n.userId);
  res.json({ data: page(list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), req) });
}));
router.patch('/notifications/:id/read', authenticate, asyncRoute(async (req, res) => {
  const n = getState().notifications.find(x => x.id === req.params.id);
  if (!n) throw notFound('Уведомление не найдено');
  const r = await mutate(req, { type: 'UPSERT', collection: 'notifications', item: { ...n, read: true } });
  res.json({ data: { ok: true, seq: r.seq } });
}));
router.post('/notifications/read-all', authenticate, asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'READ_NOTIFICATIONS', userId: req.user.role === 'client' ? getState().users.find(u => u.clientId === req.user.sub)?.id : req.user.sub });
  res.json({ data: { ok: true, seq: r.seq } });
}));

// ─── СПРАВОЧНИКИ ───
const DICT_COLLECTIONS = new Set(['classTypes', 'halls', 'trainers', 'subscriptionPlans']);
router.get('/dictionaries', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  res.json({ data: { ...(state.dictionaries || {}), classTypes: state.classTypes, halls: state.halls, trainers: state.trainers, subscriptionPlans: state.subscriptionPlans } });
}));
router.get('/dictionaries/:type', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const type = req.params.type;
  const list = DICT_COLLECTIONS.has(type) ? state[type] : state.dictionaries?.[type];
  if (!list) throw notFound('Справочник не найден');
  res.json({ data: list.filter(x => req.user.role !== 'client' || x.active !== false) });
}));
router.post('/dictionaries/:type', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const type = req.params.type;
  const item = { id: id('d'), active: true, ...req.body };
  const action = DICT_COLLECTIONS.has(type) ? { type: 'UPSERT', collection: type, item } : { type: 'DICT_UPSERT', key: type, item };
  const r = await mutate(req, action);
  res.status(201).json({ data: { item, seq: r.seq } });
}));
router.patch('/dictionaries/:type/:id', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const type = req.params.type;
  const list = DICT_COLLECTIONS.has(type) ? state[type] : state.dictionaries?.[type];
  const current = (list || []).find(x => x.id === req.params.id);
  if (!current) throw notFound('Запись не найдена');
  const item = { ...current, ...req.body, id: current.id };
  const action = DICT_COLLECTIONS.has(type) ? { type: 'UPSERT', collection: type, item } : { type: 'DICT_UPSERT', key: type, item };
  const r = await mutate(req, action);
  res.json({ data: { item, seq: r.seq } });
}));
router.delete('/dictionaries/:type/:id', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const type = req.params.type;
  const action = DICT_COLLECTIONS.has(type) ? { type: 'REMOVE', collection: type, id: req.params.id } : { type: 'DICT_REMOVE', key: type, id: req.params.id };
  const r = await mutate(req, action);
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));
router.post('/dictionaries/:type/reorder', authenticate, requireRole('director', 'admin'), asyncRoute(async (req, res) => {
  const type = req.params.type;
  const ids = req.body?.ids || [];
  const action = DICT_COLLECTIONS.has(type) ? { type: 'REORDER', collection: type, ids } : { type: 'DICT_REORDER', key: type, ids };
  const r = await mutate(req, action);
  res.json({ data: { ok: true, seq: r.seq } });
}));

// ─── ТРЕНЕРЫ ───
router.get('/trainers', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  const list = state.trainers.map(t => ({ ...t, ratingStats: domain.trainerRatingStats(state, t.id) }));
  res.json({ data: page(list, req) });
}));
router.post('/trainers', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const item = { id: id('tr'), schedule: {}, specialization: [], hourlyRate: 2000, commissionPct: .3, color: '#10b981', active: true, ...req.body };
  const r = await mutate(req, { type: 'UPSERT', collection: 'trainers', item });
  res.status(201).json({ data: { trainer: r.state.trainers.find(t => t.id === item.id), seq: r.seq } });
}));
router.patch('/trainers/:id', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const current = getState().trainers.find(t => t.id === req.params.id);
  if (!current) throw notFound('Тренер не найден');
  const r = await mutate(req, { type: 'UPSERT', collection: 'trainers', item: { ...current, ...req.body, id: current.id } });
  res.json({ data: { trainer: r.state.trainers.find(t => t.id === req.params.id), seq: r.seq } });
}));
router.delete('/trainers/:id', authenticate, requireRole('director'), asyncRoute(async (req, res) => {
  const r = await mutate(req, { type: 'REMOVE', collection: 'trainers', id: req.params.id });
  res.json({ data: { ok: r.changed, seq: r.seq } });
}));

// ─── ОТЗЫВЫ ───
router.get('/reviews', authenticate, asyncRoute(async (req, res) => {
  await ensureState();
  const state = getState();
  let list = state.reviews || [];
  if (req.user.role === 'client') list = list.map(r => ({ ...r, clientId: r.clientId === req.user.sub ? r.clientId : null, clientName: r.clientId === req.user.sub ? 'Вы' : 'Клиент' }));
  if (req.query.trainerId) list = list.filter(r => r.trainerId === req.query.trainerId);
  res.json({ data: page(list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), req) });
}));
router.post('/reviews', authenticate, asyncRoute(async (req, res) => {
  const item = { id: id('rv'), ...req.body };
  const r = await mutate(req, { type: 'UPSERT', collection: 'reviews', item });
  res.status(201).json({ data: { review: (r.state.reviews || []).find(x => x.id === item.id), seq: r.seq } });
}));

// ─── ФИНАНСЫ ───
router.get('/finance/capex', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { await ensureState(); res.json({ data: getState().financial.capex }); }));
router.post('/finance/capex', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { const item = { id: id('cx'), isDepreciable: true, usefulLifeMonths: 0, startDate: domain.todayISO(), ...req.body }; const r = await mutate(req, { type: 'FIN_UPSERT_ITEM', path: 'capex', item }); res.status(201).json({ data: { item, seq: r.seq } }); }));
router.patch('/finance/capex/:id', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { const cur = getState().financial.capex.find(x => x.id === req.params.id); if (!cur) throw notFound(); const r = await mutate(req, { type: 'FIN_UPSERT_ITEM', path: 'capex', item: { ...cur, ...req.body, id: cur.id } }); res.json({ data: { item: getState().financial.capex.find(x => x.id === req.params.id), seq: r.seq } }); }));
router.delete('/finance/capex/:id', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { const r = await mutate(req, { type: 'FIN_REMOVE_ITEM', path: 'capex', id: req.params.id }); res.json({ data: { ok: r.changed, seq: r.seq } }); }));
router.get('/finance/opex', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { await ensureState(); res.json({ data: getState().financial.opex }); }));
router.post('/finance/opex', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { const item = { id: id('op'), enabled: true, inflationPct: .05, ...req.body }; const r = await mutate(req, { type: 'FIN_UPSERT_ITEM', path: 'opex', item }); res.status(201).json({ data: { item, seq: r.seq } }); }));
router.patch('/finance/opex/:id', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { const cur = getState().financial.opex.find(x => x.id === req.params.id); if (!cur) throw notFound(); const r = await mutate(req, { type: 'FIN_UPSERT_ITEM', path: 'opex', item: { ...cur, ...req.body, id: cur.id } }); res.json({ data: { item: getState().financial.opex.find(x => x.id === req.params.id), seq: r.seq } }); }));
router.delete('/finance/opex/:id', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { const r = await mutate(req, { type: 'FIN_REMOVE_ITEM', path: 'opex', id: req.params.id }); res.json({ data: { ok: r.changed, seq: r.seq } }); }));
router.get('/finance/pnl', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { await ensureState(); const model = domain.financialModel(getState()); res.json({ data: { monthly: model.monthly, totals: model.totals, kpis: model.kpis } }); }));
router.get('/finance/cashflow', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { await ensureState(); const model = domain.financialModel(getState()); res.json({ data: { monthly: model.monthly.map(m => ({ month: m.month, opening: m.cash - m.netCash - (m.financingIn || 0), inflow: m.cashIn, inflowFinancing: m.financingIn || 0, outflow: m.cashOut, net: m.netCash, closing: m.cash })), runway: model.kpis.runway, minCash: model.kpis.minCash } }); }));
router.get('/finance/investment-metrics', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { await ensureState(); const model = domain.financialModel(getState()); res.json({ data: { kpis: model.kpis, totals: model.totals } }); }));
router.get('/finance/scenarios', authenticate, requireRole('director', 'accountant'), asyncRoute(async (req, res) => { await ensureState(); const s = getState(); res.json({ data: { scenarios: s.financialScenarios, activeScenarioId: s.activeScenarioId } }); }));

module.exports = router;
