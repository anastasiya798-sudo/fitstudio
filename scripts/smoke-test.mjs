// Smoke-тест API FitStudio. Запуск: node scripts/smoke-test.mjs
// Требует запущенный сервер (по умолчанию http://127.0.0.1:3000).
const BASE = process.env.BASE || 'http://127.0.0.1:3100';
let failed = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) failed++;
}
async function req(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

const health = await (async () => {
  for (let i = 0; i < 30; i++) {
    try { const r = await req('/api/health'); if (r.status === 200) return r; } catch {}
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error('Сервер не отвечает на ' + BASE);
})();
check('health', health.status === 200 && health.data?.data?.ok === true);

const staffLogin = await req('/api/auth/login', { method: 'POST', body: { email: 'director@studio.ru', password: '1234' } });
check('staff login', staffLogin.status === 200 && !!staffLogin.data?.data?.tokens?.accessToken, 'status ' + staffLogin.status);
const staffToken = staffLogin.data?.data?.tokens?.accessToken;

const staffState = await req('/api/state', { token: staffToken });
const full = staffState.data?.data?.state || staffState.data?.data;
check('staff state', staffState.status === 200 && Array.isArray(full?.clients) && full.clients.length > 1, 'clients ' + full?.clients?.length);

const noAuth = await req('/api/state');
check('state requires auth', noAuth.status === 401, 'status ' + noAuth.status);

const phone = '+375 (29) 555-01-01';
const codeRes = await req('/api/auth/client-code', { method: 'POST', body: { phone } });
check('client-code', codeRes.status === 200 && codeRes.data?.data?.exists === true);

const clientLogin = await req('/api/auth/client-login', { method: 'POST', body: { phone, code: '1234' } });
check('client login', clientLogin.status === 200 && !!clientLogin.data?.data?.tokens?.accessToken, 'status ' + clientLogin.status);
const clientToken = clientLogin.data?.data?.tokens?.accessToken;
const clientId = clientLogin.data?.data?.client?.id;

const clientStateRes = await req('/api/state', { token: clientToken });
const scoped = clientStateRes.data?.data?.state || clientStateRes.data?.data;
check('client scoped state', clientStateRes.status === 200 && scoped?.clients?.length === 1 && scoped.clients[0].id === clientId, 'clients ' + scoped?.clients?.length);
check('client has no finance', !scoped?.financial);
check('client schedule has myBooking field', Array.isArray(scoped?.classInstances) && scoped.classInstances.every(ci => 'myBooking' in ci));
check('client trainers have descriptions', Array.isArray(scoped?.trainers) && scoped.trainers.every(t => 'description' in t));

// Запись на занятие с местами
const openClass = scoped.classInstances.find(ci => ci.status !== 'cancelled' && ci.bookedCount < ci.capacity && !ci.myBooking && new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`) > new Date());
if (openClass) {
  const book = await req('/api/actions', { method: 'POST', token: clientToken, body: { action: { type: 'BOOK_CLASS', instanceId: openClass.id, clientId: 'cl999', opId: 'test_book_' + Date.now() } } });
  check('client books', book.status === 200 && book.data?.data?.changed === true, JSON.stringify(book.data?.data?.action || book.data));
  const after = await req('/api/state', { token: clientToken });
  const st = after.data?.data?.state || after.data?.data;
  const booking = st.bookings.find(b => b.classInstanceId === openClass.id && ['booked', 'waitlist'].includes(b.status));
  check('clientId cannot be spoofed', booking?.clientId === clientId, booking ? 'booking client ' + booking.clientId : 'no booking');
  check('booking source is client', booking?.source === 'client');
  if (booking) {
    const cancel = await req('/api/actions', { method: 'POST', token: clientToken, body: { action: { type: 'CANCEL_BOOKING', bookingId: booking.id, opId: 'test_cancel_' + Date.now() } } });
    check('client cancels', cancel.status === 200 && cancel.data?.data?.changed === true);
  }
} else {
  check('client books', false, 'нет свободного занятия в сиде');
}

const forbiddenAction = await req('/api/actions', { method: 'POST', token: clientToken, body: { action: { type: 'REMOVE', collection: 'clients', id: 'cl2' } } });
check('client cannot remove clients', forbiddenAction.status === 403, 'status ' + forbiddenAction.status);

const trial = await req('/api/public/trial-request', { method: 'POST', body: { firstName: 'Тестова', lastName: 'Анна', phone: '+375 (29) 111-22-33', email: 'test@mail.ru' } });
check('public trial request', trial.status === 200 && trial.data?.data?.changed === true, 'status ' + trial.status);

const audit = await req('/api/audit', { token: staffToken });
check('audit available to director', audit.status === 200 && Array.isArray(audit.data?.data) && audit.data.data.length > 0);

console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
