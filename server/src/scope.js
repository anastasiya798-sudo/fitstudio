const domain = require('../../shared/domain');

// ===== Scoped-срез для клиентского портала =====
// Клиент никогда не получает чужие записи, платежи, абонементы или карточки клиентов.
function scopeStateForClient(state, clientId) {
  const client = state.clients.find(c => c.id === clientId) || null;
  if (!client) return null;
  const today = domain.todayISO();
  const clientUser = state.users.find(u => u.clientId === clientId);
  const ownSubs = state.subscriptions.filter(s => s.clientId === clientId);
  const ownBookings = state.bookings.filter(b => b.clientId === clientId);
  const ownVisits = state.visits.filter(v => v.clientId === clientId);
  const ownPayments = state.payments.filter(p => p.clientId === clientId);
  // Будущие занятия + те, что нужны для истории собственных записей/визитов.
  const ownInstanceIds = new Set([...ownBookings, ...ownVisits].map(x => x.classInstanceId).filter(Boolean));
  const visibleInstances = state.classInstances.filter(ci => ci.date >= today || ownInstanceIds.has(ci.id));
  const activeBookings = state.bookings.filter(b => ['booked', 'attended', 'late'].includes(b.status));
  const instances = visibleInstances.map(ci => {
    const list = activeBookings.filter(b => b.classInstanceId === ci.id);
    const mine = state.bookings.find(b => b.classInstanceId === ci.id && b.clientId === clientId && ['booked', 'waitlist', 'attended', 'late'].includes(b.status));
    const waitPosition = mine && mine.status === 'waitlist'
      ? state.bookings.filter(b => b.classInstanceId === ci.id && b.status === 'waitlist').sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt)).findIndex(b => b.id === mine.id) + 1
      : 0;
    return {
      ...ci,
      bookedCount: list.length,
      waitlistCount: state.bookings.filter(b => b.classInstanceId === ci.id && b.status === 'waitlist').length,
      myBooking: mine ? { id: mine.id, status: mine.status, position: waitPosition } : null
    };
  });
  return {
    meta: state.meta,
    settings: {
      theme: state.settings.theme, currency: state.settings.currency,
      workingHours: state.settings.workingHours, timezone: state.settings.timezone,
      studioName: state.meta.studioName,
      clientAuth: {
        cancelBeforeHours: state.settings?.clientAuth?.cancelBeforeHours ?? 3,
        allowPurchase: state.settings?.clientAuth?.allowPurchase === true
      }
    },
    client,
    clients: [client],
    users: [],
    halls: state.halls,
    trainers: state.trainers.map(t => {
      const list = (state.reviews || []).filter(r => r.trainerId === t.id);
      const avg = list.length ? list.reduce((a, r) => a + Number(r.rating || 0), 0) / list.length : null;
      return {
        id: t.id, name: t.name, description: t.description || '', color: t.color,
        specialization: t.specialization || [], rating: avg ? Math.round(avg * 10) / 10 : (t.rating || null), ratingCount: list.length
      };
    }),
    classTypes: state.classTypes,
    classTemplates: [],
    classInstances: instances,
    subscriptionPlans: state.subscriptionPlans.filter(p => p.active !== false),
    subscriptions: ownSubs,
    bookings: ownBookings,
    visits: ownVisits,
    payments: ownPayments,
    leads: [], campaigns: [], promoCodes: [],
    notifications: state.notifications.filter(n => n.userId === clientUser?.id || n.clientId === clientId).map(n => ({ ...n, userId: null, clientId })),
    dictionaries: {
      specializations: state.dictionaries?.specializations || [],
      leadSources: state.dictionaries?.leadSources || [],
      clientTags: state.dictionaries?.clientTags || [],
      paymentMethods: state.dictionaries?.paymentMethods || [],
      marketingChannels: state.dictionaries?.marketingChannels || [],
      taxRegimes: [],
      clientSegments: []
    },
    reviews: (state.reviews || []).map(r => ({
      id: r.id, trainerId: r.trainerId, rating: r.rating, text: r.text, createdAt: r.createdAt,
      source: r.source, clientId: r.clientId === clientId ? clientId : null,
      clientName: r.clientId === clientId ? 'Вы' : 'Клиент'
    })),
    clientMessages: (state.clientMessages || []).filter(m => m.clientId === clientId),
    financial: undefined, pricingModels: [], financialScenarios: [], activeScenarioId: null,
    chatMessages: []
  };
}

module.exports = { scopeStateForClient };
