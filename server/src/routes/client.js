const express = require('express');
const domain = require('../../../shared/domain');
const { authenticate, requireClient } = require('../auth');
const { getState } = require('../state');
const { notFound } = require('../errors');

const router = express.Router();

// Безопасный срез расписания: без имён и id других клиентов.
function safeSchedule(state, clientId, from, to) {
  const today = domain.todayISO();
  const start = from || today;
  const end = to || domain.addDays(today, 20);
  const nowMs = Date.now();
  return state.classInstances
    .filter(ci => ci.date >= start && ci.date <= end)
    .sort((a, b) => (a.date + a.timeStart).localeCompare(b.date + b.timeStart))
    .map(ci => {
      const info = domain.classInfo(state, ci);
      const type = info.type || {};
      const trainer = info.trainer || null;
      const mine = state.bookings
        .filter(b => b.classInstanceId === ci.id && b.clientId === clientId && ['booked', 'waitlist', 'attended', 'late'].includes(b.status))
        .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt))[0] || null;
      const waitSorted = info.wait.slice().sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt));
      const position = mine && mine.status === 'waitlist' ? waitSorted.findIndex(b => b.id === mine.id) + 1 : 0;
      const startMs = new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`).getTime();
      const status = ci.status === 'cancelled' ? 'cancelled' : startMs < nowMs ? 'past' : info.booked.length >= ci.capacity ? 'full' : 'open';
      const trainerRatings = (state.ratings || []).filter(r => r.trainerId === ci.trainerId);
      const avgRating = trainerRatings.length ? trainerRatings.reduce((s, r) => s + r.stars, 0) / trainerRatings.length : (trainer?.rating || null);
      return {
        id: ci.id, date: ci.date, timeStart: ci.timeStart,
        durationMin: type.durationMin || 60,
        classType: { id: type.id, name: type.name, color: type.color, icon: type.icon, description: type.description || '' },
        hall: info.hall ? { id: info.hall.id, name: info.hall.name } : null,
        trainer: trainer ? { id: trainer.id, name: trainer.name, color: trainer.color, description: trainer.description || '', avgRating } : null,
        capacity: ci.capacity, booked: info.booked.length, waitlist: info.wait.length,
        priceSingle: ci.priceSingle || 0, status,
        myBooking: mine ? { id: mine.id, status: mine.status, position } : null
      };
    });
}

router.get('/overview', authenticate, requireClient, async (req, res, next) => {
  try {
    const state = getState();
    const clientId = req.clientId;
    const client = state.clients.find(c => c.id === clientId);
    if (!client) throw notFound('Клиент не найден');
    const clientUser = state.users.find(u => u.clientId === clientId);
    const subscriptions = state.subscriptions.filter(s => s.clientId === clientId).sort((a, b) => b.endDate.localeCompare(a.endDate));
    const bookings = state.bookings.filter(b => b.clientId === clientId);
    const visits = state.visits.filter(v => v.clientId === clientId).sort((a, b) => new Date(b.checkInAt) - new Date(a.checkInAt));
    const payments = state.payments.filter(p => p.clientId === clientId).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const notifications = state.notifications
      .filter(n => n.clientId === clientId || (clientUser && n.userId === clientUser.id))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 50);
    const ratings = (state.ratings || []).filter(r => r.clientId === clientId);
    res.json({
      data: {
        client,
        subscriptions,
        bookings,
        visits,
        payments,
        notifications,
        ratings,
        plans: state.subscriptionPlans.filter(p => p.active !== false),
        schedule: safeSchedule(state, clientId),
        dictionaries: {
          cancelReasons: state.dictionaries?.cancelReasons || [],
          clientTags: state.dictionaries?.clientTags || [],
          paymentMethods: state.dictionaries?.paymentMethods || []
        },
        studio: { name: state.meta?.studioName || 'FitStudio' },
        serverTime: new Date().toISOString()
      }
    });
  } catch (e) { next(e); }
});

router.get('/schedule', authenticate, requireClient, async (req, res, next) => {
  try {
    const state = getState();
    res.json({ data: { schedule: safeSchedule(state, req.clientId, req.query.from, req.query.to) } });
  } catch (e) { next(e); }
});

router.get('/plans', authenticate, requireClient, async (req, res, next) => {
  try {
    res.json({ data: { plans: getState().subscriptionPlans.filter(p => p.active !== false) } });
  } catch (e) { next(e); }
});

module.exports = router;
module.exports.safeSchedule = safeSchedule;
