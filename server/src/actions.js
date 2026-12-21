const domain = require('../../shared/domain');
const { getState, applyAction } = require('./state');
const { broadcastStaffAction, broadcastClientInvalidate } = require('./ws');
const { badRequest, forbidden } = require('./errors');
const config = require('./config');

const now = () => new Date().toISOString();

// Действия, доступные клиенту через портал.
const CLIENT_ACTIONS = new Set([
  'BOOK_CLASS_CLIENT', 'CANCEL_BOOKING_CLIENT', 'LEAVE_WAITLIST',
  'FREEZE_SUBSCRIPTION_CLIENT', 'UNFREEZE_SUBSCRIPTION', 'BUY_SUBSCRIPTION_CLIENT', 'RENEW_SUBSCRIPTION_CLIENT',
  'UPDATE_PROFILE_CLIENT', 'MARK_NOTIFICATION_READ', 'READ_NOTIFICATIONS', 'RATE_TRAINER',
  'SCAN_CLIENT_EVENTS', 'CLEAR_PORTAL_FEEDBACK'
]);

function checkPromo(state, code, price) {
  if (!code || !String(code).trim()) return { ok: false, empty: true };
  const p = state.promoCodes.find(x => x.code.toLowerCase() === String(code).trim().toLowerCase());
  const today = domain.todayISO();
  if (!p) return { ok: false, text: 'Промокод не найден' };
  if (p.validFrom && p.validFrom > today) return { ok: false, text: 'Промокод ещё не действует' };
  if (p.validUntil && p.validUntil < today) return { ok: false, text: 'Срок действия промокода истёк' };
  if (p.usageLimit != null && p.usedCount >= p.usageLimit) return { ok: false, text: 'Лимит использований исчерпан' };
  return { ok: true, promo: p, discount: Math.round(price * (p.discountPct / 100)), text: `−${p.discountPct}%` };
}

// Клиентские действия: принудительно подставляем clientId из токена,
// проверяем владение сущностями и считаем цены на сервере.
function normalizeClientAction(actor, raw) {
  const state = getState();
  const action = { ...raw };
  const clientId = actor.sub;
  action.clientId = clientId;
  if (!CLIENT_ACTIONS.has(action.type)) throw forbidden(`Действие «${action.type}» недоступно клиенту`);
  switch (action.type) {
    case 'BOOK_CLASS_CLIENT':
      if (!action.instanceId) throw badRequest('Не указано занятие');
      break;
    case 'CANCEL_BOOKING_CLIENT':
    case 'LEAVE_WAITLIST': {
      const b = state.bookings.find(x => x.id === action.bookingId);
      if (!b || b.clientId !== clientId) throw forbidden('Чужая запись');
      break;
    }
    case 'FREEZE_SUBSCRIPTION_CLIENT': {
      const s = state.subscriptions.find(x => x.id === action.subscriptionId);
      if (!s || s.clientId !== clientId) throw forbidden('Чужой абонемент');
      break;
    }
    case 'UNFREEZE_SUBSCRIPTION': {
      const s = state.subscriptions.find(x => x.id === action.subscriptionId);
      if (!s || s.clientId !== clientId) throw forbidden('Чужой абонемент');
      break;
    }
    case 'RENEW_SUBSCRIPTION_CLIENT': {
      const s = state.subscriptions.find(x => x.id === action.subscriptionId);
      if (!s || s.clientId !== clientId) throw forbidden('Чужой абонемент');
      const plan = state.subscriptionPlans.find(p => p.id === action.planId);
      if (!plan) throw badRequest('Тариф не найден');
      action.price = plan.price;
      break;
    }
    case 'BUY_SUBSCRIPTION_CLIENT': {
      const plan = state.subscriptionPlans.find(p => p.id === action.planId);
      if (!plan || plan.active === false) throw badRequest('Тариф не найден');
      let price = plan.price;
      if (action.promoCode) {
        const promo = checkPromo(state, action.promoCode, price);
        if (promo.ok) { price = Math.max(0, price - promo.discount); action.promoCodeId = promo.promo.id; action.promoCode = promo.promo.code; }
        else { action.promoCodeId = null; }
      }
      action.price = price;
      action.startDate = domain.todayISO();
      action.method = 'card';
      break;
    }
    case 'UPDATE_PROFILE_CLIENT':
      action.patch = { email: action.patch?.email, birthDate: action.patch?.birthDate };
      break;
    case 'MARK_NOTIFICATION_READ': {
      const n = state.notifications.find(x => x.id === action.notificationId);
      const clientUser = state.users.find(u => u.clientId === clientId);
      if (!n || (n.clientId !== clientId && (!clientUser || n.userId !== clientUser.id))) throw forbidden('Чужое уведомление');
      break;
    }
    case 'READ_NOTIFICATIONS':
      action.clientId = clientId;
      delete action.userId;
      break;
    case 'RATE_TRAINER':
      action.clientId = clientId;
      break;
    case 'SCAN_CLIENT_EVENTS':
      action.clientId = clientId;
      break;
    default:
      break;
  }
  return action;
}

