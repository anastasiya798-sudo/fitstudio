const prisma = require('./prisma');
const domain = require('../../shared/domain');

// Каноническое состояние домена кэшируется в памяти процесса.
// Один инстанс сервера = один писатель (мутекс ниже), БД — источник истины.
let cache = null;

let chain = Promise.resolve();
function withLock(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

async function ensureState() {
  if (cache) return cache;
  const row = await prisma.appState.findUnique({ where: { id: 1 } });
  if (row) {
    cache = JSON.parse(row.json);
    return cache;
  }
  const seed = domain.createSeed(new Date());
  await prisma.appState.create({ data: { id: 1, json: JSON.stringify(seed), revision: Number(seed.meta?.revision) || 1 } });
  cache = seed;
  return cache;
}

function getState() {
  if (!cache) throw new Error('Состояние ещё не загружено');
  return cache;
}

async function resetState(next) {
  return withLock(async () => {
    const state = next || domain.createSeed(new Date());
    await prisma.appState.upsert({
      where: { id: 1 },
      update: { json: JSON.stringify(state), revision: Number(state.meta?.revision) || 1 },
      create: { id: 1, json: JSON.stringify(state), revision: Number(state.meta?.revision) || 1 }
    });
    cache = state;
    return state;
  });
}

// Снимок сущности для аудита (before/after).
const ENTITY_BY_ACTION = {
  BOOK_CLASS: ['bookings', 'bookingId'], BOOK_CLASS_CLIENT: ['bookings', 'bookingId'],
  CANCEL_BOOKING: ['bookings', 'bookingId'], CANCEL_BOOKING_CLIENT: ['bookings', 'bookingId'],
  LEAVE_WAITLIST: ['bookings', 'bookingId'],
  MARK_ATTENDANCE: ['bookings', 'bookingId'], MARK_NO_SHOW: ['bookings', 'bookingId'],
  SELL_SUBSCRIPTION: ['subscriptions', 'subscriptionId'], BUY_SUBSCRIPTION_CLIENT: ['subscriptions', 'subscriptionId'],
  RENEW_SUBSCRIPTION_CLIENT: ['subscriptions', 'subscriptionId'],
  FREEZE_SUBSCRIPTION: ['subscriptions', 'subscriptionId'], FREEZE_SUBSCRIPTION_CLIENT: ['subscriptions', 'subscriptionId'],
  UNFREEZE_SUBSCRIPTION: ['subscriptions', 'subscriptionId'], CANCEL_SUBSCRIPTION: ['subscriptions', 'subscriptionId'],
  MOVE_INSTANCE: ['classInstances', 'instanceId'], UPDATE_INSTANCE: ['classInstances', 'instanceId'],
  CANCEL_CLASS: ['classInstances', 'instanceId'],
  CHECK_IN: ['visits', 'visitId'],
  UPDATE_PROFILE_CLIENT: ['clients', 'clientId'],
  RATE_TRAINER: ['ratings', null]
};

function entitySnapshot(state, action) {
  const mapping = ENTITY_BY_ACTION[action.type];
  if (!mapping) return null;
  const [collection, idField] = mapping;
  const id = (idField && action[idField]) || action.id || action.item?.id;
  if (!id || !Array.isArray(state[collection])) return null;
  return state[collection].find(x => x.id === id) || null;
}

function entityIdOf(action) {
  return action.id || action.item?.id || action.bookingId || action.instanceId || action.subscriptionId ||
    action.leadId || action.paymentId || action.planId || action.notificationId || action.clientId || null;
}

// Применяет действие reducer'а, сохраняет состояние, пишет Event и AuditLog.
// Возвращает { changed, action, seq?, state }.
async function applyAction(actor, action, meta = {}) {
  return withLock(async () => {
    await ensureState();
    const before = cache;
    const next = domain.reducer(before, action);
    if (!next || next === before) {
      return { changed: false, action, state: before };
    }
    const beforeEntity = entitySnapshot(before, action);
    const afterEntity = entitySnapshot(next, action);
    const eventRow = await prisma.$transaction(async tx => {
      await tx.appState.update({
        where: { id: 1 },
        data: { json: JSON.stringify(next), revision: Number(next.meta?.revision) || 0 }
      });
      const max = await tx.event.aggregate({ _max: { seq: true } });
      const seq = (max._max.seq || 0) + 1;
      const event = await tx.event.create({
        data: {
          seq,
          channel: meta.channel || 'sync',
          event: meta.event || 'action',
          payload: JSON.stringify(action),
          actorId: actor?.id || null,
          actorRole: actor?.role || null,
          targetClientId: meta.targetClientId || null,
          sourceTabId: meta.sourceTabId || null
        }
      });
      await tx.auditLog.create({
        data: {
          userId: actor?.role === 'client' ? null : (actor?.id || null),
          clientId: actor?.role === 'client' ? (actor?.sub || actor?.clientId || null) : (meta.targetClientId || null),
          role: actor?.role || null,
          action: String(action.type || 'UNKNOWN'),
          entityType: meta.entityType || action.collection || action.type || 'unknown',
          entityId: meta.entityId || entityIdOf(action),
          before: beforeEntity ? JSON.stringify(beforeEntity) : null,
          after: afterEntity ? JSON.stringify(afterEntity) : JSON.stringify(action),
          ip: meta.ip || null
        }
      });
      return event;
    });
    cache = next;
    return { changed: true, action, seq: eventRow.seq, state: next };
  });
}

// Чтение событий для догона после reconnect (только сотрудники).
async function eventsSince(since, limit = 200) {
  return prisma.event.findMany({
    where: { seq: { gt: Number(since) || 0 } },
    orderBy: { seq: 'asc' },
    take: Math.min(Number(limit) || 200, 500)
  });
}

module.exports = { ensureState, getState, resetState, applyAction, eventsSince, withLock };
