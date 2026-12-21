const { forbidden, badRequest, conflict, notFound } = require('./errors');
const domain = require('../../shared/domain');

// ===== Разграничение действий =====
// Операционные действия разрешены сотрудникам, финансовые - только директору и бухгалтеру.
const FIN_ACTIONS = new Set([
  'FIN_SET_PATH', 'FIN_PATCH', 'FIN_UPSERT_ITEM', 'FIN_REMOVE_ITEM',
  'FIN_ADD_SCENARIO', 'FIN_UPDATE_SCENARIO', 'FIN_DELETE_SCENARIO', 'SET_ACTIVE_SCENARIO'
]);
const DICT_ACTIONS = new Set(['DICT_UPSERT', 'DICT_REMOVE', 'DICT_REORDER', 'RESET_DICTIONARIES', 'AUDIT_LOG']);

function ownsBooking(state, bookingId, clientId) {
  const b = state.bookings.find(x => x.id === bookingId);
  return b && b.clientId === clientId;
}
function ownsSubscription(state, subId, clientId) {
  const s = state.subscriptions.find(x => x.id === subId);
  return s && s.clientId === clientId;
}

// Возвращает { action } либо бросает 403/400.
// Никогда не доверяем clientId из тела запроса для клиентской роли.
function sanitizeAction(user, input, state) {
  if (!input || typeof input !== 'object' || !input.type) throw badRequest('Action.type обязателен');
  const action = JSON.parse(JSON.stringify(input));
  const role = user.role;

  if (role === 'client') {
    const allowed = new Set([
      'BOOK_CLASS', 'CANCEL_BOOKING', 'FREEZE_SUBSCRIPTION', 'UNFREEZE_SUBSCRIPTION',
      'SELL_SUBSCRIPTION', 'RENEW_SUBSCRIPTION_CLIENT', 'UPSERT', 'READ_NOTIFICATIONS',
      'SCAN_CLIENT_EVENTS', 'CLEAR_PORTAL_FEEDBACK', 'SEND_CLIENT_MESSAGE', 'READ_CLIENT_MESSAGES'
    ]);
    if (!allowed.has(action.type)) throw forbidden('Клиенту недоступно это действие');
    if (action.type === 'BOOK_CLASS') {
      action.clientId = user.sub;
      action.isTrial = false;
      action.bookingId = undefined;
      action.source = 'client';
      action.bookedBy = 'client';
      const ci = state.classInstances.find(c => c.id === action.instanceId);
      if (!ci || ci.status === 'cancelled') throw notFound('Занятие не найдено или отменено');
      if (new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`) < new Date()) throw conflict('Занятие уже прошло', 'CLASS_PASSED');
      const gate = domain.clientSubscriptionGate(state, user.sub);
      if (!gate.ok) throw conflict(
        gate.reason === 'frozen' ? 'Абонемент заморожен' : gate.reason === 'visits' ? 'Закончились визиты по абонементу' : 'У вас нет активного абонемента',
        'NO_SUBSCRIPTION'
      );
    } else if (action.type === 'CANCEL_BOOKING') {
      if (!ownsBooking(state, action.bookingId, user.sub)) throw forbidden('Можно отменить только свою запись');
      const booking = state.bookings.find(b => b.id === action.bookingId);
      if (!['booked', 'waitlist'].includes(booking.status)) throw conflict('Запись уже обработана администратором', 'CONFLICT');
      const ci = state.classInstances.find(c => c.id === booking.classInstanceId);
      if (ci && new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`) < new Date()) throw conflict('Занятие уже прошло', 'CLASS_PASSED');
      const cutoff = Number(state.settings?.clientAuth?.cancelBeforeHours ?? 3);
      if (ci && cutoff > 0) {
        const hoursLeft = (new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`) - Date.now()) / 3600000;
        if (hoursLeft < cutoff) throw conflict(`Отмена доступна не позднее чем за ${cutoff} ч до занятия. Свяжитесь со студией.`, 'CANCEL_TOO_LATE');
      }
      action.clientId = user.sub;
    } else if (action.type === 'FREEZE_SUBSCRIPTION' || action.type === 'UNFREEZE_SUBSCRIPTION') {
      if (!ownsSubscription(state, action.subscriptionId, user.sub)) throw forbidden('Можно заморозить только свой абонемент');
      if (action.type === 'FREEZE_SUBSCRIPTION') {
        if (!action.from || action.from < domain.todayISO()) throw badRequest('Дата начала заморозки не может быть в прошлом');
        const sub = state.subscriptions.find(s => s.id === action.subscriptionId);
        const plan = state.subscriptionPlans.find(p => p.id === sub.planId);
        const days = Math.max(0, domain.diffDays(action.from, action.to));
        const used = (sub.freezeHistory || []).reduce((a, h) => a + (h.days || 0), 0);
        if (!plan?.freezeAllowed) throw badRequest('Тариф не предусматривает заморозку');
        if (days <= 0) throw badRequest('Дата окончания должна быть позже начала');
        if (used + days > (plan.freezeDaysMax || 0)) throw badRequest(`Лимит заморозки: ${plan.freezeDaysMax} дн., уже использовано ${used}`);
        action.clientId = user.sub;
      }
    } else if (action.type === 'SELL_SUBSCRIPTION') {
      if (state.settings?.clientAuth?.allowPurchase !== true) throw forbidden('Покупка через приложение отключена. Оформите абонемент на ресепшн или свяжитесь со студией');
      action.clientId = user.sub;
      const plan = state.subscriptionPlans.find(p => p.id === action.planId && p.active !== false);
      if (!plan) throw badRequest('Тариф не найден');
      let price = plan.price;
      const code = String(action.promoCode || '').trim();
      action.promoCode = '';
      action.promoCodeId = null;
      if (code) {
        const promo = state.promoCodes.find(p => p.code.toLowerCase() === code.toLowerCase());
        const today = domain.todayISO();
        const valid = promo && (!promo.validFrom || promo.validFrom <= today) && (!promo.validUntil || promo.validUntil >= today) && (promo.usageLimit == null || promo.usedCount < promo.usageLimit);
        if (valid) {
          price = Math.max(0, price - Math.round(price * promo.discountPct / 100));
          action.promoCode = promo.code;
          action.promoCodeId = promo.id;
        }
      }
      action.price = price;
      action.method = 'card';
      action.startDate = domain.todayISO();
      action.subscriptionId = undefined;
      action.paymentId = undefined;
      action.autoRenew = false;
    } else if (action.type === 'RENEW_SUBSCRIPTION_CLIENT') {
      if (!ownsSubscription(state, action.subscriptionId, user.sub)) throw forbidden('Чужой абонемент');
      if (state.settings?.clientAuth?.allowPurchase !== true) throw forbidden('Продление через приложение отключено. Обратитесь на ресепшн');
      const plan = state.subscriptionPlans.find(p => p.id === action.planId && p.active !== false);
      if (!plan) throw badRequest('Тариф не найден');
      action.clientId = user.sub;
      action.price = plan.price;
      action.paymentId = undefined;
      action.method = 'card';
    } else if (action.type === 'UPSERT') {
      if (action.collection === 'clients') {
        // Клиент меняет только контактные поля; ФИО и телефон редактирует администратор.
        if (action.item?.id !== user.sub) throw forbidden('Можно изменить только свой профиль');
        const current = state.clients.find(c => c.id === user.sub);
        if (!current) throw forbidden('Профиль не найден');
        const safe = ['email', 'birthDate', 'contactChannel', 'contactValue'];
        const patch = {};
        safe.forEach(k => { if (action.item[k] !== undefined) patch[k] = action.item[k]; });
        if (patch.contactChannel && !['telegram', 'instagram', 'viber', 'whatsapp', 'sms'].includes(patch.contactChannel)) delete patch.contactChannel;
        action.item = { ...current, ...patch };
      } else if (action.collection === 'notifications') {
        const notif = state.notifications.find(n => n.id === action.item?.id);
        const clientUser = state.users.find(u => u.clientId === user.sub);
        if (!notif || (notif.clientId !== user.sub && notif.userId !== clientUser?.id)) throw forbidden('Чужое уведомление');
        action.item = { ...notif, read: true };
      } else if (action.collection === 'reviews') {
        const visit = action.item?.visitId ? state.visits.find(v => v.id === action.item.visitId) : null;
        const booking = action.item?.bookingId ? state.bookings.find(b => b.id === action.item.bookingId) : null;
        if (visit && visit.clientId !== user.sub) throw forbidden('Отзыв можно оставить только по своему посещению');
        if (booking && booking.clientId !== user.sub) throw forbidden('Отзыв можно оставить только по своей записи');
        if (!visit && !booking) throw forbidden('Отзыв должен быть привязан к вашей записи или посещению');
        if (booking && !['attended', 'late'].includes(booking.status)) throw forbidden('Отзыв можно оставить только после посещения');
        const instanceId = visit?.classInstanceId || booking?.classInstanceId;
        const instance = state.classInstances.find(ci => ci.id === instanceId);
        if (!instance) throw forbidden('Не найдено занятие для отзыва');
        const rating = Math.max(1, Math.min(5, Number(action.item.rating) || 5));
        action.item = {
          id: action.item.id || `rv_${Date.now()}`,
          trainerId: instance.trainerId,
          clientId: user.sub,
          bookingId: booking?.id || null,
          visitId: visit?.id || null,
          classInstanceId: instanceId,
          rating,
          text: String(action.item.text || '').slice(0, 1000),
          createdAt: new Date().toISOString(),
          source: 'booking_app'
        };
      } else throw forbidden('Клиенту недоступна эта коллекция');
    } else if (action.type === 'READ_NOTIFICATIONS') {
      action.clientId = user.sub;
      delete action.userId;
    } else if (action.type === 'SCAN_CLIENT_EVENTS') {
      action.clientId = user.sub;
    } else if (action.type === 'SEND_CLIENT_MESSAGE') {
      action.clientId = user.sub;
      action.direction = 'in';
    } else if (action.type === 'READ_CLIENT_MESSAGES') {
      action.clientId = user.sub;
      action.side = 'client';
    }
    return action;
  }

  if (role === 'trainer') {
    if (action.type === 'MARK_ATTENDANCE' || action.type === 'MARK_NO_SHOW' || action.type === 'CORRECT_ATTENDANCE') {
      const booking = state.bookings.find(b => b.id === action.bookingId);
      const instance = booking && state.classInstances.find(ci => ci.id === booking.classInstanceId);
      if (!instance || instance.trainerId !== user.trainerId) throw forbidden('Можно отмечать только свои занятия');
      return action;
    }
    if (action.type === 'ADD_CHAT_MESSAGE') return action;
    throw forbidden('Тренеру недоступно это действие');
  }

  if (role === 'accountant') {
    if (FIN_ACTIONS.has(action.type) || DICT_ACTIONS.has(action.type) || action.type === 'UPSERT' && ['pricingModels', 'subscriptionPlans'].includes(action.collection)) return action;
    throw forbidden('Бухгалтеру доступны только финансовые действия');
  }

  if (role === 'admin') {
    if (FIN_ACTIONS.has(action.type)) {
      // Админ может загружать/подписывать документы бухгалтерии.
      const path = String(action.path || '');
      if (action.type === 'FIN_UPSERT_ITEM' && path === 'accounting.documents') return action;
      throw forbidden('Финансовые настройки доступны директору и бухгалтеру');
    }
    return action;
  }

  if (role === 'director') return action;
  throw forbidden('Неизвестная роль');
}

function actorFromRequest(req) {
  return req.user ? { ...req.user, id: req.user.sub, clientId: req.user.clientId || (req.user.role === 'client' ? req.user.sub : null) } : null;
}

module.exports = { sanitizeAction, actorFromRequest, FIN_ACTIONS, DICT_ACTIONS };