// Ограничения для сотрудников (см. матрицу прав в README).
function guardStaff(actor, action) {
  const role = actor.role;
  const t = action.type;
  if (role === 'director') return;
  if (role === 'admin') {
    if (['RESET', 'IMPORT_STATE', 'SET_META', 'AUDIT_LOG', 'REFUND_PAYMENT'].includes(t)) throw forbidden();
    if (t.startsWith('FIN_') || t.startsWith('DICT_') || t === 'SET_ACTIVE_SCENARIO' || t === 'RESET_DICTIONARIES') throw forbidden();
    if (t === 'SET_SETTINGS') {
      const keys = Object.keys(action.patch || {});
      if (keys.some(k => k !== 'theme')) throw forbidden('Администратор может менять только тему оформления');
    }
    if (['UPSERT', 'REMOVE'].includes(t) && ['users', 'subscriptionPlans'].includes(action.collection)) throw forbidden('Нет прав на изменение этого раздела');
    return;
  }
  if (role === 'trainer') {
    if (t === 'SET_SETTINGS') {
      const keys = Object.keys(action.patch || {});
      if (keys.every(k => k === 'theme')) return;
      throw forbidden();
    }
    if (!['MARK_ATTENDANCE', 'MARK_NO_SHOW', 'ADD_CHAT_MESSAGE', 'READ_NOTIFICATIONS', 'MARK_NOTIFICATION_READ'].includes(t)) throw forbidden();
    if (['MARK_ATTENDANCE', 'MARK_NO_SHOW'].includes(t)) {
      const state = getState();
      const b = state.bookings.find(x => x.id === action.bookingId);
      const ci = b && state.classInstances.find(x => x.id === b.classInstanceId);
      if (!ci || ci.trainerId !== actor.trainerId) throw forbidden('Можно отмечать только свои занятия');
    }
    return;
  }
  if (role === 'accountant') {
    if (t === 'SET_SETTINGS') {
      const keys = Object.keys(action.patch || {});
      if (keys.every(k => k === 'theme')) return;
      throw forbidden();
    }
    if (t.startsWith('FIN_') || ['SET_ACTIVE_SCENARIO', 'ADD_CHAT_MESSAGE', 'READ_NOTIFICATIONS', 'MARK_NOTIFICATION_READ'].includes(t)) return;
    throw forbidden();
  }
  if (role === 'client') return; // обрабатывается normalizeClientAction
  throw forbidden('Неизвестная роль');
}

function actorName(actor) {
  return actor.name || actor.email || actor.id;
}

// Основная точка входа для мутаций.
// opts: { sourceTabId, ip, channel, skipBroadcast }
async function performAction(actor, rawAction, opts = {}) {
  if (!rawAction || typeof rawAction !== 'object' || typeof rawAction.type !== 'string') throw badRequest('Некорректное действие');
  let action = { ...rawAction, at: rawAction.at || now() };
  delete action._remote;

  if (actor.role === 'client') {
    action = normalizeClientAction(actor, action);
  } else {
    guardStaff(actor, action);
  }
  action.actorId = actor.role === 'client' ? `client:${actor.sub}` : actor.id;

  const targetClientId = action.clientId || null;
  const result = await applyAction(actor, action, {
    channel: 'sync', event: 'action', targetClientId,
    sourceTabId: opts.sourceTabId || null, ip: opts.ip || null
  });

  if (result.changed && !opts.skipBroadcast) {
    broadcastStaffAction({ action, seq: result.seq, actor: { id: actor.id, role: actor.role, name: actorName(actor) }, sourceTabId: opts.sourceTabId || null });
    broadcastClientInvalidate({ seq: result.seq, reason: action.type });
  }
  return { changed: result.changed, seq: result.seq || null, action };
}

// Публичная заявка на пробное (без авторизации, с экрана входа портала).
async function publicTrialRequest(payload, opts = {}) {
  const firstName = String(payload.firstName || '').trim().slice(0, 80);
  const lastName = String(payload.lastName || '').trim().slice(0, 80);
  const phone = String(payload.phone || '').trim().slice(0, 40);
  const email = String(payload.email || '').trim().slice(0, 120);
  const contactChannel = ['telegram', 'instagram', 'viber', 'whatsapp', 'sms'].includes(payload.contactChannel) ? payload.contactChannel : 'telegram';
  const contactValue = String(payload.contactValue || '').trim().slice(0, 120);
  if (!firstName || !domain.isValidPhone(phone)) throw badRequest('Укажите имя и телефон');
  if (email && !domain.isValidEmail(email)) throw badRequest('Некорректный email');
  const actor = { id: 'portal', role: 'client', sub: 'public', name: 'Клиентский портал' };
  const action = { type: 'PORTAL_TRIAL_REQUEST', firstName, lastName, phone, email, contactChannel, contactValue, at: now(), actorId: 'portal' };
  const result = await applyAction(actor, action, { channel: 'sync', event: 'action', ip: opts.ip || null });
  if (result.changed) {
    broadcastStaffAction({ action, seq: result.seq, actor: { id: 'portal', role: 'client', name: 'Клиентский портал' }, sourceTabId: null });
  }
  return { changed: result.changed, seq: result.seq || null };
}

// Публичная регистрация клиента в портале (без авторизации).
// Верификация телефона обрабатывается в routes/auth.js по настройкам студии.
async function publicRegisterClient(payload) {
  const actor = { id: 'portal', role: 'client', sub: 'public', name: 'Клиентский портал' };
  const action = {
    type: 'REGISTER_CLIENT', clientId: payload.clientId, client: {
      firstName: payload.firstName, lastName: payload.lastName, phone: payload.phone, email: payload.email,
      contactChannel: payload.contactChannel, contactValue: payload.contactValue
    },
    at: now(), actorId: 'portal'
  };
  const result = await applyAction(actor, action, { channel: 'sync', event: 'action' });
  if (result.changed) {
    broadcastStaffAction({ action, seq: result.seq, actor: { id: 'portal', role: 'client', name: 'Клиентский портал' }, sourceTabId: null });
  }
  return { changed: result.changed, seq: result.seq || null };
}

module.exports = { performAction, publicTrialRequest, publicRegisterClient, CLIENT_ACTIONS, checkPromo };
