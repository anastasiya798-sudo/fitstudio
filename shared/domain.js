// AUTO-GENERATED: node scripts/extract-domain.mjs
// Доменное ядро FitStudio, общее для браузера и сервера.
// Не редактируйте вручную: правки вносятся в admin/index.html, затем скрипт перезапускается.
// В браузере файл не используется (у admin/index.html своя встроенная копия).

const TOKENS_KEY = 'fitstudio_admin_tokens';
const API_BASE = '';
const SERVER_MODE = true; // админка v3 работает от сервера FitStudio (REST + WebSocket)
const SCHEMA_VERSION = 1;
const DEMO_PASSWORD = '1234';
// SHA-256("1234")
const DEMO_PASSWORD_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
const DAY_MS = 86400000;
const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEKDAYS_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const cx = (...a) => a.filter(Boolean).join(' ');
const pad2 = n => String(n).padStart(2, '0');
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const sum = (a, f = x => x) => (a || []).reduce((s, x) => s + (Number(f(x)) || 0), 0);
const uniq = a => Array.from(new Set(a));
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

function isoDate(d) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
}
function parseISO(s) {
  if (!s) return null;
  if (s instanceof Date) return new Date(s.getFullYear(), s.getMonth(), s.getDate());
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
const todayISO = () => isoDate(new Date());
const nowISO = () => new Date().toISOString();
function addDays(s, n) {
  const d = parseISO(s) || new Date();
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
function diffDays(a, b) {
  const x = parseISO(a), y = parseISO(b);
  if (!x || !y) return 0;
  return Math.round((y - x) / DAY_MS);
}
function startOfWeek(s) {
  const d = parseISO(s) || new Date();
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return isoDate(d);
}
function endOfWeek(s) { return addDays(startOfWeek(s), 6); }
function startOfMonth(s) {
  const d = parseISO(s) || new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`;
}
function endOfMonth(s) {
  const d = parseISO(s) || new Date();
  return isoDate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}
function monthKey(s) { return String(s || '').slice(0, 7); }
function monthLabel(key, short = false) {
  if (!key) return '';
  const [y, m] = key.split('-').map(Number);
  return `${short ? MONTHS_SHORT[m - 1] : MONTHS[m - 1]}${short ? '' : ' ' + y}`;
}
function fmtDate(s, withYear = false) {
  if (!s) return '—';
  const d = parseISO(s);
  if (!d || isNaN(d)) return '—';
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
}
function fmtDateShort(s) {
  if (!s) return '—';
  const d = parseISO(s);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;
}
function fmtDateTime(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (isNaN(d)) return fmtDate(s);
  return `${fmtDateShort(isoDate(d))} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function fmtTime(s) { return s ? String(s).slice(0, 5) : '—'; }
function money(n, currency = 'р') {
  const v = Math.round(Number(n) || 0);
  return new Intl.NumberFormat('ru-RU').format(v) + ' ' + currency;
}
function compactMoney(n, currency = 'р') {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1000000) return (v / 1000000).toFixed(1).replace('.0', '') + ' млн ' + currency;
  if (Math.abs(v) >= 1000) return Math.round(v / 1000) + ' тыс ' + currency;
  return Math.round(v) + ' ' + currency;
}
function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
}
function plural(n, one, few, many) {
  const x = Math.abs(n) % 100, y = x % 10;
  if (x > 10 && x < 20) return many;
  if (y > 1 && y < 5) return few;
  if (y === 1) return one;
  return many;
}
function normalizePhone(v) { return String(v || '').replace(/\D/g, ''); }
function byPhoneDigits(v) { let n = normalizePhone(v); if (n.startsWith('80')) n = '375' + n.slice(2); else if (n.length === 9) n = '375' + n; else if (n.startsWith('0') && n.length === 10) n = '375' + n.slice(1); return n; }
function isValidPhone(v) { const n = byPhoneDigits(v); return n.length === 12 && n.startsWith('375'); }
function isValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()); }
function phoneDigits(v) { return byPhoneDigits(v); }
function formatPhoneInput(v) {
  const n = byPhoneDigits(v).slice(0, 12);
  if (!n) return '';
  if (!n.startsWith('375')) return '+' + n; // код страны ещё вводится (или чужой) — не подменяем
  const rest = n.slice(3);
  let out = '+375';
  if (rest.length) out += ' (' + rest.slice(0, 2);
  if (rest.length >= 2) out += ') ' + rest.slice(2, 5);
  if (rest.length >= 5) out += '-' + rest.slice(5, 7);
  if (rest.length >= 7) out += '-' + rest.slice(7, 9);
  return out;
}
function timeToMin(t) {
  const [h, m] = String(t || '00:00').slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
function minToTime(m) { return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`; }
function rangesOverlap(a1, a2, b1, b2) { return a1 < b2 && b1 < a2; }
function weekdayKey(date) { return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][(parseISO(date) || new Date()).getDay()]; }
function weekdayIndex(date) { const d = (parseISO(date) || new Date()).getDay(); return d === 0 ? 7 : d; }
function uid(prefix = 'id') {
  const r = (crypto && crypto.randomUUID) ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${r}`;
}
function opId() { return uid('op'); }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function ri(rng, min, max) { return Math.floor(rng() * (max - min + 1)) + min; }
function weighted(rng, items) {
  const total = sum(items, x => x[1]);
  let r = rng() * total;
  for (const [v, w] of items) { r -= w; if (r <= 0) return v; }
  return items[items.length - 1][0];
}
async function sha256(text) {
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { console.warn('WebCrypto недоступен', e); }
  // Fallback только для окружений без WebCrypto (file:// в старых браузерах)
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}
function toCSV(rows, headers) {
  const esc = v => {
    const s = v == null ? '' : String(v);
    return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const head = headers ? headers.map(esc).join(';') : (rows[0] ? Object.keys(rows[0]).map(esc).join(';') : '');
  const body = rows.map(r => (Array.isArray(r) ? r : Object.values(r)).map(esc).join(';')).join('\n');
  return '\uFEFF' + head + '\n' + body;
}
function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = reject;
    r.readAsText(file);
  });
}
function useDebounced(value, delay = 200) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}
function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia ? window.matchMedia(query).matches : false);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query);
    const fn = e => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn);
    return () => mq.removeEventListener ? mq.removeEventListener('change', fn) : mq.removeListener(fn);
  }, [query]);
  return matches;
}
function useCountUp(target, duration = 650) {
  const [value, setValue] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current || 0;
    const to = Number(target) || 0;
    prev.current = to;
    if (Math.abs(to - from) < 0.0001) { setValue(to); return; }
    let raf = 0; const start = performance.now();
    const tick = t => {
      const p = clamp((t - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}
function useHashRoute() {
  const parse = () => {
    const raw = decodeURIComponent((location.hash || '').replace(/^#/, ''));
    const [path, qs] = raw.split('?');
    const [section, id] = path.split('/').filter(Boolean);
    const query = {};
    new URLSearchParams(qs || '').forEach((v, k) => { query[k] = v; });
    return { section: section || '', id: id || '', query };
  };
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const fn = () => setRoute(parse());
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return route;
}
function navigate(section, id = '', query = {}, replace = false) {
  const q = Object.entries(query || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  const hash = `#${section || ''}${id ? '/' + encodeURIComponent(id) : ''}${q ? '?' + q : ''}`;
  if (replace) history.replaceState(null, '', hash);
  else if (location.hash !== hash) location.hash = hash;
  else window.dispatchEvent(new HashChangeEvent('hashchange'));
}
function openDrawer(section, id, query) { navigate(section, id, query); }
function closeDrawer(section, query) { navigate(section, '', query || {}); }

// ===== ГЛОБАЛЬНЫЙ СТЕК OVERLAY (Esc закрывает только верхний) =====
const overlayStack = [];
function useEscape(onClose, active = true) {
  const cb = useRef(onClose);
  cb.current = onClose;
  useEffect(() => {
    if (!active) return;
    const entry = () => cb.current && cb.current();
    overlayStack.push(entry);
    const fn = e => {
      if (e.key === 'Escape' && overlayStack[overlayStack.length - 1] === entry) {
        e.preventDefault();
        entry();
      }
    };
    document.addEventListener('keydown', fn);
    return () => {
      document.removeEventListener('keydown', fn);
      const i = overlayStack.indexOf(entry);
      if (i >= 0) overlayStack.splice(i, 1);
    };
  }, [active]);
}

// ===== СПРАВОЧНИКИ СТАТУСОВ =====
const CLIENT_STATUS = {
  lead: { label: 'Лид', tone: 'gray', color: '#94a3b8' },
  trial: { label: 'Пробное', tone: 'sky', color: '#0ea5e9' },
  active: { label: 'Активный', tone: 'green', color: '#10b981' },
  sleeping: { label: 'Спящий', tone: 'amber', color: '#f59e0b' },
  churned: { label: 'Ушедший', tone: 'red', color: '#f43f5e' },
  frozen: { label: 'Заморожен', tone: 'violet', color: '#8b5cf6' }
};
const SUB_STATUS = {
  active: { label: 'Активен', tone: 'green' },
  frozen: { label: 'Заморожен', tone: 'violet' },
  expired: { label: 'Истёк', tone: 'gray' },
  cancelled: { label: 'Отменён', tone: 'red' },
  draft: { label: 'Черновик', tone: 'amber' }
};
const BOOKING_STATUS = {
  booked: { label: 'Записан', tone: 'sky' },
  attended: { label: 'Пришёл', tone: 'green' },
  late: { label: 'Опоздал', tone: 'amber' },
  missed: { label: 'Не пришёл', tone: 'red' },
  cancelled: { label: 'Отменён', tone: 'gray' },
  waitlist: { label: 'Лист ожидания', tone: 'violet' }
};
const LEAD_STAGES = [
  { id: 'new', label: 'Новые', color: '#64748b' },
  { id: 'contacted', label: 'Связались', color: '#0ea5e9' },
  { id: 'trial', label: 'Пробное', color: '#8b5cf6' },
  { id: 'customer', label: 'Купили', color: '#10b981' },
  { id: 'rejected', label: 'Отказ', color: '#f43f5e' }
];
const SOURCES = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'site', label: 'Сайт' },
  { id: 'referral', label: 'Рекомендация' },
  { id: 'ads', label: 'Реклама' },
  { id: 'walkin', label: 'Пришёл сам' },
  { id: 'other', label: 'Другое' }
];
const sourceLabel = id => (SOURCES.find(s => s.id === id) || {}).label || id || '—';

// ===== СИДИРОВАНИЕ (детерминированный baseline) =====
function createSeed(now = new Date()) {
  const rng = mulberry32(0xF1757A);
  const today = isoDate(now);
  const at = now.toISOString();
  const id = (p, n) => `${p}${n}`;

  const users = [
    { id: 'u_director', email: 'director@studio.ru', passwordHash: DEMO_PASSWORD_HASH, name: 'Смирнова Анна', role: 'director', avatarColor: '#6366f1' },
    { id: 'u_admin', email: 'admin@studio.ru', passwordHash: DEMO_PASSWORD_HASH, name: 'Козлова Мария', role: 'admin', avatarColor: '#8b5cf6' },
    { id: 'u_trainer', email: 'trainer@studio.ru', passwordHash: DEMO_PASSWORD_HASH, name: 'Иванов Дмитрий', role: 'trainer', avatarColor: '#10b981', trainerId: 'tr1' },
    { id: 'u_client', email: 'client@studio.ru', passwordHash: DEMO_PASSWORD_HASH, name: 'Петрова Ольга', role: 'client', avatarColor: '#f59e0b', clientId: 'cl1' },
    { id: 'u_accountant', email: 'accountant@studio.ru', passwordHash: DEMO_PASSWORD_HASH, name: 'Фёдорова Ирина', role: 'accountant', avatarColor: '#0ea5e9' }
  ];

  const halls = [
    { id: 'h1', name: 'Большой зал', capacity: 25, type: 'group' },
    { id: 'h2', name: 'Зал йоги', capacity: 15, type: 'yoga' },
    { id: 'h3', name: 'Тренажёрный зал', capacity: 40, type: 'gym' }
  ];

  const baseSchedule = {
    mon: ['08:00-13:00', '17:00-22:00'], tue: ['09:00-14:00', '17:00-21:00'],
    wed: ['08:00-12:00', '16:00-22:00'], thu: ['09:00-13:00', '18:00-21:00'],
    fri: ['08:00-13:00', '16:00-20:00'], sat: ['09:00-14:00'], sun: []
  };
  const trainers = [
    { id: 'tr1', name: 'Иванов Дмитрий', phone: '+375 (29) 101-22-33', email: 'ivanov@studio.ru', specialization: ['yoga', 'stretching'], hourlyRate: 2200, commissionPct: 0.3, color: '#10b981', photo: null, rating: 4.8, description: 'Сертифицированный инструктор по хатха- и виньяса-йоге, 8 лет практики. Работает с новичками и продвинутыми, уделяет внимание дыханию и безопасной технике.', schedule: baseSchedule },
    { id: 'tr2', name: 'Соколова Мария', phone: '+375 (29) 102-22-34', email: 'sokolova@studio.ru', specialization: ['pilates', 'yoga'], hourlyRate: 2000, commissionPct: 0.25, color: '#a855f7', photo: null, rating: 4.9, description: 'Специалист по пилатесу и реабилитационному движению. Помогает укрепить кор и восстановиться после травм, ведёт бережные занятия для спины.', schedule: baseSchedule },
    { id: 'tr3', name: 'Кузнецов Артём', phone: '+375 (29) 103-22-35', email: 'kuznetsov@studio.ru', specialization: ['crossfit', 'functional'], hourlyRate: 2600, commissionPct: 0.35, color: '#f59e0b', photo: null, rating: 4.6, description: 'Тренер по кроссфиту и функциональному тренингу. Готовит к соревнованиям, выстраивает силовую базу и следит за восстановлением.', schedule: baseSchedule },
    { id: 'tr4', name: 'Лебедева Анна', phone: '+375 (29) 104-22-36', email: 'lebedeva@studio.ru', specialization: ['hiit', 'functional'], hourlyRate: 2400, commissionPct: 0.3, color: '#f43f5e', photo: null, rating: 4.7, description: 'Энергичный HIIT-тренер. Строит интервальные программы под уровень клиента, совмещает кардио, силу и мобильность.', schedule: baseSchedule },
    { id: 'tr5', name: 'Морозов Сергей', phone: '+375 (29) 105-22-37', email: 'morozov@studio.ru', specialization: ['gym', 'crossfit'], hourlyRate: 2300, commissionPct: 0.3, color: '#0ea5e9', photo: null, rating: 4.5, description: 'Инструктор тренажёрного зала с опытом силовых тренировок. Составляет сплиты, учит технике базовых упражнений и работает с реабилитацией коленей.', schedule: baseSchedule }
  ];

  const classTypes = [
    { id: 'ct1', name: 'Йога', durationMin: 60, difficulty: 'beginner', color: '#10b981', icon: 'spa', description: 'Мягкая практика асан, дыхания и расслабления. Подходит для восстановления и гибкости.' },
    { id: 'ct2', name: 'HIIT', durationMin: 45, difficulty: 'advanced', color: '#f43f5e', icon: 'flame', description: 'Высокоинтенсивные интервалы: короткие пики нагрузки и восстановление. Сжигает калории и тренирует сердце.' },
    { id: 'ct3', name: 'Пилатес', durationMin: 50, difficulty: 'beginner', color: '#a855f7', icon: 'activity', description: 'Работа с глубокими мышцами кора, осанкой и контролем движения. Бережно для спины.' },
    { id: 'ct4', name: 'Стретчинг', durationMin: 60, difficulty: 'beginner', color: '#06b6d4', icon: 'stretch-horizontal', description: 'Динамическая и статическая растяжка всего тела, улучшение подвижности суставов.' },
    { id: 'ct5', name: 'Кроссфит', durationMin: 60, difficulty: 'advanced', color: '#f59e0b', icon: 'dumbbell', description: 'Функциональные комплексы с гирями, штангой и собственным весом. Сила, выносливость, темп.' },
    { id: 'ct6', name: 'Функциональный', durationMin: 45, difficulty: 'intermediate', color: '#6366f1', icon: 'zap', description: 'Движения из повседневной жизни: приседы, тяги, переноски, работа на баланс и координацию.' }
  ];

  const templateDefs = [
    ['ct1', 'h2', 'tr1', 1, '09:00', 15, 800],
    ['ct2', 'h1', 'tr4', 1, '18:00', 20, 600],
    ['ct3', 'h2', 'tr2', 1, '11:00', 14, 700],
    ['ct5', 'h1', 'tr3', 2, '07:30', 18, 750],
    ['ct1', 'h2', 'tr1', 2, '19:00', 15, 800],
    ['ct6', 'h3', 'tr3', 3, '10:00', 20, 650],
    ['ct2', 'h1', 'tr4', 3, '19:30', 20, 600],
    ['ct4', 'h2', 'tr2', 4, '09:30', 16, 700],
    ['ct5', 'h1', 'tr5', 4, '18:30', 18, 750],
    ['ct3', 'h2', 'tr2', 5, '12:00', 14, 700],
    ['ct1', 'h2', 'tr1', 6, '10:00', 15, 800],
    ['ct6', 'h1', 'tr4', 6, '12:00', 22, 650]
  ];
  const classTemplates = templateDefs.map((d, i) => ({
    id: id('cls', i + 1), classTypeId: d[0], hallId: d[1], trainerId: d[2], weekday: d[3],
    timeStart: d[4], capacity: d[5], priceSingle: d[6], description: classTypes.find(t => t.id === d[0])?.description || '', active: true
  }));

  const classInstances = [];
  let ciN = 0;
  const mkInstance = (tpl, date, opts = {}) => {
    ciN++;
    return {
      id: id('ci', ciN), templateId: tpl.id, classTypeId: tpl.classTypeId, date,
      trainerId: opts.trainerId || tpl.trainerId, hallId: opts.hallId || tpl.hallId,
      timeStart: opts.timeStart || tpl.timeStart, capacity: opts.capacity || tpl.capacity,
      priceSingle: tpl.priceSingle, description: tpl.description || '', status: 'scheduled'
    };
  };
  // 30 инстансов на ближайшие 2 недели
  for (let offset = 0; offset < 16 && classInstances.length < 30; offset++) {
    const d = addDays(today, offset);
    const wd = weekdayIndex(d);
    classTemplates.filter(t => t.weekday === wd).forEach(t => {
      if (classInstances.length < 30) classInstances.push(mkInstance(t, d));
    });
  }
  // Исторические занятия для записей/посещаемости
  for (let offset = -14; offset < 0; offset += 2) {
    const d = addDays(today, offset);
    const wd = weekdayIndex(d);
    const t = classTemplates.find(t => t.weekday === wd) || classTemplates[0];
    classInstances.push(mkInstance(t, d));
  }
  // Немного "горячих" занятий с маленькой ёмкостью, чтобы в демо были full/almost-full
  const futureInstances = classInstances.filter(ci => ci.date >= today);
  if (futureInstances[2]) futureInstances[2].capacity = 10;
  if (futureInstances[9]) futureInstances[9].capacity = 12;
  if (futureInstances[16]) futureInstances[16].capacity = 8;

  const surnames = ['Петрова', 'Сидоров', 'Кузнецова', 'Смирнов', 'Волкова', 'Морозов', 'Новикова', 'Фёдоров', 'Соколова', 'Иванов', 'Михайлова', 'Козлов', 'Павлова', 'Семёнов', 'Голубева', 'Виноградов', 'Богданова', 'Орлов', 'Киселёва', 'Макаров', 'Андреева', 'Крылов', 'Никитина', 'Титов', 'Егорова', 'Захаров', 'Мельникова', 'Белов', 'Комарова', 'Гусев'];
  const femaleNames = ['Ольга', 'Анна', 'Мария', 'Екатерина', 'Наталья', 'Ирина', 'Татьяна', 'Светлана', 'Юлия', 'Алина', 'Ксения', 'Полина', 'Дарья', 'Елена', 'Виктория'];
  const maleNames = ['Иван', 'Дмитрий', 'Алексей', 'Сергей', 'Андрей', 'Павел', 'Михаил', 'Артём', 'Никита', 'Максим', 'Роман', 'Егор', 'Владимир', 'Кирилл', 'Глеб'];
  const tagPool = ['vip', 'morning', 'evening', 'yoga', 'corporate', 'online', 'family'];
  const clientSources = ['instagram', 'site', 'referral', 'ads', 'walkin'];
  const clients = [];
  for (let i = 0; i < 60; i++) {
    const female = i === 0 ? true : i % 2 === 0;
    const firstName = i === 0 ? 'Ольга' : (female ? femaleNames[(i * 7) % femaleNames.length] : maleNames[(i * 5) % maleNames.length]);
    const lastName = i === 0 ? 'Петрова' : surnames[i % surnames.length];
    const gender = female ? 'f' : 'm';
    const createdDaysAgo = i < 50 ? ri(rng, 90, 420) : ri(rng, 3, 70);
    const tags = [];
    if (rng() < .18) tags.push('vip');
    if (rng() < .35) tags.push(gender === 'f' ? 'morning' : 'evening');
    if (i < 30 && rng() < .3) tags.push('yoga');
    if (rng() < .12) tags.push('corporate');
    const bMonth = ri(rng, 1, 12), bDay = ri(rng, 1, 28);
    let birthDate = `19${ri(rng, 78, 99)}-${pad2(bMonth)}-${pad2(bDay)}`;
    // несколько дней рождения в ближайшие дни
    if (i < 7) {
      const bd = addDays(today, i - 2).slice(5);
      birthDate = `19${ri(rng, 82, 98)}-${bd}`;
    }
    clients.push({
      id: `cl${i + 1}`, firstName, lastName, phone: formatPhoneInput('29' + String(1000000 + i * 73019).slice(0, 7)),
      email: `client${i + 1}@mail.ru`, birthDate, gender, photo: null,
      source: i === 0 ? 'instagram' : clientSources[i % clientSources.length],
      status: i < 30 ? 'active' : i < 40 ? 'sleeping' : i < 50 ? 'churned' : i < 55 ? 'trial' : 'lead',
      tags, notes: i % 5 === 0 ? 'Предпочитает утренние занятия. Следить за продлением.' : '',
      createdAt: addDays(today, -createdDaysAgo), lifetimeValue: 0, nextVisit: null, visitsCount: 0
    });
  }
  // Первый клиент соответствует демо-пользователю client@studio.ru
  clients[0].firstName = 'Ольга'; clients[0].lastName = 'Петрова'; clients[0].phone = '+375 (29) 555-01-01';
  clients[0].email = 'client@studio.ru'; clients[0].birthDate = addDays(today, 5).slice(0, 4) + '-' + addDays(today, 5).slice(5);

  const subscriptionPlans = [
    { id: 'sp1', name: 'Пробное', durationDays: 14, visitsLimit: 1, price: 0, freezeAllowed: false, freezeDaysMax: 0, category: 'trial', description: 'Одно пробное посещение' },
    { id: 'sp2', name: '8 занятий', durationDays: 30, visitsLimit: 8, price: 6000, freezeAllowed: false, freezeDaysMax: 0, category: 'month', description: 'Восемь групповых занятий' },
    { id: 'sp3', name: 'Безлимит месяц', durationDays: 30, visitsLimit: null, price: 8000, freezeAllowed: true, freezeDaysMax: 14, category: 'month', description: 'Любые групповые занятия 30 дней' },
    { id: 'sp4', name: 'Безлимит год', durationDays: 365, visitsLimit: null, price: 40000, freezeAllowed: true, freezeDaysMax: 60, category: 'vip', description: 'Годовой безлимит + заморозка' }
  ];
  const subscriptions = [];
  const planPool = ['sp3', 'sp4', 'sp3', 'sp2', 'sp3', 'sp2', 'sp4', 'sp3'];
  for (let i = 0; i < 45; i++) {
    const client = clients[i];
    const planId = i < 5 ? 'sp4' : planPool[i % planPool.length];
    const plan = subscriptionPlans.find(p => p.id === planId);
    let startDate, endDate, status = 'active';
    if (i < 30) {
      if (i % 9 === 0) { endDate = addDays(today, ri(rng, 1, 6)); startDate = addDays(endDate, -plan.durationDays); }
      else { startDate = addDays(today, -ri(rng, 5, Math.min(250, plan.durationDays - 10))); endDate = addDays(startDate, plan.durationDays); }
    } else if (i < 40) {
      startDate = addDays(today, -ri(rng, 10, 55)); endDate = addDays(startDate, plan.durationDays);
      if (i >= 36) status = 'frozen';
    } else {
      startDate = addDays(today, -ri(rng, 150, 300)); endDate = addDays(startDate, plan.durationDays);
      status = 'expired';
    }
    if (endDate < today && status === 'active') status = 'expired';
    subscriptions.push({
      id: `sub${i + 1}`, clientId: client.id, planId, startDate, endDate, status,
      price: plan.price, paid: plan.price, visitsTotal: plan.visitsLimit, visitsUsed: 0,
      freezeHistory: status === 'frozen' ? [{ from: addDays(today, -5), to: addDays(today, 5), days: 10, reason: 'Болезнь' }] : [],
      paymentId: null, autoRenew: i % 7 === 0
    });
  }
  // У нескольких "ушедших" нет действующего абонемента
  clients.slice(40, 50).forEach((c, idx) => {
    if (idx >= 5) {
      const s = subscriptions.find(s => s.clientId === c.id);
      if (s) s.status = 'expired', s.endDate = addDays(today, -ri(rng, 65, 180));
    }
  });

  // Кто оформил абонемент (для отображения в админке).
  subscriptions.forEach((s, i) => { if (!s.createdBy) s.createdBy = i % 5 === 0 ? 'client' : 'admin'; });

  // 200 посещений
  const visits = [];
  const visitSpecs = [];
  for (let i = 0; i < 30; i++) visitSpecs.push({ client: clients[i], daysAgo: ri(rng, 0, 27), trial: false });
  for (let i = 30; i < 40; i++) visitSpecs.push({ client: clients[i], daysAgo: ri(rng, 32, 82), trial: false });
  for (let i = 40; i < 50; i++) visitSpecs.push({ client: clients[i], daysAgo: ri(rng, 62, 130), trial: false });
  for (let i = 50; i < 55; i++) visitSpecs.push({ client: clients[i], daysAgo: ri(rng, 1, 12), trial: true });
  while (visitSpecs.length < 200) visitSpecs.push({ client: clients[ri(rng, 0, 29)], daysAgo: ri(rng, 0, 28), trial: false });
  visitSpecs.slice(0, 200).forEach((vs, i) => {
    const date = addDays(today, -vs.daysAgo);
    const sameDay = classInstances.filter(ci => ci.date === date);
    const ci = sameDay.length ? pick(rng, sameDay) : null;
    const sub = subscriptions.find(s => s.clientId === vs.client.id) || null;
    const h = ri(rng, 7, 21), m = ri(rng, 0, 59);
    const d = parseISO(date); d.setHours(h, m, 0, 0);
    visits.push({
      id: `v${i + 1}`, clientId: vs.client.id, subscriptionId: sub ? sub.id : null,
      checkInAt: d.toISOString(), type: vs.trial ? 'trial' : ci ? 'class' : (rng() < .5 ? 'free' : 'personal'),
      classInstanceId: ci ? ci.id : null, trainerId: ci ? ci.trainerId : (vs.trial ? 'tr1' : pick(rng, trainers).id)
    });
  });
  subscriptions.forEach(s => {
    const cnt = visits.filter(v => v.subscriptionId === s.id).length;
    s.visitsUsed = s.visitsTotal == null ? cnt : Math.min(cnt, s.visitsTotal);
  });

  // 80 записей: прошлые статусы + будущие + waitlist
  const bookings = [];
  let bN = 0;
  const usedBook = new Set();
  const pastInstances = classInstances.filter(ci => ci.date < today);
  const future = classInstances.filter(ci => ci.date >= today);
  const clientWithSub = clients.filter(c => subscriptions.some(s => s.clientId === c.id));
  for (let i = 0; i < 20; i++) {
    const ci = pastInstances[i % pastInstances.length];
    const cl = clientWithSub[(i * 3) % clientWithSub.length];
    const key = ci.id + cl.id; if (usedBook.has(key)) continue; usedBook.add(key);
    bN++;
    bookings.push({
      id: `b${bN}`, clientId: cl.id, classInstanceId: ci.id,
      bookedAt: new Date(parseISO(ci.date).getTime() - DAY_MS * 2).toISOString(),
      status: i % 6 === 0 ? 'missed' : i % 7 === 0 ? 'cancelled' : 'attended', cancelledAt: null
    });
  }
  // Заполняем три "горячих" занятия
  const hot = future.slice(2, 5);
  hot.forEach((ci, hi) => {
    const target = Math.max(4, ci.capacity - (hi === 0 ? 0 : hi === 1 ? 2 : 1));
    for (let j = 0; j < target && bN < 75; j++) {
      const cl = clientWithSub[(j * 7 + hi * 3) % clientWithSub.length];
      const key = ci.id + cl.id; if (usedBook.has(key)) continue; usedBook.add(key);
      bN++;
      bookings.push({
        id: `b${bN}`, clientId: cl.id, classInstanceId: ci.id,
        bookedAt: new Date(Date.now() - DAY_MS * ri(rng, 1, 6)).toISOString(),
        status: 'booked', cancelledAt: null
      });
    }
    // waitlist на переполненное
    if (hi === 0) {
      for (let w = 0; w < 2; w++) {
        const cl = clients[(20 + w * 4) % 30];
        bN++;
        bookings.push({ id: `b${bN}`, clientId: cl.id, classInstanceId: ci.id, bookedAt: new Date(Date.now() - DAY_MS).toISOString(), status: 'waitlist', cancelledAt: null });
      }
    }
  });
  while (bN < 80) {
    const ci = future[ri(rng, 5, future.length - 1)];
    const cl = clientWithSub[ri(rng, 0, clientWithSub.length - 1)];
    const key = ci.id + cl.id;
    if (usedBook.has(key)) { bN++; bookings.push({ id: `b${bN}`, clientId: cl.id, classInstanceId: ci.id, bookedAt: new Date(Date.now() - DAY_MS * 2).toISOString(), status: 'cancelled', cancelledAt: new Date().toISOString() }); continue; }
    usedBook.add(key); bN++;
    bookings.push({ id: `b${bN}`, clientId: cl.id, classInstanceId: ci.id, bookedAt: new Date(Date.now() - DAY_MS * ri(rng, 1, 5)).toISOString(), status: 'booked', cancelledAt: null });
  }
  // Источник записи: часть записей пришла из клиентского портала (для демо).
  bookings.forEach(b => {
    if (!b.source) b.source = b.status === 'waitlist' ? 'waitlist' : (Number(String(b.id).replace(/\D/g, '')) % 4 === 0 ? 'client' : 'admin');
    if (!b.bookedBy) b.bookedBy = b.source === 'client' ? 'client' : 'admin';
  });
  // nextVisit / visitsCount
  clients.forEach(c => {
    const vs = visits.filter(v => v.clientId === c.id).sort((a, b) => new Date(b.checkInAt) - new Date(a.checkInAt));
    c.visitsCount = vs.length;
    const nextB = bookings.filter(b => b.clientId === c.id && b.status === 'booked').map(b => classInstances.find(ci => ci.id === b.classInstanceId)).filter(Boolean).sort((a, b) => (a.date + a.timeStart).localeCompare(b.date + b.timeStart))[0];
    c.nextVisit = nextB ? nextB.date : null;
  });

  // 60 платежей
  const payments = [];
  let pN = 0;
  subscriptions.forEach((s, i) => {
    const plan = subscriptionPlans.find(p => p.id === s.planId);
    if (!plan || plan.price <= 0) return;
    pN++;
    const payment = {
      id: `pay${pN}`, clientId: s.clientId, amount: plan.price, type: 'subscription',
      method: ['card', 'cash', 'transfer'][i % 3], date: s.startDate, subscriptionId: s.id,
      description: plan.name, status: 'paid'
    };
    s.paymentId = payment.id;
    payments.push(payment);
  });
  const extraTypes = ['single', 'personal', 'goods', 'personal', 'single'];
  for (let i = 0; i < 15; i++) {
    pN++;
    const cl = clients[(i * 5 + 3) % 60];
    const type = extraTypes[i % extraTypes.length];
    payments.push({
      id: `pay${pN}`, clientId: cl.id, amount: type === 'goods' ? 1200 : type === 'personal' ? 3200 : 800,
      type, method: ['card', 'cash', 'transfer'][i % 3], date: addDays(today, -ri(rng, 0, 150)),
      subscriptionId: null, description: type === 'goods' ? 'Коврик для йоги' : type === 'personal' ? 'Персональная тренировка' : 'Разовое занятие',
      status: i === 4 ? 'pending' : i === 9 ? 'refunded' : 'paid'
    });
  }
  // один возврат отдельной строкой
  pN++;
  payments.push({ id: `pay${pN}`, clientId: payments[10].clientId, amount: -3000, type: 'refund', method: 'card', date: addDays(today, -20), subscriptionId: null, description: 'Возврат за персональные тренировки', status: 'paid', refundFor: payments[10].id });
  clients.forEach(c => {
    c.lifetimeValue = payments.filter(p => p.clientId === c.id && p.status !== 'refunded').reduce((s, p) => s + p.amount, 0);
  });

  const leads = [];
  const leadStatuses = ['new', 'new', 'new', 'new', 'new', 'new', 'new', 'new', 'contacted', 'contacted', 'contacted', 'contacted', 'contacted', 'contacted', 'trial', 'trial', 'trial', 'trial', 'customer', 'customer', 'customer', 'customer', 'customer', 'rejected', 'rejected'];
  for (let i = 0; i < 25; i++) {
    const status = leadStatuses[i];
    const stIdx = LEAD_STAGES.findIndex(s => s.id === status);
    const path = LEAD_STAGES.slice(0, stIdx + 1).map((s, j) => ({ stage: s.id, at: new Date(Date.now() - DAY_MS * (8 - j * 2)).toISOString() }));
    leads.push({
      id: `l${i + 1}`, firstName: i % 2 ? surnames[(i + 5) % surnames.length] : surnames[(i + 11) % surnames.length],
      lastName: i % 2 ? maleNames[i % maleNames.length] : femaleNames[i % femaleNames.length],
      phone: formatPhoneInput('33' + String(1000000 + i * 91037).slice(0, 7)),
      email: `lead${i + 1}@mail.ru`, source: clientSources[i % clientSources.length],
      status, stageHistory: path, assignedTo: i % 3 ? 'u_admin' : 'u_director',
      nextActionDate: addDays(today, ri(rng, -2, 8)), nextAction: ['Позвонить', 'Отправить презентацию', 'Подтвердить пробное', 'Обсудить абонемент'][i % 4],
      trialBookedAt: status === 'trial' ? addDays(today, -ri(rng, 0, 4)) : null,
      notes: i % 4 === 0 ? 'Интересовался утренними группами.' : ''
    });
  }

  const campaigns = [
    { id: 'cmp1', name: 'Возврат спящих', channel: 'sms', targetSegment: 'sleeping', message: '{name}, мы скучаем! Ваш абонемент действует до {subscription_end}. Ждём вас в FitStudio.', sentAt: addDays(today, -12), sentCount: 42, converted: 5 },
    { id: 'cmp2', name: 'Истекающие абонементы', channel: 'email', targetSegment: 'expiring', message: 'Продлите абонемент до {subscription_end} и сохраните свою цену.', sentAt: addDays(today, -5), sentCount: 18, converted: 4 },
    { id: 'cmp3', name: 'Дни рождения месяца', channel: 'sms', targetSegment: 'birthday', message: 'С днём рождения, {name}! Дарим 10% на продление.', sentAt: addDays(today, -20), sentCount: 11, converted: 3 },
    { id: 'cmp4', name: 'Летний марафон', channel: 'email', targetSegment: 'active', message: 'Летний марафон: 12 тренировок за месяц. Участвуйте!', sentAt: addDays(today, -35), sentCount: 58, converted: 9 },
    { id: 'cmp5', name: 'Скидка на год', channel: 'sms', targetSegment: 'unlimited', message: 'Только для безлимитов: год со скидкой 15%.', sentAt: addDays(today, -8), sentCount: 24, converted: 6 }
  ];
  const promoCodes = [
    { id: 'p1', code: 'WELCOME15', discountPct: 15, validFrom: addDays(today, -30), validUntil: addDays(today, 40), usageLimit: 100, usedCount: 12 },
    { id: 'p2', code: 'SUMMER20', discountPct: 20, validFrom: addDays(today, -120), validUntil: addDays(today, -5), usageLimit: 50, usedCount: 50 },
    { id: 'p3', code: 'VIP10', discountPct: 10, validFrom: addDays(today, -10), validUntil: addDays(today, 80), usageLimit: 25, usedCount: 3 }
  ];

  const notifications = [];
  const notifTemplates = [
    { userId: 'u_admin', type: 'sub_expiring', text: 'Абонемент Петровой О. истекает через 3 дня', link: '#clients/cl1?tab=subs' },
    { userId: 'u_admin', type: 'new_lead', text: 'Новый лид: Сидоров Иван из Instagram', link: '#leads/l1' },
    { userId: 'u_director', type: 'birthday', text: 'День рождения у клиента Волковой А. через 3 дня', link: '#clients' },
    { userId: 'u_admin', type: 'class_cancelled', text: 'Занятие HIIT 18:00 отменено', link: '#schedule' },
    { userId: 'u_client', type: 'booking', text: 'Вы записаны на йогу в четверг в 19:00', link: '#portal' },
    { userId: 'u_director', type: 'promo_expiring', text: 'Промокод SUMMER20 скоро истекает', link: '#marketing' },
    { userId: 'u_admin', type: 'no_show', text: 'Клиент Кузнецов А. не пришёл на занятие', link: '#visits' },
    { userId: 'u_trainer', type: 'class', text: 'У вас 3 занятия сегодня', link: '#schedule' },
    { userId: 'u_admin', type: 'sleeping', text: 'Спящий клиент: Новикова М., 32 дня без визита', link: '#clients' },
    { userId: 'u_director', type: 'payment', text: 'Поступила оплата 8 000 р', link: '#finance' }
  ];
  for (let i = 0; i < 20; i++) {
    const t = notifTemplates[i % notifTemplates.length];
    notifications.push({ id: `n${i + 1}`, ...t, text: t.text, read: i > 8 && i % 3 === 0, createdAt: new Date(Date.now() - (i * 5 + 1) * 3600000).toISOString() });
  }

  const settings = {
    theme: 'light',
    workingHours: { start: '07:00', end: '22:00' },
    timezone: 'Europe/Minsk',
    currency: 'р',
    clientAuth: { verification: 'none', allowRegistration: true, allowPurchase: false, contactTelegram: '', contactInstagram: '', cancelBeforeHours: 3 },
    notifications: { expiringSub: true, classReminder: true, birthday: true, sleeping: true },
    autoCampaigns: { birthday: true, expiring: true, sleeping: true, winback: false },
    integrations: { sms: false, whatsapp: false, telegram: false, erp: false, acquiring: false },
    integrationKeys: { smsApiKey: '', whatsappToken: '', telegramToken: '', erpUrl: '', acquiringKey: '' },
    marketingBudget: 50000,
    expenses: { rent: 120000, utilities: 25000, salariesBase: 150000, other: 30000 }
  };

  return {
    meta: { schemaVersion: SCHEMA_VERSION, studioName: 'FitStudio', createdAt: at, updatedAt: at, revision: 1 },
    settings, users, halls, trainers, classTypes, classTemplates, classInstances, clients,
    subscriptionPlans, subscriptions, bookings, visits, payments, leads, campaigns, promoCodes,
    notifications, reviews: makeReviewsFromVisits({ visits, classInstances, bookings, clients, trainers }), broadcasts: [],
    clientMessages: [
      { id: 'cm1', clientId: 'cl1', direction: 'in', text: 'Здравствуйте! Можно перенести занятие на вечер?', createdAt: new Date(Date.now() - 7200000).toISOString(), readByAdmin: true, readByClient: true },
      { id: 'cm2', clientId: 'cl1', direction: 'out', text: 'Добрый день! Да, конечно — выберите новое время в расписании.', createdAt: new Date(Date.now() - 5400000).toISOString(), readByAdmin: true, readByClient: true }
    ],
    dictionaries: createDictionaries(),
    financial: createFinancialSeed(today),
    pricingModels: [
      { id: 'pm1', serviceId: 'group', name: 'Групповое занятие', targetMarginPct: 0.40, avgAttendance: 12, monthlyClasses: 40, marketPriceMin: 700, marketPriceMax: 1200, competitorPrice: 900 },
      { id: 'pm2', serviceId: 'personal', name: 'Персональная тренировка', targetMarginPct: 0.45, avgAttendance: 1, monthlyClasses: 60, marketPriceMin: 2500, marketPriceMax: 4500, competitorPrice: 3200 },
      { id: 'pm3', serviceId: 'unlimited', name: 'Безлимит месяц', targetMarginPct: 0.50, avgAttendance: 12, monthlyClasses: 120, marketPriceMin: 7000, marketPriceMax: 12000, competitorPrice: 8500 }
    ],
    financialScenarios: [
      { id: 'fs_base', name: 'Базовый', overrides: {} },
      { id: 'fs_rent10', name: 'Аренда +10%', overrides: { 'opex.op1.multiplier': 1.1 } },
      { id: 'fs_price10', name: 'Цены +10%', overrides: { 'pricing.priceMultiplier': 1.1 } },
      { id: 'fs_att20', name: 'Посещаемость −20%', overrides: { 'operating.attendanceMultiplier': 0.8 } },
      { id: 'fs_rent20', name: 'Аренда +20%', overrides: { 'opex.op1.multiplier': 1.2 } }
    ],
    activeScenarioId: 'fs_base',
    chatMessages: [
      { id: 'msg1', userId: 'u_admin', text: 'Добрый день! На 18:00 осталось 2 места.', at: new Date(Date.now() - 7200000).toISOString() },
      { id: 'msg2', userId: 'u_trainer', text: 'Принял, буду в зале к 17:30.', at: new Date(Date.now() - 5400000).toISOString() },
      { id: 'msg3', userId: 'u_director', text: 'Коллеги, не забудьте отметить посещения до конца дня.', at: new Date(Date.now() - 3600000).toISOString() }
    ]
  };
}

// ===== ОТЗЫВЫ: сид из истории записей/посещений =====
function makeReviewsFromVisits({ visits = [], classInstances = [], bookings = [], clients = [], trainers = [] } = {}) {
  const rng = mulberry32(0x5EED42);
  const texts = [
    'Отличная тренировка: понятные объяснения и внимание к технике.',
    'Тренер помог подобрать нагрузку под мой уровень. Ушла с хорошим настроением!',
    'Очень комфортная атмосфера, упражнения объясняются до мелочей.',
    'Занятие прошло энергично, но без перегруза. Обязательно приду ещё.',
    'Профессионально и бережно: скорректировал технику и дал план на неделю.',
    'Понравился индивидуальный подход и разбор ошибок после занятия.',
    'Чуть тяжеловато для новичка, но тренер всегда рядом и помогает.',
    'Лучшая тренировка за месяц. Чувствуется опыт и вовлечённость.',
    'Хорошая разминка, интересный комплекс и растяжка в конце.',
    'Спасибо за мотивацию и конкретные рекомендации по восстановлению.'
  ];
  const out = [];
  trainers.forEach((tr, ti) => {
    const own = visits.filter(v => v.trainerId === tr.id && v.classInstanceId).sort((a, b) => new Date(b.checkInAt) - new Date(a.checkInAt)).slice(0, 5);
    own.forEach((v, i) => {
      const rating = [5, 5, 4, 5, 3][i % 5];
      const b = bookings.find(b => b.clientId === v.clientId && b.classInstanceId === v.classInstanceId);
      const at = new Date(new Date(v.checkInAt).getTime() + 2 * 3600000).toISOString();
      out.push({
        id: `rv_${tr.id}_${v.id}`, trainerId: tr.id, clientId: v.clientId, bookingId: b?.id || null,
        visitId: v.id, classInstanceId: v.classInstanceId, rating,
        text: texts[(ti * 3 + i) % texts.length], createdAt: at, source: 'booking_app'
      });
    });
  });
  return out;
}

// ===== ПРОИЗВОДНЫЕ ДАННЫЕ =====
const clientName = c => c ? `${c.lastName} ${c.firstName}`.trim() : 'Клиент';
const trainerName = (s, id) => (s.trainers.find(t => t.id === id) || {}).name || 'Тренер';
const hallName = (s, id) => (s.halls.find(h => h.id === id) || {}).name || 'Зал';
const typeOf = (s, id) => s.classTypes.find(t => t.id === id) || { name: 'Занятие', color: '#8b5cf6', icon: 'activity', durationMin: 60 };
const planOf = (s, id) => s.subscriptionPlans.find(p => p.id === id) || { name: 'Тариф', price: 0, durationDays: 30 };
const trainerOf = (s, id) => s.trainers.find(t => t.id === id) || null;
const clientOf = (s, id) => s.clients.find(c => c.id === id) || null;
function trainerRatingStats(s, trainerId) {
  const list = (s.reviews || []).filter(r => r.trainerId === trainerId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const count = list.length;
  const avg = count ? list.reduce((a, r) => a + Number(r.rating || 0), 0) / count : 0;
  const dist = [5, 4, 3, 2, 1].map(stars => ({ stars, count: list.filter(r => Number(r.rating) === stars).length }));
  return { list, count, avg, dist };
}
function trainerReviewForVisit(s, visit) {
  return (s.reviews || []).find(r => r.visitId === visit.id || (r.clientId === visit.clientId && r.classInstanceId === visit.classInstanceId && r.trainerId === visit.trainerId));
}
const activeSubs = (s, clientId) => s.subscriptions.filter(x => x.clientId === clientId && x.status === 'active' && x.endDate >= todayISO());
const activeSub = (s, clientId) => activeSubs(s, clientId).sort((a, b) => b.endDate.localeCompare(a.endDate))[0] || null;
const lastVisitOf = (s, clientId) => s.visits.filter(v => v.clientId === clientId).sort((a, b) => new Date(b.checkInAt) - new Date(a.checkInAt))[0] || null;
const clientLTV = (s, clientId) => s.payments.filter(p => p.clientId === clientId && p.status === 'paid').reduce((a, p) => a + p.amount, 0);
function clientStatus(s, c) {
  if (!c) return 'lead';
  const subs = s.subscriptions.filter(x => x.clientId === c.id);
  const frozen = subs.find(x => x.status === 'frozen');
  if (frozen) return 'frozen';
  const act = subs.find(x => x.status === 'active' && x.endDate >= todayISO());
  if (act) {
    const lv = lastVisitOf(s, c.id);
    if (!lv) return 'sleeping';
    return diffDays(isoDate(new Date(lv.checkInAt)), todayISO()) > 30 ? 'sleeping' : 'active';
  }
  const last = subs.map(x => x.endDate).sort().pop();
  if (last && last < todayISO()) return 'churned';
  if (s.visits.some(v => v.clientId === c.id && (v.type === 'trial' || v.type === 'class'))) return 'trial';
  return 'lead';
}
function classBookings(s, instanceId) { return s.bookings.filter(b => b.classInstanceId === instanceId); }
function classInfo(s, ci) {
  if (!ci) return null;
  const tpl = s.classTemplates.find(t => t.id === ci.templateId);
  const type = typeOf(s, ci.classTypeId || tpl?.classTypeId);
  const trainer = trainerOf(s, ci.trainerId);
  const hall = s.halls.find(h => h.id === ci.hallId);
  const all = classBookings(s, ci.id);
  const booked = all.filter(b => ['booked', 'attended', 'late'].includes(b.status));
  const wait = all.filter(b => b.status === 'waitlist');
  const attended = all.filter(b => ['attended', 'late'].includes(b.status));
  const start = new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`);
  const status = ci.status === 'cancelled' ? 'cancelled' : start < new Date() ? 'done' : booked.length >= ci.capacity ? 'full' : booked.length / Math.max(1, ci.capacity) >= .8 ? 'almost' : 'scheduled';
  return { ...ci, tpl, type, trainer, hall, all, booked, wait, attended, status, occupancy: booked.length, pct: pct(booked.length, ci.capacity), description: ci.description || tpl?.description || type.description || '' };
}
function classStatusMeta(status) {
  return {
    scheduled: { label: 'Запланировано', dot: '#10b981', tone: 'green' },
    almost: { label: 'Почти заполнено', dot: '#f59e0b', tone: 'amber' },
    full: { label: 'Мест нет', dot: '#f43f5e', tone: 'red' },
    cancelled: { label: 'Отменено', dot: '#64748b', tone: 'gray' },
    done: { label: 'Завершено', dot: '#334155', tone: 'gray' }
  }[status] || { label: status, dot: '#94a3b8', tone: 'gray' };
}
function findScheduleConflict(s, { date, timeStart, trainerId, hallId, excludeId }) {
  const tpl = s.classTemplates.find(t => t.trainerId === trainerId);
  const type = s.classTypes.find(t => t.id === tpl?.classTypeId);
  const dur = type?.durationMin || 60;
  const start = timeToMin(timeStart), end = start + dur;
  for (const ci of s.classInstances) {
    if (ci.id === excludeId || ci.date !== date || ci.status === 'cancelled') continue;
    const ct = s.classTypes.find(t => t.id === ci.classTypeId);
    const cStart = timeToMin(ci.timeStart), cEnd = cStart + (ct?.durationMin || 60);
    if (!rangesOverlap(start, end, cStart, cEnd)) continue;
    if (ci.trainerId === trainerId) return { kind: 'trainer', text: `Тренер уже занят: ${trainerName(s, trainerId)} в ${ci.timeStart}` };
    if (ci.hallId === hallId) return { kind: 'hall', text: `Зал занят: ${hallName(s, hallId)} в ${ci.timeStart}` };
  }
  const tr = trainerOf(s, trainerId);
  if (tr && tr.schedule) {
    const key = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][parseISO(date).getDay()];
    const slots = tr.schedule[key] || [];
    const fits = slots.some(sl => { const [a, b] = sl.split('-').map(timeToMin); return start >= a && end <= b; });
    if (!fits) return { kind: 'availability', text: `Тренер недоступен в это время (${WEEKDAYS_FULL[weekdayIndex(date) - 1]})` };
  }
  return null;
}
function monthKeys(count = 12, end = todayISO()) {
  const d = parseISO(end); const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${x.getFullYear()}-${pad2(x.getMonth() + 1)}`);
  }
  return out;
}
function weekKeys(count = 12, end = todayISO()) {
  const out = [];
  for (let i = count - 1; i >= 0; i--) out.push(startOfWeek(addDays(end, -i * 7)));
  return out;
}
function isBirthdaySoon(c, days = 7) {
  if (!c.birthDate) return false;
  const d = parseISO(c.birthDate), t = parseISO(todayISO());
  for (let i = 0; i <= days; i++) {
    const x = new Date(t.getFullYear(), d.getMonth(), d.getDate() + i);
    if (x.getMonth() === d.getMonth() && x.getDate() === d.getDate()) return i;
  }
  return false;
}

// ===== ПРАВА РОЛЕЙ =====
const ROLE_META = {
  director: { label: 'Директор', icon: 'crown', color: '#6366f1' },
  admin: { label: 'Администратор', icon: 'headphones', color: '#8b5cf6' },
  trainer: { label: 'Тренер', icon: 'dumbbell', color: '#10b981' },
  client: { label: 'Клиент', icon: 'user', color: '#f59e0b' },
  accountant: { label: 'Бухгалтер', icon: 'calculator', color: '#0ea5e9' }
};
const PERMS = {
  'dashboard.view': ['director', 'admin', 'trainer', 'accountant'],
  'schedule.view': ['director', 'admin', 'trainer', 'client'],
  'schedule.edit': ['director', 'admin'],
  'bookings.view': ['director', 'admin', 'trainer', 'client'],
  'bookings.create': ['director', 'admin', 'client'],
  'clients.view': ['director', 'admin', 'trainer'],
  'clients.edit': ['director', 'admin'],
  'clients.delete': ['director'],
  'subs.view': ['director', 'admin', 'client'],
  'subs.sell': ['director', 'admin'],
  'subs.freeze': ['director', 'admin', 'client'],
  'subs.plans': ['director'],
  'subs.edit': ['director', 'admin'],
  'trainers.view': ['director', 'admin'],
  'trainers.edit': ['director'],
  'visits.view': ['director', 'admin', 'trainer', 'client'],
  'visits.mark': ['director', 'admin', 'trainer'],
  'visits.quick': ['director', 'admin'],
  'finance.view': ['director', 'accountant'],
  'finance.adminView': ['admin'],
  'finance.edit': ['director', 'accountant'],
  'finance.prices': ['director'],
  'finance.documents': ['director', 'admin', 'accountant'],
  'finance.tax': ['director', 'accountant'],
  'leads.view': ['director', 'admin'],
  'marketing.view': ['director', 'admin'],
  'marketing.campaigns': ['director', 'admin'],
  'analytics.view': ['director', 'admin'],
  'analytics.full': ['director'],
  'settings.view': ['director'],
  'users.manage': ['director', 'admin'],
  'portal.view': ['client']
};
function can(roleOrUser, perm) {
  const role = typeof roleOrUser === 'string' ? roleOrUser : roleOrUser?.role;
  if (!role) return false;
  // Индивидуальные разрешения/запреты поверх роли.
  if (typeof roleOrUser === 'object' && roleOrUser) {
    if ((roleOrUser.revokes || []).includes(perm)) return false;
    if ((roleOrUser.grants || []).includes(perm)) return true;
  }
  if (perm.startsWith('nav.')) {
    const sec = perm.slice(4);
    if (sec === 'dashboard') return ['director', 'admin', 'trainer'].includes(role);
    if (sec === 'schedule') return ['director', 'admin', 'trainer', 'client'].includes(role);
    if (sec === 'finance') return ['director', 'admin', 'accountant'].includes(role);
    if (sec === 'dictionaries') return role === 'director';
    if (sec === 'settings') return ['director', 'admin'].includes(role);
    if (sec === 'portal') return role === 'client';
    if (sec === 'trainers') return ['director', 'admin'].includes(role);
    if (sec === 'clients') return ['director', 'admin', 'trainer'].includes(role);
    if (sec === 'leads' || sec === 'marketing' || sec === 'analytics') return ['director', 'admin'].includes(role);
    if (sec === 'messages') return ['director', 'admin'].includes(role);
    if (sec === 'subscriptions') return ['director', 'admin', 'client'].includes(role);
    if (sec === 'visits') return ['director', 'admin', 'trainer', 'client'].includes(role);
    if (sec === 'bookings') return ['director', 'admin', 'trainer', 'client'].includes(role);
  }
  return (PERMS[perm] || []).includes(role);
}

// ===== STORE / REDUCER =====
const COLLECTIONS = new Set(['users', 'halls', 'trainers', 'classTypes', 'classTemplates', 'classInstances', 'clients', 'subscriptionPlans', 'subscriptions', 'bookings', 'visits', 'payments', 'leads', 'campaigns', 'promoCodes', 'notifications', 'chatMessages', 'pricingModels', 'reviews', 'broadcasts', 'clientMessages']);
function upsertArr(arr, item) {
  const list = arr || [];
  const i = list.findIndex(x => x.id === item.id);
  if (i < 0) return [...list, item];
  const next = list.slice(); next[i] = { ...next[i], ...item }; return next;
}
function removeArr(arr, id) { return (arr || []).filter(x => x.id !== id); }
function commit(state, next, action) {
  // next может быть как полным стором, так и Пустым объектом-патчем.
  const base = next && next.meta ? next : { ...state, ...(next || {}) };
  return { ...base, meta: { ...(base.meta || state.meta), updatedAt: action.at || nowISO(), revision: (Number(state.meta?.revision) || 0) + 1 } };
}
function mergeSettings(old, patch) {
  const out = { ...old };
  Object.entries(patch || {}).forEach(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && old[k] && typeof old[k] === 'object' && !Array.isArray(old[k])) out[k] = { ...old[k], ...v };
    else out[k] = v;
  });
  return out;
}
function getDeep(obj, path) {
  return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setDeep(obj, path, value) {
  const keys = String(path).split('.');
  const clone = Array.isArray(obj) ? obj.slice() : { ...(obj || {}) };
  let cur = clone;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      const next = cur[k];
      cur[k] = Array.isArray(next) ? next.slice() : { ...(next || {}) };
      cur = cur[k];
    }
  });
  return clone;
}
function notificationFor(action, n, suffix = '') {
  return {
    id: `n_${action.opId || action.at}${suffix}`,
    userId: n.userId, clientId: n.clientId || null, type: n.type || 'system',
    kind: n.kind || null, title: n.title || null, broadcastId: n.broadcastId || null, promoCode: n.promoCode || null,
    text: n.text, link: n.link || '', read: false, createdAt: action.at || nowISO()
  };
}
function addNotifications(state, action, list) {
  if (!list || !list.length) return state;
  const existing = new Set(state.notifications.map(n => n.id));
  const items = list.map((n, i) => notificationFor(action, n, list.length > 1 ? `_${i}` : '')).filter(n => !existing.has(n.id));
  return { ...state, notifications: [...items, ...state.notifications] };
}
function userForClient(state, clientId) {
  const u = state.users.find(x => x.clientId === clientId);
  if (u) return u;
  const c = state.clients.find(x => x.id === clientId);
  return { id: `u_${clientId}`, clientId, name: clientName(c), role: 'client' };
}
// Адресат клиентского уведомления: и userId (для совместимости), и clientId (для портала).
function notifTargetForClient(state, clientId) {
  const u = state.users.find(x => x.clientId === clientId);
  return { userId: u ? u.id : `u_${clientId}`, clientId };
}
// Получатели рассылки по выбранной аудитории.
function broadcastRecipients(state, audience) {
  return state.clients.filter(c => {
    if (audience === 'active') return !!activeSub(state, c.id);
    if (audience === 'expiring') return state.subscriptions.some(s => s.clientId === c.id && s.status === 'active' && s.endDate >= todayISO() && diffDays(todayISO(), s.endDate) <= 7);
    if (audience === 'birthday') { const d = parseISO(c.birthDate); return d && d.getMonth() === parseISO(todayISO()).getMonth(); }
    if (audience === 'sleeping') return clientStatus(state, c) === 'sleeping';
    return true;
  });
}
const SEGMENTS = [
  { id: 'active', name: 'Все активные', icon: 'users', desc: 'Клиенты с активным абонементом' },
  { id: 'sleeping', name: 'Спящие', icon: 'moon', desc: 'Абонемент есть, но > 30 дней без визита' },
  { id: 'churned_90d', name: 'Churned 90 дней', icon: 'user-minus', desc: 'Абонемент истёк и не продлён' },
  { id: 'expiring', name: 'Истекает на этой неделе', icon: 'clock-alert', desc: 'Активные до 7 дней' },
  { id: 'birthday', name: 'День рождения в месяце', icon: 'cake', desc: 'Дни рождения текущего месяца' },
  { id: 'unlimited', name: 'Купили безлимит', icon: 'infinity', desc: 'Действующий безлимитный абонемент' }
];
function segmentClients(state, seg) {
  return state.clients.filter(c => {
    if (seg === 'active') return clientStatus(state, c) === 'active';
    if (seg === 'sleeping') return clientStatus(state, c) === 'sleeping';
    if (seg === 'churned_90d') return clientStatus(state, c) === 'churned';
    if (seg === 'expiring') return state.subscriptions.some(s => s.clientId === c.id && s.status === 'active' && s.endDate >= todayISO() && diffDays(todayISO(), s.endDate) <= 7);
    if (seg === 'birthday') return c.birthDate && parseISO(c.birthDate).getMonth() === parseISO(todayISO()).getMonth();
    if (seg === 'unlimited') return state.subscriptions.some(s => s.clientId === c.id && s.status === 'active' && s.endDate >= todayISO() && s.visitsTotal == null);
    return true;
  });
}
// Может ли клиент записаться/посещать: активный, не заморожен, есть визиты.
function clientSubscriptionGate(state, clientId) {
  const subs = state.subscriptions.filter(s => s.clientId === clientId);
  const active = subs.find(s => s.status === 'active' && s.endDate >= todayISO());
  const frozen = subs.find(s => s.status === 'frozen');
  if (active) {
    if (active.visitsTotal != null && active.visitsUsed >= active.visitsTotal) return { ok: false, reason: 'visits', sub: active, frozen: null };
    return { ok: true, reason: null, sub: active, frozen: null };
  }
  return { ok: false, reason: frozen ? 'frozen' : 'none', sub: null, frozen: frozen || null };
}

function reducer(state, action) {
  switch (action.type) {
    case 'UPSERT': {
      if (!COLLECTIONS.has(action.collection)) return state;
      return commit(state, { ...state, [action.collection]: upsertArr(state[action.collection], action.item) }, action);
    }
    case 'REMOVE': {
      if (!COLLECTIONS.has(action.collection)) return state;
      return commit(state, { ...state, [action.collection]: removeArr(state[action.collection], action.id) }, action);
    }
    case 'SET_SETTINGS': {
      return commit(state, { ...state, settings: mergeSettings(state.settings, action.patch) }, action);
    }
    case 'SET_META': {
      return commit(state, { ...state, meta: { ...state.meta, ...action.patch } }, action);
    }
    case 'RESET': {
      const seed = createSeed(new Date());
      return seed;
    }
    case 'IMPORT_STATE': {
      if (!action.state || !action.state.meta) return state;
      return { ...action.state, meta: { ...action.state.meta, updatedAt: nowISO() } };
    }
    case 'READ_NOTIFICATIONS': {
      const match = n => (action.userId && n.userId === action.userId) || (action.clientId && n.clientId === action.clientId);
      return commit(state, { ...state, notifications: state.notifications.map(n => match(n) ? { ...n, read: true } : n) }, action);
    }
    case 'MARK_NOTIFICATION_READ': {
      if (!state.notifications.some(n => n.id === action.notificationId)) return state;
      return commit(state, { ...state, notifications: state.notifications.map(n => n.id === action.notificationId ? { ...n, read: true } : n) }, action);
    }
    case 'HYDRATE_STATE': {
      return action.state && action.state.meta ? action.state : state;
    }
    case 'CLEAR_STATE': {
      return null;
    }
    case 'ADD_NOTIFICATION': {
      return commit(addNotifications(state, action, [action.notification]), {}, action);
    }
    case 'SELL_SUBSCRIPTION': {
      const plan = state.subscriptionPlans.find(p => p.id === action.planId);
      if (!plan) return state;
      const startDate = action.startDate || todayISO();
      const endDate = addDays(startDate, plan.durationDays);
      const sub = {
        id: action.subscriptionId || uid('sub'), clientId: action.clientId, planId: plan.id,
        startDate, endDate, status: 'active', price: Number(action.price ?? plan.price), paid: Number(action.price ?? plan.price),
        visitsTotal: plan.visitsLimit, visitsUsed: 0, freezeHistory: [], paymentId: action.paymentId || uid('pay'),
        autoRenew: !!action.autoRenew, soldBy: action.actorId || null, createdBy: action.createdBy || 'admin'
      };
      const payment = {
        id: sub.paymentId, clientId: action.clientId, amount: sub.price, type: 'subscription',
        method: action.method || 'card', date: startDate, subscriptionId: sub.id,
        description: plan.name + (action.promoCode ? ` · промокод ${action.promoCode}` : ''), status: 'paid',
        createdBy: action.createdBy || 'admin'
      };
      let next = { ...state, subscriptions: [...state.subscriptions, sub], payments: [...state.payments, payment] };
      if (action.promoCodeId) next = { ...next, promoCodes: next.promoCodes.map(p => p.id === action.promoCodeId ? { ...p, usedCount: (p.usedCount || 0) + 1 } : p) };
      const cl = next.clients.find(c => c.id === action.clientId);
      next = addNotifications(next, action, [
        { userId: 'u_admin', type: 'subscription', text: `Продан абонемент «${plan.name}»: ${clientName(cl)}`, link: `#clients/${action.clientId}?tab=subs` },
        { ...notifTargetForClient(next, action.clientId), type: 'subscription', text: `Ваш абонемент «${plan.name}» активирован до ${fmtDateShort(endDate)}`, link: '#client/subscription' }
      ]);
      return commit(next, {}, action);
    }
    case 'FREEZE_SUBSCRIPTION': {
      const sub = state.subscriptions.find(s => s.id === action.subscriptionId);
      if (!sub) return state;
      const plan = state.subscriptionPlans.find(p => p.id === sub.planId);
      const days = Math.max(0, diffDays(action.from, action.to));
      const used = sum(sub.freezeHistory, h => h.days);
      if (!plan?.freezeAllowed || days <= 0 || used + days > (plan.freezeDaysMax || 0)) return state;
      const endDate = addDays(sub.endDate, days);
      const frozen = { ...sub, status: 'frozen', endDate, freezeHistory: [...(sub.freezeHistory || []), { from: action.from, to: action.to, days, reason: action.reason || '', at: action.at || nowISO() }] };
      let next = { ...state, subscriptions: state.subscriptions.map(s => s.id === sub.id ? frozen : s) };
      next = addNotifications(next, action, [
        { userId: 'u_admin', type: 'freeze', text: `Абонемент ${clientName(state.clients.find(c => c.id === sub.clientId))} заморожен на ${days} дн.`, link: `#clients/${sub.clientId}?tab=subs` },
        { ...notifTargetForClient(state, sub.clientId), type: 'freeze', text: `Абонемент заморожен на ${days} дн. Новый срок действия: ${fmtDateShort(endDate)}`, link: '#client/subscription' }
      ]);
      return commit(next, {}, action);
    }
    case 'UNFREEZE_SUBSCRIPTION': {
      const sub = state.subscriptions.find(s => s.id === action.subscriptionId);
      if (!sub) return state;
      const hist = (sub.freezeHistory || []).slice();
      const last = hist[hist.length - 1];
      let endDate = sub.endDate;
      if (last && last.to > todayISO()) endDate = addDays(endDate, -diffDays(todayISO(), last.to));
      if (last) hist[hist.length - 1] = { ...last, actualTo: todayISO() };
      return commit(state, { ...state, subscriptions: state.subscriptions.map(s => s.id === sub.id ? { ...s, status: 'active', endDate, freezeHistory: hist } : s) }, action);
    }
    case 'CANCEL_SUBSCRIPTION': {
      return commit(state, { ...state, subscriptions: state.subscriptions.map(s => s.id === action.subscriptionId ? { ...s, status: 'cancelled', cancelReason: action.reason || '', cancelledAt: action.at || nowISO() } : s) }, action);
    }
    case 'TOGGLE_AUTORENEW': {
      return commit(state, { ...state, subscriptions: state.subscriptions.map(s => s.id === action.subscriptionId ? { ...s, autoRenew: !s.autoRenew } : s) }, action);
    }
    case 'BOOK_CLASS': {
      const ci = state.classInstances.find(c => c.id === action.instanceId);
      if (!ci || ci.status === 'cancelled') return state;
      if (state.bookings.some(b => b.classInstanceId === ci.id && b.clientId === action.clientId && ['booked', 'waitlist', 'attended', 'late'].includes(b.status))) return state;
      const activeCount = state.bookings.filter(b => b.classInstanceId === ci.id && ['booked', 'attended', 'late'].includes(b.status)).length;
      const status = activeCount >= ci.capacity ? 'waitlist' : 'booked';
      const booking = { id: action.bookingId || uid('b'), clientId: action.clientId, classInstanceId: ci.id, bookedAt: action.at || nowISO(), status, cancelledAt: null, isTrial: !!action.isTrial, source: action.source || (status === 'waitlist' ? 'waitlist' : 'admin'), bookedBy: action.bookedBy || 'admin' };
      let next = { ...state, bookings: [...state.bookings, booking] };
      const cl = state.clients.find(c => c.id === action.clientId);
      const target = notifTargetForClient(state, action.clientId);
      next = addNotifications(next, action, [
        { ...target, type: 'booking', text: `${status === 'waitlist' ? 'Вы в листе ожидания' : 'Вы записаны'}: ${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} в ${ci.timeStart}`, link: '#client/bookings' },
        ...(status === 'waitlist' ? [{ userId: 'u_admin', type: 'waitlist', text: `${clientName(cl)} в листе ожидания на ${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)}`, link: `#schedule/${ci.id}` }] : [])
      ]);
      return commit(next, {}, action);
    }
    case 'CANCEL_BOOKING': {
      const booking = state.bookings.find(b => b.id === action.bookingId);
      if (!booking || !['booked', 'waitlist'].includes(booking.status)) return state;
      let bookings = state.bookings.map(b => b.id === booking.id ? { ...b, status: 'cancelled', cancelledAt: action.at || nowISO(), cancelledBy: action.actorId || null } : b);
      let promoted = null;
      if (booking.status === 'booked') {
        const wl = bookings.filter(b => b.classInstanceId === booking.classInstanceId && b.status === 'waitlist').sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt))[0];
        if (wl) { promoted = { ...wl, status: 'booked' }; bookings = bookings.map(b => b.id === wl.id ? promoted : b); }
      }
      let next = { ...state, bookings };
      const ci = state.classInstances.find(c => c.id === booking.classInstanceId);
      const info = ci ? `${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} в ${ci.timeStart}` : 'занятие';
      if (promoted) {
        next = addNotifications(next, action, [{ ...notifTargetForClient(state, promoted.clientId), type: 'waitlist_promote', text: `Вы в основной группе: ${info}`, link: '#client/bookings' }]);
      }
      next = addNotifications(next, action, [
        { ...notifTargetForClient(state, booking.clientId), type: 'booking', text: `Запись отменена: ${info}`, link: '#client/bookings' },
        { userId: 'u_admin', type: 'booking', text: `Отменена запись: ${clientName(state.clients.find(c => c.id === booking.clientId))} · ${info}`, link: '#bookings' }
      ]);
      return commit(next, {}, action);
    }
    case 'BOOK_CLASS_CLIENT': {
      const ci = state.classInstances.find(c => c.id === action.instanceId);
      const client = state.clients.find(c => c.id === action.clientId);
      if (!ci || !client || ci.status === 'cancelled') return state;
      const start = new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`);
      if (start < new Date()) return state;
      if (state.bookings.some(b => b.classInstanceId === ci.id && b.clientId === client.id && ['booked', 'waitlist', 'attended', 'late'].includes(b.status))) return state;
      const gate = clientSubscriptionGate(state, client.id);
      if (!gate.ok) {
        const code = gate.reason === 'frozen' ? 'SUBSCRIPTION_FROZEN' : gate.reason === 'visits' ? 'NO_VISITS' : 'NO_SUBSCRIPTION';
        return commit(state, { ...state, portalFeedback: { id: action.requestId || action.opId || uid('fb'), code, at: action.at || nowISO() } }, action);
      }
      const activeCount = state.bookings.filter(b => b.classInstanceId === ci.id && ['booked', 'attended', 'late'].includes(b.status)).length;
      const full = activeCount >= ci.capacity;
      const status = full ? 'waitlist' : 'booked';
      const booking = { id: action.bookingId || uid('b'), clientId: client.id, classInstanceId: ci.id, bookedAt: action.at || nowISO(), status, cancelledAt: null, isTrial: false, source: 'client', bookedBy: 'client' };
      const feedback = full && action.intent !== 'waitlist' ? { id: action.requestId || action.opId || uid('fb'), code: 'SEAT_TAKEN', at: action.at || nowISO() } : null;
      let next = { ...state, bookings: [...state.bookings, booking], portalFeedback: feedback };
      const info = `${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} в ${ci.timeStart}`;
      next = addNotifications(next, action, [
        { ...notifTargetForClient(state, client.id), type: 'booking', text: status === 'waitlist' ? `Вы в листе ожидания: ${info}` : `Вы записаны: ${info}`, link: '#client/bookings' },
        { userId: 'u_admin', type: 'booking', text: `${clientName(client)} записался через портал: ${info}${status === 'waitlist' ? ' (лист ожидания)' : ''}`, link: `#schedule/${ci.id}` }
      ]);
      return commit(next, {}, action);
    }
    case 'CANCEL_BOOKING_CLIENT':
    case 'LEAVE_WAITLIST': {
      const booking = state.bookings.find(b => b.id === action.bookingId && b.clientId === action.clientId);
      if (!booking || !['booked', 'waitlist'].includes(booking.status)) return state;
      let bookings = state.bookings.map(b => b.id === booking.id ? { ...b, status: 'cancelled', cancelledAt: action.at || nowISO(), cancelledBy: 'client' } : b);
      let promoted = null;
      if (booking.status === 'booked') {
        const wl = bookings.filter(b => b.classInstanceId === booking.classInstanceId && b.status === 'waitlist').sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt))[0];
        if (wl) { promoted = { ...wl, status: 'booked' }; bookings = bookings.map(b => b.id === wl.id ? promoted : b); }
      }
      const ci = state.classInstances.find(c => c.id === booking.classInstanceId);
      const info = ci ? `${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} в ${ci.timeStart}` : 'занятие';
      let next = { ...state, bookings };
      if (promoted) {
        next = addNotifications(next, action, [{ ...notifTargetForClient(state, promoted.clientId), type: 'waitlist_promote', text: `Вы в основной группе: ${info}`, link: '#client/bookings' }]);
      }
      next = addNotifications(next, action, [{ userId: 'u_admin', type: 'booking', text: `Клиент отменил запись: ${clientName(state.clients.find(c => c.id === booking.clientId))} · ${info}`, link: '#bookings' }]);
      return commit(next, {}, action);
    }
    case 'FREEZE_SUBSCRIPTION_CLIENT': {
      const sub = state.subscriptions.find(s => s.id === action.subscriptionId && s.clientId === action.clientId);
      if (!sub || sub.status !== 'active') return state;
      if (!action.from || action.from < todayISO()) return state;
      return reducer(state, { ...action, type: 'FREEZE_SUBSCRIPTION' });
    }
    case 'BUY_SUBSCRIPTION_CLIENT': {
      if (!state.clients.some(c => c.id === action.clientId)) return state;
      return reducer(state, { ...action, type: 'SELL_SUBSCRIPTION', createdBy: 'client', method: action.method || 'card' });
    }
    case 'RENEW_SUBSCRIPTION_CLIENT': {
      const sub = state.subscriptions.find(s => s.id === action.subscriptionId && s.clientId === action.clientId);
      if (!sub || !['active', 'frozen', 'expired'].includes(sub.status)) return state;
      const plan = state.subscriptionPlans.find(p => p.id === action.planId);
      if (!plan) return state;
      const price = Number(action.price ?? plan.price);
      const startFrom = sub.endDate >= todayISO() ? sub.endDate : todayISO();
      const endDate = addDays(startFrom, plan.durationDays);
      const visitsTotal = plan.visitsLimit == null ? null : (sub.visitsTotal == null ? plan.visitsLimit : sub.visitsTotal + plan.visitsLimit);
      const updated = { ...sub, endDate, status: 'active', visitsTotal, paid: (Number(sub.paid) || 0) + price, price: (Number(sub.price) || 0) + price, renewedAt: action.at || nowISO() };
      const payment = { id: action.paymentId || uid('pay'), clientId: sub.clientId, amount: price, type: 'subscription', method: action.method || 'card', date: todayISO(), subscriptionId: sub.id, description: `Продление «${plan.name}»`, status: 'paid', createdBy: 'client' };
      let next = { ...state, subscriptions: state.subscriptions.map(s => s.id === sub.id ? updated : s), payments: [...state.payments, payment] };
      next = addNotifications(next, action, [
        { ...notifTargetForClient(state, sub.clientId), type: 'subscription', text: `Абонемент продлён до ${fmtDateShort(endDate)}`, link: '#client/subscription' },
        { userId: 'u_admin', type: 'subscription', text: `Клиент ${clientName(state.clients.find(c => c.id === sub.clientId))} продлил абонемент «${plan.name}»`, link: `#clients/${sub.clientId}?tab=subs` }
      ]);
      return commit(next, {}, action);
    }
    case 'UPDATE_PROFILE_CLIENT': {
      const c = state.clients.find(x => x.id === action.clientId);
      if (!c) return state;
      const patch = {};
      if (action.patch?.email !== undefined) patch.email = String(action.patch.email || '').trim();
      if (action.patch?.birthDate !== undefined) patch.birthDate = action.patch.birthDate;
      return commit(state, { ...state, clients: state.clients.map(x => x.id === c.id ? { ...x, ...patch } : x) }, action);
    }
    case 'ADD_REVIEW_CLIENT': {
      const { clientId, trainerId, classInstanceId, visitId } = action;
      const rating = Number(action.rating);
      if (!state.clients.some(c => c.id === clientId) || !state.trainers.some(t => t.id === trainerId)) return state;
      if (!(rating >= 1 && rating <= 5)) return state;
      if (classInstanceId && !state.bookings.some(b => b.clientId === clientId && b.classInstanceId === classInstanceId && ['attended', 'late'].includes(b.status))) return state;
      const reviews = state.reviews || [];
      const existing = reviews.find(r => r.clientId === clientId && r.classInstanceId === classInstanceId && r.trainerId === trainerId);
      const review = {
        id: existing?.id || uid('rv'), trainerId, clientId, bookingId: action.bookingId || null, visitId: visitId || null,
        classInstanceId: classInstanceId || null, rating, text: String(action.text || '').trim().slice(0, 500),
        createdAt: action.at || nowISO(), source: 'booking_app'
      };
      let next = { ...state, reviews: existing ? reviews.map(r => r.id === existing.id ? review : r) : [...reviews, review] };
      const trainerUser = state.users.find(u => u.trainerId === trainerId);
      next = addNotifications(next, action, [{ userId: trainerUser?.id || 'u_admin', type: 'review', text: `Новый отзыв ${rating}/5: ${trainerName(state, trainerId)}`, link: '#trainers/' + trainerId }]);
      return commit(next, {}, action);
    }
    case 'SCAN_CLIENT_EVENTS': {
      const clientId = action.clientId;
      const at = action.at || nowISO();
      const today = action.today || todayISO();
      if (!state.clients.some(c => c.id === clientId)) return state;
      const target = notifTargetForClient(state, clientId);
      const exists = id => state.notifications.some(n => n.id === id);
      const list = [];
      state.bookings.filter(b => b.clientId === clientId && b.status === 'booked').forEach(b => {
        const ci = state.classInstances.find(c => c.id === b.classInstanceId);
        if (!ci || ci.status === 'cancelled') return;
        const start = new Date(`${ci.date}T${ci.timeStart || '09:00'}:00`);
        const hrs = (start - new Date()) / 3600000;
        if (hrs > 0 && hrs <= 24) {
          const id = `n_client_rem_${b.id}_${ci.date}`;
          if (!exists(id)) list.push({ id, ...target, type: 'reminder', text: `Напоминание: ${hrs <= 12 ? 'сегодня' : 'завтра'} в ${ci.timeStart} ${typeOf(state, ci.classTypeId).name}`, link: '#client/bookings', createdAt: at, read: false });
        }
      });
      state.subscriptions.filter(s => s.clientId === clientId && s.status === 'active' && s.endDate >= today).forEach(s => {
        const days = diffDays(today, s.endDate);
        if ([7, 3, 1].includes(days)) {
          const id = `n_client_sub_${s.id}_${days}`;
          if (!exists(id)) list.push({ id, ...target, type: 'sub_expiring', text: `Абонемент истекает через ${days} ${plural(days, 'день', 'дня', 'дней')}`, link: '#client/subscription', createdAt: at, read: false });
        }
      });
      if (!list.length) return state;
      return commit(state, { ...state, notifications: [...list, ...state.notifications] }, action);
    }
    case 'CLEAR_PORTAL_FEEDBACK': {
      if (!state.portalFeedback) return state;
      if (action.feedbackId && state.portalFeedback.id !== action.feedbackId) return state;
      return { ...state, portalFeedback: null };
    }
    case 'PORTAL_TRIAL_REQUEST': {
      const firstName = String(action.firstName || '').trim();
      if (!firstName) return state;
      const lead = {
        id: action.leadId || uid('l'), firstName, lastName: String(action.lastName || '').trim(),
        phone: action.phone || '', email: action.email || '', source: 'site', status: 'new',
        contactChannel: ['telegram', 'instagram', 'viber', 'whatsapp', 'sms'].includes(action.contactChannel) ? action.contactChannel : 'telegram',
        contactValue: String(action.contactValue || action.phone || '').trim(),
        stageHistory: [{ stage: 'new', at: action.at || nowISO() }], assignedTo: 'u_admin',
        nextActionDate: todayISO(), nextAction: 'Позвонить', trialBookedAt: null,
        notes: 'Заявка на пробное с клиентского портала'
      };
      let next = { ...state, leads: [...state.leads, lead] };
      next = addNotifications(next, action, [
        { userId: 'u_admin', type: 'new_lead', text: `Заявка на пробное: ${firstName} ${lead.lastName} · ${lead.contactValue || lead.phone}`, link: '#leads' },
        { userId: 'u_director', type: 'new_lead', text: `Заявка на пробное: ${firstName} ${lead.lastName} · ${lead.contactValue || lead.phone}`, link: '#leads' }
      ]);
      return commit(next, {}, action);
    }
    case 'REGISTER_CLIENT': {
      const src = action.client || {};
      const firstName = String(src.firstName || '').trim();
      const phone = formatPhoneInput(src.phone || '');
      if (!firstName || normalizePhone(phone).length < 10) return state;
      if (state.clients.some(c => normalizePhone(c.phone) === normalizePhone(phone))) return state;
      const id = action.clientId || uid('cl');
      const client = {
        id, firstName, lastName: String(src.lastName || '').trim(), phone,
        email: String(src.email || '').trim(), birthDate: '', gender: src.gender === 'm' ? 'm' : 'f',
        photo: null, source: 'site', status: 'lead', tags: ['online'],
        contactChannel: ['telegram', 'instagram', 'viber', 'whatsapp', 'sms'].includes(src.contactChannel) ? src.contactChannel : 'telegram',
        contactValue: String(src.contactValue || '').trim(),
        notes: 'Самостоятельная регистрация в клиентском портале',
        createdAt: todayISO(), lifetimeValue: 0, nextVisit: null, visitsCount: 0
      };
      let next = { ...state, clients: [...state.clients, client] };
      next = addNotifications(next, action, [
        { userId: 'u_admin', type: 'new_client', text: `Новая регистрация в портале: ${firstName} ${client.lastName} · ${phone}`, link: `#clients/${id}` },
        { userId: 'u_director', type: 'new_client', text: `Новая регистрация в портале: ${firstName} ${client.lastName} · ${phone}`, link: `#clients/${id}` },
        { ...notifTargetForClient(next, id), type: 'welcome', text: 'Добро пожаловать в FitStudio! Выберите абонемент, чтобы записаться на занятие.', link: '#client/subscription' }
      ]);
      return commit(next, {}, action);
    }
    case 'SEND_BROADCAST': {
      const bc = action.broadcast;
      if (!bc || !String(bc.title || '').trim() || !String(bc.text || '').trim()) return state;
      const id = bc.id || uid('bc');
      if ((state.broadcasts || []).some(x => x.id === id)) return state;
      const audience = bc.audience || 'all';
      const recipients = broadcastRecipients(state, audience);
      if (!recipients.length) return state;
      const at = action.at || nowISO();
      const record = { ...bc, id, audience, sentCount: recipients.length, createdAt: at, createdBy: action.actorId || null };
      const notifications = recipients.map(c => ({
        id: `n_bc_${id}_${c.id}`, ...notifTargetForClient(state, c.id), type: 'broadcast',
        kind: bc.kind || 'news', title: bc.title, promoCode: bc.promoCode || null, broadcastId: id,
        text: String(bc.text).replace(/\{name\}/g, c.firstName || 'друг'),
        link: '#client/home', read: false, createdAt: at
      }));
      return commit(state, { ...state, broadcasts: [record, ...(state.broadcasts || [])], notifications: [...notifications, ...state.notifications] }, action);
    }
    case 'MARK_ATTENDANCE': {
      const booking = state.bookings.find(b => b.id === action.bookingId);
      if (!booking || !['booked', 'late'].includes(booking.status)) return state;
      const ci = state.classInstances.find(c => c.id === booking.classInstanceId);
      const sub = state.subscriptions.find(s => s.clientId === booking.clientId && s.status === 'active' && s.endDate >= todayISO());
      const visit = {
        id: action.visitId || uid('v'), clientId: booking.clientId, subscriptionId: sub?.id || null,
        checkInAt: action.at || nowISO(), type: 'class', classInstanceId: booking.classInstanceId, trainerId: ci?.trainerId || null
      };
      let subs = state.subscriptions;
      if (sub && sub.visitsTotal != null) subs = state.subscriptions.map(s => s.id === sub.id ? { ...s, visitsUsed: Math.min(s.visitsTotal, s.visitsUsed + 1) } : s);
      else if (sub) subs = state.subscriptions.map(s => s.id === sub.id ? { ...s, visitsUsed: s.visitsUsed + 1 } : s);
      return commit(state, {
        ...state, subscriptions: subs, visits: [...state.visits, visit],
        bookings: state.bookings.map(b => b.id === booking.id ? { ...b, status: action.late ? 'late' : 'attended', attendedAt: action.at || nowISO() } : b)
      }, action);
    }
    case 'CORRECT_ATTENDANCE': {
      const booking = state.bookings.find(b => b.id === action.bookingId);
      const target = action.status;
      if (!booking || !['attended', 'late', 'missed'].includes(target)) return state;
      const ci = state.classInstances.find(c => c.id === booking.classInstanceId);
      const existing = state.visits.filter(v => v.classInstanceId === booking.classInstanceId && v.clientId === booking.clientId).sort((a, b) => new Date(b.checkInAt) - new Date(a.checkInAt))[0];
      let visits = existing ? state.visits.filter(v => v.id !== existing.id) : state.visits;
      let subs = state.subscriptions;
      if (existing?.subscriptionId) subs = subs.map(s => s.id === existing.subscriptionId ? { ...s, visitsUsed: Math.max(0, s.visitsUsed - 1) } : s);
      if (target !== 'missed') {
        const sub = subs.find(s => s.clientId === booking.clientId && s.status === 'active' && s.endDate >= todayISO());
        const visit = { id: action.visitId || uid('v'), clientId: booking.clientId, subscriptionId: sub?.id || null, checkInAt: action.at || nowISO(), type: 'class', classInstanceId: booking.classInstanceId, trainerId: ci?.trainerId || null, corrected: true };
        visits = [...visits, visit];
        if (sub && sub.visitsTotal != null) subs = subs.map(s => s.id === sub.id ? { ...s, visitsUsed: Math.min(s.visitsTotal, s.visitsUsed + 1) } : s);
        else if (sub) subs = subs.map(s => s.id === sub.id ? { ...s, visitsUsed: s.visitsUsed + 1 } : s);
      }
      return commit(state, { ...state, visits, subscriptions: subs, bookings: state.bookings.map(b => b.id === booking.id ? { ...b, status: target, attendedAt: target === 'missed' ? null : (action.at || nowISO()), correctedAt: action.at || nowISO() } : b) }, action);
    }
    case 'MARK_NO_SHOW': {
      const booking = state.bookings.find(b => b.id === action.bookingId);
      if (!booking) return state;
      const ci = state.classInstances.find(c => c.id === booking.classInstanceId);
      const cl = state.clients.find(c => c.id === booking.clientId);
      let next = { ...state, bookings: state.bookings.map(b => b.id === booking.id ? { ...b, status: 'missed' } : b) };
      next = addNotifications(next, action, [{ userId: 'u_admin', type: 'no_show', text: `Не пришёл: ${clientName(cl)} · ${ci ? typeOf(state, ci.classTypeId).name + ' ' + fmtDateShort(ci.date) : 'занятие'}`, link: '#visits' }]);
      return commit(next, {}, action);
    }
    case 'CHECK_IN': {
      const sub = action.subscriptionId ? state.subscriptions.find(s => s.id === action.subscriptionId) : state.subscriptions.find(s => s.clientId === action.clientId && s.status === 'active' && s.endDate >= todayISO());
      const visit = {
        id: action.visitId || uid('v'), clientId: action.clientId, subscriptionId: sub?.id || null,
        checkInAt: action.at || nowISO(), type: action.visitType || 'free', classInstanceId: action.instanceId || null, trainerId: action.trainerId || null
      };
      let subs = state.subscriptions;
      if (sub && sub.visitsTotal != null) {
        if (sub.visitsUsed >= sub.visitsTotal) return state;
        subs = state.subscriptions.map(s => s.id === sub.id ? { ...s, visitsUsed: s.visitsUsed + 1 } : s);
      } else if (sub) subs = state.subscriptions.map(s => s.id === sub.id ? { ...s, visitsUsed: s.visitsUsed + 1 } : s);
      return commit(state, { ...state, subscriptions: subs, visits: [...state.visits, visit] }, action);
    }
    case 'CREATE_INSTANCES': {
      const list = (action.instances || []).filter(x => x && x.id);
      if (!list.length) return state;
      return commit(state, { ...state, classInstances: [...state.classInstances, ...list] }, action);
    }
    case 'MOVE_INSTANCE': {
      const moved = state.classInstances.find(c => c.id === action.instanceId);
      let next = { ...state, classInstances: state.classInstances.map(ci => ci.id === action.instanceId ? { ...ci, date: action.date, hallId: action.hallId, timeStart: action.timeStart || ci.timeStart } : ci) };
      if (moved) {
        const affected = state.bookings.filter(b => b.classInstanceId === moved.id && ['booked', 'waitlist'].includes(b.status));
        const newTime = action.timeStart || moved.timeStart;
        next = addNotifications(next, action, [
          ...affected.map(b => ({ ...notifTargetForClient(state, b.clientId), type: 'class_moved', text: `Занятие ${typeOf(state, moved.classTypeId).name} перенесено на ${fmtDateShort(action.date)} в ${newTime}`, link: '#client/bookings' })),
          { userId: 'u_admin', type: 'class_moved', text: `Перенесено занятие ${typeOf(state, moved.classTypeId).name}: ${fmtDateShort(action.date)} ${newTime}`, link: `#schedule/${moved.id}` }
        ]);
      }
      return commit(next, {}, action);
    }
    case 'UPDATE_INSTANCE': {
      return commit(state, { ...state, classInstances: state.classInstances.map(ci => ci.id === action.instanceId ? { ...ci, ...action.patch } : ci) }, action);
    }
    case 'CANCEL_CLASS': {
      const ci = state.classInstances.find(c => c.id === action.instanceId);
      if (!ci) return state;
      const affected = state.bookings.filter(b => b.classInstanceId === ci.id && ['booked', 'waitlist'].includes(b.status));
      const bookings = state.bookings.map(b => b.classInstanceId === ci.id && ['booked', 'waitlist'].includes(b.status) ? { ...b, status: 'cancelled', cancelledAt: action.at || nowISO() } : b);
      let next = { ...state, classInstances: state.classInstances.map(c => c.id === ci.id ? { ...c, status: 'cancelled' } : c), bookings };
      next = addNotifications(next, action, [
        ...affected.map(b => ({ ...notifTargetForClient(state, b.clientId), type: 'class_cancelled', text: `Занятие ${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} в ${ci.timeStart} отменено`, link: '#client/bookings' })),
        { userId: 'u_admin', type: 'class_cancelled', text: `Отменено занятие ${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} ${ci.timeStart}`, link: `#schedule/${ci.id}` }
      ]);
      return commit(next, {}, action);
    }
    case 'MOVE_LEAD': {
      const lead = state.leads.find(l => l.id === action.leadId);
      if (!lead || lead.status === action.status) return state;
      const upd = { ...lead, status: action.status, stageHistory: [...(lead.stageHistory || []), { stage: action.status, at: action.at || nowISO() }] };
      return commit(state, { ...state, leads: state.leads.map(l => l.id === lead.id ? upd : l) }, action);
    }
    case 'START_TRIAL': {
      const lead = state.leads.find(l => l.id === action.leadId);
      const ci = state.classInstances.find(c => c.id === action.instanceId);
      if (!lead || !ci) return state;
      let clients = state.clients;
      let clientId = lead.clientId;
      if (!clientId) {
        clientId = action.clientId || uid('cl');
        clients = [...clients, {
          id: clientId, firstName: lead.firstName, lastName: lead.lastName, phone: lead.phone, email: lead.email,
          birthDate: '', gender: 'f', photo: null, source: lead.source, status: 'trial', tags: ['trial'], notes: lead.notes || '',
          createdAt: todayISO(), lifetimeValue: 0, nextVisit: ci.date, visitsCount: 0
        }];
      }
      const activeCount = state.bookings.filter(b => b.classInstanceId === ci.id && ['booked', 'attended', 'late'].includes(b.status)).length;
      const booking = { id: uid('b'), clientId, classInstanceId: ci.id, bookedAt: action.at || nowISO(), status: activeCount >= ci.capacity ? 'waitlist' : 'booked', cancelledAt: null, isTrial: true };
      const leadUpd = { ...lead, clientId, status: 'trial', trialBookedAt: action.at || nowISO(), stageHistory: [...(lead.stageHistory || []), { stage: 'trial', at: action.at || nowISO() }] };
      let next = { ...state, clients, bookings: [...state.bookings, booking], leads: state.leads.map(l => l.id === lead.id ? leadUpd : l) };
      next = addNotifications(next, action, [{ userId: 'u_admin', type: 'trial', text: `Пробное записано: ${lead.firstName} ${lead.lastName} · ${typeOf(state, ci.classTypeId).name} ${fmtDateShort(ci.date)} ${ci.timeStart}`, link: '#leads' }]);
      return commit(next, {}, action);
    }
    case 'CONVERT_LEAD': {
      const lead = state.leads.find(l => l.id === action.leadId);
      if (!lead) return state;
      const upd = { ...lead, status: 'customer', convertedClientId: action.clientId || lead.clientId, convertedAt: action.at || nowISO(), stageHistory: [...(lead.stageHistory || []), { stage: 'customer', at: action.at || nowISO() }] };
      return commit(state, { ...state, leads: state.leads.map(l => l.id === lead.id ? upd : l) }, action);
    }
    case 'SEND_CAMPAIGN': {
      const cmp = action.campaign;
      if (!cmp) return state;
      const recipients = segmentClients(state, cmp.targetSegment);
      const personalize = c => String(cmp.message || '')
        .replaceAll('{name}', `${c.lastName || ''} ${c.firstName || ''}`.trim())
        .replaceAll('{subscription_end}', (() => { const s = activeSub(state, c.id); return s ? fmtDateShort(s.endDate) : ''; })());
      const record = { ...cmp, sentCount: recipients.length };
      let next = { ...state, campaigns: upsertArr(state.campaigns, record) };
      if (cmp.channel === 'app_push') {
        const notifs = recipients.map(c => ({
          id: `n_cmp_${cmp.id}_${c.id}`, ...notifTargetForClient(state, c.id), type: 'broadcast', kind: 'news',
          title: cmp.name, text: personalize(c), broadcastId: 'cmp_' + cmp.id, link: '#client/home', read: false, createdAt: action.at || nowISO()
        }));
        next = { ...next, notifications: [...notifs, ...next.notifications] };
      } else if (cmp.channel === 'client_chat') {
        const msgs = recipients.map(c => ({
          id: `cm_cmp_${cmp.id}_${c.id}`, clientId: c.id, direction: 'out', text: personalize(c),
          createdAt: action.at || nowISO(), readByAdmin: true, readByClient: false, authorId: action.actorId || null
        }));
        next = { ...next, clientMessages: [...(next.clientMessages || []), ...msgs] };
      }
      next = addNotifications(next, action, [{ userId: 'u_admin', type: 'campaign', text: `Кампания «${cmp.name}» (${cmp.channel}): ${recipients.length} получателей`, link: '#marketing' }]);
      return commit(next, {}, action);
    }
    case 'REFUND_PAYMENT': {
      const p = state.payments.find(x => x.id === action.paymentId);
      if (!p) return state;
      const refund = { id: action.refundId || uid('pay'), clientId: p.clientId, amount: -Math.abs(Number(action.amount) || p.amount), type: 'refund', method: p.method, date: todayISO(), subscriptionId: null, description: `Возврат: ${p.description}. Причина: ${action.reason}`, status: 'paid', refundFor: p.id };
      let next = { ...state, payments: [...state.payments, refund], };
      next = addNotifications(next, action, [{ userId: 'u_director', type: 'refund', text: `Оформлен возврат ${money(Math.abs(refund.amount))} · ${clientName(state.clients.find(c => c.id === p.clientId))}`, link: '#finance' }]);
      return commit(next, {}, action);
    }
    case 'ADD_CHAT_MESSAGE': {
      return commit(state, { ...state, chatMessages: [...(state.chatMessages || []), action.message] }, action);
    }
    case 'SEND_CLIENT_MESSAGE': {
      const c = state.clients.find(x => x.id === action.clientId);
      const text = String(action.text || '').trim().slice(0, 2000);
      if (!c || !text) return state;
      const direction = action.direction === 'out' ? 'out' : 'in';
      const msg = {
        id: action.messageId || uid('cm'), clientId: c.id, direction, text,
        createdAt: action.at || nowISO(), readByAdmin: direction === 'out', readByClient: direction === 'in',
        authorId: action.actorId || null
      };
      let next = { ...state, clientMessages: [...(state.clientMessages || []), msg] };
      if (direction === 'in') {
        next = addNotifications(next, action, [
          { userId: 'u_admin', type: 'client_message', text: `Сообщение от ${clientName(c)}: ${text.slice(0, 70)}`, link: `#clients/${c.id}?tab=messages` },
          { userId: 'u_director', type: 'client_message', text: `Сообщение от ${clientName(c)}: ${text.slice(0, 70)}`, link: `#clients/${c.id}?tab=messages` }
        ]);
      } else {
        next = addNotifications(next, action, [{ ...notifTargetForClient(state, c.id), type: 'message', title: 'Сообщение от студии', text, link: '#client/messages' }]);
      }
      return commit(next, {}, action);
    }
    case 'READ_CLIENT_MESSAGES': {
      const cid = action.clientId;
      if (!cid) return state;
      const side = action.side === 'admin' ? 'readByAdmin' : 'readByClient';
      return commit(state, { ...state, clientMessages: (state.clientMessages || []).map(m => m.clientId === cid && !m[side] ? { ...m, [side]: true } : m) }, action);
    }
    case 'SCAN_EVENTS': {
      const today = action.today || todayISO(), at = action.at || nowISO();
      const exists = id => state.notifications.some(n => n.id === id);
      const list = [];
      const autoCamp = state.settings.autoCampaigns || {};
      if (state.settings.notifications.expiringSub) {
        state.subscriptions.filter(s => s.status === 'active' && s.endDate >= today).forEach(s => {
          const days = diffDays(today, s.endDate);
          if ([7, 3, 1].includes(days)) {
            const id = `n_auto_sub_${s.id}_${days}`;
            if (!exists(id)) {
              const cl = state.clients.find(c => c.id === s.clientId);
              list.push({ id, userId: 'u_admin', type: 'sub_expiring', text: `Абонемент ${clientName(cl)} истекает через ${days} ${plural(days, 'день', 'дня', 'дней')}`, link: `#clients/${s.clientId}?tab=subs`, createdAt: at, read: false });
              const cid = `n_client_sub_${s.id}_${days}`;
              if (autoCamp.expiring && !exists(cid)) list.push({ id: cid, ...notifTargetForClient(state, s.clientId), type: 'sub_expiring', title: 'Абонемент истекает', text: `Абонемент истекает через ${days} ${plural(days, 'день', 'дня', 'дней')}. Продлите, чтобы не потерять место в группе.`, link: '#client/subscription', createdAt: at, read: false });
            }
          }
        });
      }
      if (state.settings.notifications.birthday) {
        state.clients.forEach(c => {
          const d = isBirthdaySoon(c, 3);
          if (d !== false) {
            const id = `n_auto_bday_${c.id}_${today.slice(0, 7)}`;
            if (!exists(id)) list.push({ id, userId: 'u_admin', type: 'birthday', text: `День рождения у ${clientName(c)}${d === 0 ? ' сегодня' : ` через ${d} дн.`}`, link: `#clients/${c.id}`, createdAt: at, read: false });
            if (d === 0 && autoCamp.birthday) {
              const cid = `n_client_bday_${c.id}_${today.slice(0, 4)}`;
              if (!exists(cid)) list.push({ id: cid, ...notifTargetForClient(state, c.id), type: 'birthday', title: 'С днём рождения!', text: `${c.firstName}, с днём рождения! Дарим скидку 10% на продление абонемента 🎁`, link: '#client/subscription', createdAt: at, read: false });
            }
          }
        });
      }
      if (state.settings.notifications.sleeping) {
        state.clients.filter(c => clientStatus(state, c) === 'sleeping').slice(0, 6).forEach(c => {
          const id = `n_auto_sleep_${c.id}_${today.slice(0, 7)}`;
          if (!exists(id)) list.push({ id, userId: 'u_admin', type: 'sleeping', text: `Спящий клиент: ${clientName(c)} · больше 30 дней без визита`, link: `#clients/${c.id}`, createdAt: at, read: false });
        });
      }
      if (autoCamp.sleeping) {
        state.clients.filter(c => clientStatus(state, c) === 'sleeping').forEach(c => {
          const id = `n_client_sleep_${c.id}_${today.slice(0, 7)}`;
          if (!exists(id)) list.push({ id, ...notifTargetForClient(state, c.id), type: 'winback', kind: 'news', title: 'Мы скучаем 💜', text: `${c.firstName}, вы давно не были в студии. Запишитесь на ближайшее занятие — будем рады видеть!`, link: '#client/schedule', createdAt: at, read: false });
        });
      }
      if (autoCamp.winback) {
        state.clients.forEach(c => {
          const subs = state.subscriptions.filter(s => s.clientId === c.id);
          if (subs.some(s => s.status === 'active' && s.endDate >= today)) return;
          const last = subs.slice().sort((a, b) => String(b.endDate).localeCompare(String(a.endDate)))[0];
          if (!last || last.endDate >= addDays(today, -60)) return;
          const id = `n_client_winback_${c.id}_${last.endDate}`;
          if (!exists(id)) list.push({ id, ...notifTargetForClient(state, c.id), type: 'winback', kind: 'discount', title: 'Возвращайтесь!', text: `${c.firstName}, дарим скидку на новый абонемент. Выберите тариф и возвращайтесь к нам 💜`, link: '#client/subscription', createdAt: at, read: false });
        });
      }
      let next = { ...state };
      if (list.length) next = { ...next, notifications: [...list, ...next.notifications] };
      // Автопродление: черновик + уведомление
      state.subscriptions.filter(s => s.status === 'expired' && s.autoRenew).forEach(s => {
        const draftId = `draft_${s.id}_${s.endDate}`;
        if (!next.subscriptions.some(x => x.id === draftId)) {
          const plan = state.subscriptionPlans.find(p => p.id === s.planId);
          if (plan) {
            next = { ...next, subscriptions: [...next.subscriptions, { id: draftId, clientId: s.clientId, planId: s.planId, startDate: today, endDate: addDays(today, plan.durationDays), status: 'draft', price: plan.price, paid: 0, visitsTotal: plan.visitsLimit, visitsUsed: 0, freezeHistory: [], paymentId: null, autoRenew: true, draftFor: s.id }] };
            next = { ...next, notifications: [{ id: `n_auto_renew_${s.id}_${s.endDate}`, userId: 'u_admin', type: 'auto_renew', text: `Автопродление: создан черновик для ${clientName(state.clients.find(c => c.id === s.clientId))}`, link: `#subscriptions`, read: false, createdAt: at }, ...next.notifications] };
          }
        }
      });
      return next === state ? state : commit(next, {}, action);
    }
    case 'REORDER': {
      if (!COLLECTIONS.has(action.collection) || !Array.isArray(action.ids)) return state;
      const map = new Map((state[action.collection] || []).map(x => [x.id, x]));
      const reordered = action.ids.map(id => map.get(id)).filter(Boolean);
      (state[action.collection] || []).forEach(x => { if (!action.ids.includes(x.id)) reordered.push(x); });
      return commit(state, { ...state, [action.collection]: reordered }, action);
    }
    case 'DICT_REORDER': {
      const list = state.dictionaries?.[action.key] || [];
      const map = new Map(list.map(x => [x.id, x]));
      const reordered = action.ids.map(id => map.get(id)).filter(Boolean);
      list.forEach(x => { if (!action.ids.includes(x.id)) reordered.push(x); });
      return commit(state, { ...state, dictionaries: { ...state.dictionaries, [action.key]: reordered } }, action);
    }
    case 'RESET_DICTIONARIES': {
      const presets = createDictionaries();
      return commit(state, { ...state, dictionaries: { ...presets, audit: state.dictionaries?.audit || [] } }, action);
    }
    case 'DICT_UPSERT': {
      const list = state.dictionaries?.[action.key] || [];
      const prev = list.find(x => x.id === action.item.id);
      const entry = { timestamp: action.at || nowISO(), userId: action.actorId || null, action: prev ? 'update' : 'create', entityType: action.key, entityId: action.item.id, before: prev || null, after: action.item };
      return commit(state, { ...state, dictionaries: { ...state.dictionaries, [action.key]: upsertArr(list, action.item), audit: [entry, ...(state.dictionaries?.audit || [])].slice(0, 300) } }, action);
    }
    case 'DICT_REMOVE': {
      const list = state.dictionaries?.[action.key] || [];
      const prev = list.find(x => x.id === action.id);
      const entry = { timestamp: action.at || nowISO(), userId: action.actorId || null, action: 'delete', entityType: action.key, entityId: action.id, before: prev, after: null };
      return commit(state, { ...state, dictionaries: { ...state.dictionaries, [action.key]: list.filter(x => x.id !== action.id), audit: [entry, ...(state.dictionaries?.audit || [])].slice(0, 300) } }, action);
    }
    case 'AUDIT_LOG': {
      return commit(state, { ...state, dictionaries: { ...state.dictionaries, audit: [action.entry, ...(state.dictionaries?.audit || [])].slice(0, 300) } }, action);
    }
    case 'FIN_SET_PATH': {
      const fin = setDeep(state.financial, action.path, action.value);
      return commit(state, { ...state, financial: fin }, action);
    }
    case 'FIN_PATCH': {
      let fin = state.financial;
      Object.entries(action.patch || {}).forEach(([k, v]) => { fin = setDeep(fin, k, v); });
      return commit(state, { ...state, financial: fin }, action);
    }
    case 'FIN_UPSERT_ITEM': {
      const arr = getDeep(state.financial, action.path) || [];
      const fin = setDeep(state.financial, action.path, upsertArr(arr, action.item));
      return commit(state, { ...state, financial: fin }, action);
    }
    case 'FIN_REMOVE_ITEM': {
      const arr = getDeep(state.financial, action.path) || [];
      const fin = setDeep(state.financial, action.path, removeArr(arr, action.id));
      return commit(state, { ...state, financial: fin }, action);
    }
    case 'FIN_ADD_SCENARIO': {
      return commit(state, { ...state, financialScenarios: [...state.financialScenarios, action.scenario] }, action);
    }
    case 'FIN_UPDATE_SCENARIO': {
      return commit(state, { ...state, financialScenarios: state.financialScenarios.map(x => x.id === action.scenario.id ? action.scenario : x) }, action);
    }
    case 'FIN_DELETE_SCENARIO': {
      return commit(state, { ...state, financialScenarios: state.financialScenarios.filter(x => x.id !== action.id), activeScenarioId: state.activeScenarioId === action.id ? 'fs_base' : state.activeScenarioId }, action);
    }
    case 'SET_ACTIVE_SCENARIO': {
      return commit(state, { ...state, activeScenarioId: action.id }, action);
    }
    default: return state;
  }
}

function loadInitialState() {
  // Оставлено для автономного режима/легаси-импорта. Серверный режим
  // загружает состояние из API (см. App в admin/index.html).
  return createSeed();
}

// ===== СПРАВОЧНИКИ (всё редактируется в UI) =====
function createDictionaries() {
  return {
    specializations: [
      { id: 'sp_yoga', name: 'Йога', color: '#10b981' }, { id: 'sp_stretch', name: 'Стретчинг', color: '#06b6d4' },
      { id: 'sp_strength', name: 'Силовые', color: '#f59e0b' }, { id: 'sp_cardio', name: 'Кардио', color: '#f43f5e' },
      { id: 'sp_func', name: 'Функциональный', color: '#6366f1' }, { id: 'sp_pilates', name: 'Пилатес', color: '#a855f7' },
      { id: 'sp_crossfit', name: 'Кроссфит', color: '#f97316' }, { id: 'sp_rehab', name: 'Реабилитация', color: '#0ea5e9' }
    ],
    capexCategories: [
      { id: 'renovation', name: 'Ремонт', color: '#f59e0b', icon: 'hammer', depreciable: true, defaultLife: 60 },
      { id: 'equipment', name: 'Оборудование', color: '#8b5cf6', icon: 'dumbbell', depreciable: true, defaultLife: 72 },
      { id: 'furniture', name: 'Мебель', color: '#0ea5e9', icon: 'armchair', depreciable: true, defaultLife: 48 },
      { id: 'it', name: 'IT и техника', color: '#6366f1', icon: 'monitor', depreciable: true, defaultLife: 36 },
      { id: 'intangible', name: 'НМА и бренд', color: '#ec4899', icon: 'sparkles', depreciable: true, defaultLife: 36 },
      { id: 'startup', name: 'Старт и лицензии', color: '#64748b', icon: 'file-check', depreciable: false, defaultLife: 0 },
      { id: 'marketing', name: 'Маркетинг', color: '#f43f5e', icon: 'megaphone', depreciable: false, defaultLife: 0 },
      { id: 'deposit', name: 'Депозит', color: '#14b8a6', icon: 'landmark', depreciable: false, defaultLife: 0 },
      { id: 'working_capital', name: 'Оборотный капитал', color: '#84cc16', icon: 'wallet', depreciable: false, defaultLife: 0 }
    ],
    opexCategories: [
      { id: 'rent', name: 'Аренда', color: '#f59e0b', icon: 'building', inflation: 5 },
      { id: 'utilities', name: 'Коммуналка', color: '#0ea5e9', icon: 'zap', inflation: 6 },
      { id: 'payroll', name: 'ФОТ', color: '#8b5cf6', icon: 'users', inflation: 7 },
      { id: 'marketing', name: 'Маркетинг', color: '#f43f5e', icon: 'megaphone', inflation: 5 },
      { id: 'outsource', name: 'Аутсорс', color: '#10b981', icon: 'briefcase', inflation: 5 },
      { id: 'software', name: 'ПО и сервисы', color: '#6366f1', icon: 'monitor', inflation: 3 },
      { id: 'maintenance', name: 'Обслуживание', color: '#64748b', icon: 'wrench', inflation: 5 },
      { id: 'supplies', name: 'Расходники', color: '#14b8a6', icon: 'package', inflation: 5 },
      { id: 'other', name: 'Прочее', color: '#94a3b8', icon: 'more-horizontal', inflation: 5 }
    ],
    leadSources: [
      { id: 'instagram', name: 'Instagram', color: '#ec4899', icon: 'instagram', cac: 1200 },
      { id: 'site', name: 'Сайт', color: '#0ea5e9', icon: 'globe', cac: 800 },
      { id: 'referral', name: 'Рекомендация', color: '#10b981', icon: 'users', cac: 300 },
      { id: 'ads', name: 'Реклама', color: '#f59e0b', icon: 'megaphone', cac: 1500 },
      { id: 'walkin', name: 'Пришёл сам', color: '#8b5cf6', icon: 'footprints', cac: 0 },
      { id: 'other', name: 'Другое', color: '#64748b', icon: 'circle', cac: 0 }
    ],
    clientTags: [
      { id: 'vip', name: 'VIP', color: '#8b5cf6' }, { id: 'morning', name: 'Утро', color: '#f59e0b' },
      { id: 'evening', name: 'Вечер', color: '#6366f1' }, { id: 'yoga', name: 'Йога', color: '#10b981' },
      { id: 'corporate', name: 'Корпоративный', color: '#0ea5e9' }, { id: 'online', name: 'Онлайн', color: '#14b8a6' },
      { id: 'family', name: 'Семья', color: '#ec4899' }, { id: 'trial', name: 'Пробное', color: '#64748b' }
    ],
    paymentMethods: [
      { id: 'cash', name: 'Наличные', icon: 'banknote', acquiringPct: 0 }, { id: 'card', name: 'Карта', icon: 'credit-card', acquiringPct: 2 },
      { id: 'sbp', name: 'СБП', icon: 'smartphone', acquiringPct: 0.7 }, { id: 'transfer', name: 'Перевод', icon: 'landmark', acquiringPct: 0 },
      { id: 'certificate', name: 'Сертификат', icon: 'gift', acquiringPct: 0 }
    ],
    marketingChannels: [
      { id: 'sms', name: 'SMS', icon: 'message-square', cost: 3 }, { id: 'email', name: 'Email', icon: 'mail', cost: 0.2 },
      { id: 'whatsapp', name: 'WhatsApp', icon: 'message-circle', cost: 1 }, { id: 'telegram', name: 'Telegram', icon: 'send', cost: 0 },
      { id: 'app_push', name: 'Уведомление в приложение', icon: 'bell', cost: 0 }, { id: 'client_chat', name: 'Чат клиенту в приложении', icon: 'message-circle', cost: 0 }
    ],
    documentTypes: [
      { id: 'act', name: 'Акт выполненных работ', icon: 'file-check' }, { id: 'invoice', name: 'Счёт на оплату', icon: 'file-text' },
      { id: 'contract', name: 'Договор', icon: 'file-signature' }, { id: 'esf', name: 'ЭСЧФ (счёт-фактура)', icon: 'file' }, { id: 'ttn', name: 'ТТН', icon: 'truck' },
      { id: 'addendum', name: 'Доп. соглашение', icon: 'file-plus' }
    ],
    cancelReasons: [
      { id: 'illness', name: 'Болезнь', color: '#f59e0b', consumeVisit: false }, { id: 'personal', name: 'Личные обстоятельства', color: '#0ea5e9', consumeVisit: false },
      { id: 'no_show', name: 'Без предупреждения', color: '#f43f5e', consumeVisit: true }, { id: 'studio', name: 'По инициативе студии', color: '#64748b', consumeVisit: false }
    ],
    quickReplies: [
      { id: 'qr_next', trigger: 'next_class', name: 'Напоминание о занятии', description: '{name}, напоминаем, что вы записаны на {class} {when} в {time}{trainer}. Ждём вас в студии!' },
      { id: 'qr_next_short', trigger: 'next_class', name: 'Короткое напоминание', description: 'Ждём вас {when} в {time} на {class}. Если планы изменились — отмените запись в приложении.' },
      { id: 'qr_wait', trigger: 'waitlist', name: 'Лист ожидания', description: '{name}, напоминаем: вы в листе ожидания на {class} {when} в {time}. Если место освободится, мы сразу сообщим.' },
      { id: 'qr_sub', trigger: 'sub_expiring', name: 'Абонемент истекает', description: '{name}, ваш абонемент действует до {subEnd} (осталось {days} дн.{visits}). Продлить можно в приложении в разделе «Абонемент».' },
      { id: 'qr_nosub', trigger: 'no_sub', name: 'Нет абонемента', description: '{name}, у вас нет активного абонемента. Выбрать тариф можно в приложении в разделе «Абонемент».' },
      { id: 'qr_bday', trigger: 'birthday', name: 'День рождения', description: 'С днём рождения, {name}! Ждём вас на тренировке 🎉' },
      { id: 'qr_bday_soon', trigger: 'birthday_soon', name: 'С наступающим ДР', description: '{name}, с наступающим днём рождения! Ждём вас в студии 🎁' },
      { id: 'qr_hello', trigger: 'always', name: 'Приветствие', description: 'Здравствуйте! Чем можем помочь?' },
      { id: 'qr_wait_answer', trigger: 'always', name: 'Ответим позже', description: 'Спасибо за сообщение! Ответим в течение рабочего дня.' },
      { id: 'qr_cancel', trigger: 'always', name: 'Отмена занятия', description: 'Занятие отменено, визит вернули на абонемент.' },
      { id: 'qr_move', trigger: 'always', name: 'Перенос записи', description: 'Да, можно перенести запись — выберите другое время в расписании в приложении.' },
      { id: 'qr_pay', trigger: 'always', name: 'Оплата', description: 'Оплата получена, спасибо! Абонемент продлён.' },
      { id: 'qr_bye', trigger: 'always', name: 'До встречи', description: 'До встречи в студии! Хорошей тренировки 💜' }
    ],
    absenceTypes: [
      { id: 'vacation', name: 'Отпуск', color: '#10b981', paid: true }, { id: 'sick', name: 'Больничный', color: '#f59e0b', paid: true },
      { id: 'unpaid', name: 'Без оплаты', color: '#64748b', paid: false }
    ],
    noteCategories: [
      { id: 'health', name: 'Здоровье', color: '#f43f5e' }, { id: 'preference', name: 'Предпочтения', color: '#8b5cf6' },
      { id: 'payment', name: 'Оплата', color: '#10b981' }, { id: 'other', name: 'Прочее', color: '#64748b' }
    ],
    leadStatuses: [
      { id: 'new', name: 'Новые', color: '#64748b', order: 1, final: false }, { id: 'contacted', name: 'Связались', color: '#0ea5e9', order: 2, final: false },
      { id: 'trial', name: 'Пробное', color: '#8b5cf6', order: 3, final: false }, { id: 'customer', name: 'Купили', color: '#10b981', order: 4, final: true },
      { id: 'rejected', name: 'Отказ', color: '#f43f5e', order: 5, final: true }
    ],
    positions: [
      { id: 'director', name: 'Директор' }, { id: 'admin', name: 'Администратор' }, { id: 'trainer', name: 'Тренер' },
      { id: 'client', name: 'Клиент' }, { id: 'accountant', name: 'Бухгалтер (аутсорс)' }
    ],
    taxRegimes: [],
    clientSegments: [
      { id: 'seg_active', name: 'Все активные', rules: [{ field: 'status', op: '=', value: 'active' }] },
      { id: 'seg_sleeping', name: 'Спящие 30д', rules: [{ field: 'status', op: '=', value: 'sleeping' }] },
      { id: 'seg_churned', name: 'Churned 90д', rules: [{ field: 'status', op: '=', value: 'churned' }] },
      { id: 'seg_birthday', name: 'Дни рождения месяца', rules: [{ field: 'birthday', op: '=', value: 'month' }] },
      { id: 'seg_vip', name: 'VIP', rules: [{ field: 'tags', op: 'in', value: 'vip' }] }
    ],
    units: [
      { id: 'pcs', name: 'Штука', short: 'шт' }, { id: 'month', name: 'Месяц', short: 'мес' }, { id: 'sqm', name: 'Квадратный метр', short: 'м²' },
      { id: 'kg', name: 'Килограмм', short: 'кг' }, { id: 'hour', name: 'Час', short: 'ч' }
    ],
    audit: []
  };
}
function dictList(state, key) { return (state.dictionaries && state.dictionaries[key]) || []; }
function dictName(state, key, id) { return (dictList(state, key).find(x => x.id === id) || {}).name || id || '—'; }

// ===== ФИНАНСОВЫЙ КОНТУР: СИД =====
function createFinancialSeed(today) {
  const d = n => addDays(today, n);
  return {
    entity: {
      legalForm: 'ООО', taxRegime: '', taxRate: 0, vatRate: 0, insuranceRate: 0.346,
      ndflRate: 0.13, openingDate: d(-330), horizonMonths: 36, discountRate: 0.15, studioArea: 300,
      startClients: 150, clientGrowthPct: 0.07, clientCap: 550, arpu: 6500, avgVisitsPerClient: 4,
      bepVariablePerClient: 1200, openingCash: 2000000, fixedTaxCost: 0
    },
    capex: [
      { id: 'cx1', category: 'renovation', name: 'Ремонт и отделка', amount: 3500000, usefulLifeMonths: 60, startDate: d(-330), isDepreciable: true, notes: 'Неотделимые улучшения' },
      { id: 'cx2', category: 'equipment', name: 'Кардиотренажёры', amount: 2200000, usefulLifeMonths: 72, startDate: d(-320), isDepreciable: true },
      { id: 'cx3', category: 'equipment', name: 'Силовые тренажёры', amount: 1800000, usefulLifeMonths: 72, startDate: d(-320), isDepreciable: true },
      { id: 'cx4', category: 'equipment', name: 'Групповое оборудование', amount: 600000, usefulLifeMonths: 60, startDate: d(-320), isDepreciable: true },
      { id: 'cx5', category: 'furniture', name: 'Мебель, ресепшн, шкафчики', amount: 800000, usefulLifeMonths: 48, startDate: d(-315), isDepreciable: true },
      { id: 'cx6', category: 'it', name: 'IT, CRM, касса, звук', amount: 400000, usefulLifeMonths: 36, startDate: d(-315), isDepreciable: true },
      { id: 'cx7', category: 'intangible', name: 'Бренд, сайт, вывеска', amount: 500000, usefulLifeMonths: 36, startDate: d(-330), isDepreciable: true },
      { id: 'cx8', category: 'startup', name: 'Регистрация, лицензии, разрешения', amount: 150000, usefulLifeMonths: 0, startDate: d(-345), isDepreciable: false },
      { id: 'cx9', category: 'marketing', name: 'Стартовый маркетинг', amount: 500000, usefulLifeMonths: 0, startDate: d(-330), isDepreciable: false },
      { id: 'cx10', category: 'deposit', name: 'Депозит по аренде (3 мес)', amount: 900000, usefulLifeMonths: 0, startDate: d(-330), isDepreciable: false },
      { id: 'cx11', category: 'working_capital', name: 'Оборотный капитал (буфер)', amount: 2000000, usefulLifeMonths: 0, startDate: d(-300), isDepreciable: false }
    ],
    opex: [
      { id: 'op1', category: 'rent', name: 'Аренда помещения 300 м²', amount: 300000, inflationPct: 0.05, enabled: true },
      { id: 'op2', category: 'utilities', name: 'Коммуналка, электричество, вода', amount: 60000, inflationPct: 0.06, enabled: true },
      { id: 'op3', category: 'payroll', name: 'ФОТ штатных (админы, уборка, управляющий)', amount: 350000, inflationPct: 0.07, enabled: true },
      { id: 'op4', category: 'payroll', name: 'Страховые взносы (30%)', amount: 105000, inflationPct: 0.07, enabled: true },
      { id: 'op5', category: 'marketing', name: 'Маркетинг (постоянный)', amount: 150000, inflationPct: 0.05, enabled: true },
      { id: 'op6', category: 'outsource', name: 'Бухгалтер на аутсорсе', amount: 12000, inflationPct: 0.05, enabled: true },
      { id: 'op7', category: 'outsource', name: 'Юрист на аутсорсе', amount: 8000, inflationPct: 0.05, enabled: true },
      { id: 'op8', category: 'software', name: 'CRM, ПО, эквайринг-обвязка', amount: 8000, inflationPct: 0.03, enabled: true },
      { id: 'op9', category: 'maintenance', name: 'Обслуживание тренажёров', amount: 15000, inflationPct: 0.05, enabled: true },
      { id: 'op10', category: 'supplies', name: 'Расходники (вода, полотенца, уборка)', amount: 20000, inflationPct: 0.05, enabled: true },
      { id: 'op11', category: 'other', name: 'Прочее (непредвиденное)', amount: 25000, inflationPct: 0.05, enabled: true }
    ],
    variableRates: { acquiringPct: 0.02, trainerCommissionPct: 0.30, commissionShare: 0.55, materialsPerVisit: 30, taxRatePct: 0.05 },
    accounting: {
      provider: 'ООО «БухПартнёр»', monthlyFee: 12000,
      services: ['Расчёт зарплаты', 'Налоги и отчётность', 'Отчётность в МНС', 'Отчётность в ФСЗН', 'Первичка', 'Консультации', 'Кадровый учёт'],
      contractStart: d(-300),
      reportingCalendar: [
        { month: 1, day: 20, deadline: 'Налоговая декларация за IV квартал' },
        { month: 1, day: 22, deadline: 'Уплата налога за IV квартал' },
        { month: 1, day: 20, deadline: 'Отчёт ПУ-3 в ФСЗН за IV квартал' },
        { month: 4, day: 20, deadline: 'Налоговая декларация за I квартал' },
        { month: 4, day: 22, deadline: 'Уплата налога за I квартал' },
        { month: 7, day: 20, deadline: 'Налоговая декларация за II квартал' },
        { month: 7, day: 22, deadline: 'Уплата налога за II квартал' },
        { month: 10, day: 20, deadline: 'Налоговая декларация за III квартал' },
        { month: 10, day: 22, deadline: 'Уплата налога за III квартал' }
      ],
      documents: [
        { id: 'doc1', type: 'act', period: monthKey(d(-30)), amount: 12000, status: 'signed', signedAt: d(-25) },
        { id: 'doc2', type: 'invoice', period: monthKey(today), amount: 12000, status: 'pending', signedAt: null },
        { id: 'doc3', type: 'act', period: monthKey(d(-60)), amount: 12000, status: 'signed', signedAt: d(-55) }
      ]
    },
    loans: [
      { id: 'ln1', name: 'Кредит на оборудование', amount: 5000000, ratePct: 0.18, termMonths: 36, startDate: d(-300), paymentType: 'annuity' }
    ],
    cashEvents: [
      { id: 'ce1', monthOffset: 6, name: 'Замена покрытия', amount: -180000, type: 'out' },
      { id: 'ce2', monthOffset: 10, name: 'Страховка', amount: -60000, type: 'out' }
    ]
  };
}

// ===== FIN: ДВИЖОК ФИНАНСОВОЙ МОДЕЛИ =====
function annuityPayment(principal, monthlyRate, term) {
  if (!term || term <= 0) return 0;
  if (!monthlyRate) return principal / term;
  return principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -term));
}
function loanSchedule(loan, horizon, startMonthDate) {
  const out = [];
  if (!loan) return out;
  const rate = (Number(loan.ratePct) || 0) / 12;
  const term = Number(loan.termMonths) || 0;
  const payment = annuityPayment(loan.amount, rate, term);
  let balance = loan.amount;
  const loanStart = parseISO(loan.startDate);
  // сколько платежей прошло до начала горизонта
  let elapsed = 0;
  while (elapsed < term) {
    const payDate = new Date(loanStart.getFullYear(), loanStart.getMonth() + elapsed, loanStart.getDate());
    if (payDate >= startMonthDate) break;
    const interest = balance * rate;
    balance = Math.max(0, balance - (payment - interest));
    elapsed++;
  }
  for (let m = 0; m < horizon && elapsed < term; m++, elapsed++) {
    const interest = balance * rate;
    const principal = Math.min(balance, Math.max(0, payment - interest));
    balance = Math.max(0, balance - principal);
    out.push({ month: m, payment, interest, principal, balance });
  }
  return out;
}
function financialModel(state, overrides = null) {
  const fin = state.financial || createFinancialSeed(todayISO());
  const ent = { ...fin.entity };
  const ov = overrides || (state.financialScenarios || []).find(x => x.id === state.activeScenarioId)?.overrides || {};
  const priceMultiplier = Number(ov['pricing.priceMultiplier'] || ov['pricing.allPricesMultiplier'] || 1);
  const attendanceMultiplier = Number(ov['operating.attendanceMultiplier'] || 1);
  const horizon = clamp(Number(ent.horizonMonths) || 36, 1, 120);
  const now = parseISO(todayISO());
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthly = [];
  const depreciationSchedule = [];
  const loans = (fin.loans || []).map(l => ({ loan: l, schedule: loanSchedule(l, horizon, startMonth) }));
  let openingCash = Number(ent.openingCash) || 0;
  let cash = openingCash;
  for (let m = 0; m < horizon; m++) {
    const date = new Date(startMonth.getFullYear(), startMonth.getMonth() + m, 1);
    const cap = Number(ent.clientCap) || 500;
    const clients = Math.min(cap, Number(ent.startClients || 120) * Math.pow(1 + Number(ent.clientGrowthPct || 0.04), m));
    const revenue = clients * Number(ent.arpu || 6500) * priceMultiplier * attendanceMultiplier;
    const visits = clients * Number(ent.avgVisitsPerClient || 4) * attendanceMultiplier;
    const rates = fin.variableRates || {};
    const trainerComm = revenue * Number(rates.trainerCommissionPct || 0.30) * Number(rates.commissionShare ?? 0.55);
    const acquiring = revenue * Number(rates.acquiringPct || 0.02);
    const taxMode = (state.dictionaries?.taxRegimes || []).find(t => t.id === ent.taxRegime) || {};
    const taxRate = Number(ent.taxRate ?? (Number(taxMode.ratePct) || 0) / 100);
    const incomeTax = taxMode.formula === 'income' ? revenue * taxRate
      : taxMode.formula === 'income_minus_expenses' ? Math.max(0, revenue - sum(fin.opex, o => o.amount)) * taxRate
        : taxMode.formula === 'fixed' ? (Number(taxMode.fixedAnnual ?? ent.fixedTaxCost) || 0) / 12 : 0;
    const materials = visits * Number(rates.materialsPerVisit || 30);
    const variable = trainerComm + acquiring + incomeTax + materials;
    const opexItems = (fin.opex || []).filter(o => o.enabled !== false).map(o => {
      const mult = Number(ov[`opex.${o.id}.multiplier`] || 1);
      return { ...o, effective: o.amount * mult * Math.pow(1 + (Number(o.inflationPct) || 0) / 12, m) };
    });
    const opex = sum(opexItems, o => o.effective);
    const amortByItem = {};
    (fin.capex || []).forEach(cx => {
      if (!cx.isDepreciable || !cx.usefulLifeMonths) return;
      const st = parseISO(cx.startDate);
      const stMonth = new Date(st.getFullYear(), st.getMonth(), 1);
      const diff = (date.getFullYear() - stMonth.getFullYear()) * 12 + date.getMonth() - stMonth.getMonth();
      if (diff >= 0 && diff < cx.usefulLifeMonths) amortByItem[cx.id] = cx.amount / cx.usefulLifeMonths;
    });
    const amortization = sum(Object.values(amortByItem));
    depreciationSchedule.push({ month: m, date: isoDate(date), byItem: amortByItem, total: amortization });
    let interest = 0, principal = 0;
    loans.forEach(ls => { const row = ls.schedule.find(x => x.month === m); if (row) { interest += row.interest; principal += row.principal; } });
    const ebitda = revenue - variable - opex;
    const ebit = ebitda - amortization - interest;
    const profitTax = taxMode.formula === 'profit' ? Math.max(0, ebit * taxRate) : 0;
    const netProfit = ebit - profitTax;
    const oneOff = sum((fin.cashEvents || []).filter(e => Number(e.monthOffset) === m), e => -Number(e.amount || 0));
    const cashIn = revenue;
    const cashOut = variable + opex + interest + principal + profitTax - oneOff;
    const netCash = cashIn - cashOut;
    // Кредит — финансовый поток, не операционный: учитываем в кассе, но не в NPV/IRR.
    const financingIn = m === 0 ? sum(fin.loans || [], l => l.amount) : 0;
    cash += netCash + financingIn;
    monthly.push({
      m, month: monthKey(isoDate(date)), date: isoDate(date), clients, revenue, trainerComm, acquiring, incomeTax, materials,
      variable, opex, amortization, interest, principal, ebitda, ebit, profitTax, netProfit,
      cashIn, cashOut, netCash, financingIn, cash, opexItems, amortByItem
    });
  }
  const capexTotal = sum(fin.capex, x => x.amount);
  const flows = [-capexTotal, ...monthly.map(x => x.netCash)];
  const rate = Number(ov['entity.discountRate'] ?? ent.discountRate) || 0.15;
  // Ставка дисконтирования годовая — переводим в месячную.
  const monthlyRate = rate / 12;
  const npvAt = mr => flows.reduce((s, cf, t) => s + cf / Math.pow(1 + mr, t), 0);
  const npv = npvAt(monthlyRate);
  let irrMonthly = 0;
  if (npvAt(0) > 0) {
    let lo = 0, hi = 0.25;
    if (npvAt(hi) > 0) irrMonthly = hi;
    else {
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (npvAt(mid) > 0) lo = mid; else hi = mid;
      }
      irrMonthly = (lo + hi) / 2;
    }
  }
  const irr = Math.pow(1 + irrMonthly, 12) - 1;
  let payback = null, cumulative = 0;
  for (let t = 0; t < flows.length; t++) {
    cumulative += flows[t];
    if (t > 0 && cumulative >= 0) { payback = t; break; }
  }
  const pvPositive = flows.slice(1).reduce((s, cf, i) => s + cf / Math.pow(1 + monthlyRate, i + 1), 0);
  const pi = capexTotal ? pvPositive / capexTotal : 0;
  const roi = capexTotal ? (sum(monthly, x => x.netProfit) - capexTotal) / capexTotal : 0;
  const totalOpex = sum(fin.opex, o => o.amount);
  const bepClients = Math.max(0, totalOpex / Math.max(1, Number(ent.arpu) - Number(ent.bepVariablePerClient)));
  const bepMonth = (monthly.find(x => x.ebitda >= 0) || {}).m;
  const bep = monthly.find(x => x.ebitda >= 0);
  const runway = monthly.find(x => x.cash < 0);
  const totals = {
    revenue: sum(monthly, x => x.revenue), variable: sum(monthly, x => x.variable), opex: sum(monthly, x => x.opex),
    ebitda: sum(monthly, x => x.ebitda), amortization: sum(monthly, x => x.amortization), interest: sum(monthly, x => x.interest),
    tax: sum(monthly, x => x.taxUsn + x.profitTax), netProfit: sum(monthly, x => x.netProfit), capex: capexTotal,
    cashChange: monthly.length ? monthly[monthly.length - 1].cash - openingCash : 0
  };
  const kpis = {
    revenueYear: sum(monthly.slice(0, 12), x => x.revenue), ebitdaYear: sum(monthly.slice(0, 12), x => x.ebitda),
    cashAtMonth12: monthly[11]?.cash || 0, npv, irr, payback, roi, pi, bepClients,
    bepMonth: bepMonth == null ? null : bepMonth + 1, bepRevenue: bep ? bep.revenue : 0,
    capex: capexTotal, discountRate: rate, horizon, minCash: Math.min(...monthly.map(x => x.cash)), runway: runway ? runway.m + 1 : null
  };
  return { monthly, totals, kpis, depreciationSchedule, startMonth: isoDate(startMonth) };
}
function taxComparison(state, result) {
  const fin = state.financial;
  const ent = fin.entity;
  const revenue = result.totals.revenue;
  const opexVar = result.totals.opex + result.totals.variable;
  const payroll = sum(fin.opex.filter(o => o.category === 'payroll'), o => o.amount) * result.kpis.horizon;
  const insurance = payroll * Number(ent.insuranceRate || .346);
  const modes = (state.dictionaries?.taxRegimes || []).filter(t => t.active !== false);
  const profitBase = Math.max(0, revenue - opexVar - result.totals.amortization - result.totals.interest);
  return modes.map(m => {
    let tax = 0, note = '';
    if (m.formula === 'income') {
      tax = Math.max(0, revenue * (Number(m.ratePct) / 100));
      note = Number(m.vatRate) ? `Ставка ${m.ratePct}% для плательщиков НДС` : `Ставка ${m.ratePct}% без НДС`;
    } else if (m.formula === 'income_minus_expenses') {
      tax = Math.max(0, revenue - opexVar) * (Number(m.ratePct) / 100);
      note = 'Налог с разницы доходов и расходов';
    } else if (m.formula === 'fixed') {
      tax = Number(m.fixedAnnual ?? ent.fixedTaxCost) || 0;
      note = 'Фиксированная сумма за период';
    } else {
      tax = profitBase * (Number(m.ratePct) / 100);
      note = 'Налог на прибыль' + (Number(m.vatRate) ? ` · НДС ${m.vatRate}% справочно` : '');
    }
    return { ...m, tax, note, insurance };
  }).sort((a, b) => a.tax - b.tax);
}


// Экспорт для Node.js (на сервере).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TOKENS_KEY, API_BASE, SERVER_MODE, SCHEMA_VERSION, DEMO_PASSWORD, DEMO_PASSWORD_HASH, DAY_MS, WEEKDAYS_SHORT, WEEKDAYS_FULL, MONTHS, MONTHS_SHORT, MONTHS_GEN, cx, pad2, clamp, sum, uniq, pct, isoDate, parseISO, todayISO, nowISO, addDays, diffDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, monthKey, monthLabel, fmtDate, fmtDateShort, fmtDateTime, fmtTime, money, compactMoney, initials, plural, normalizePhone, byPhoneDigits, isValidPhone, isValidEmail, phoneDigits, formatPhoneInput, timeToMin, minToTime, rangesOverlap, weekdayKey, weekdayIndex, uid, opId, mulberry32, pick, ri, weighted, downloadFile, toCSV, readFileAsText, useDebounced, useMedia, useCountUp, useHashRoute, navigate, openDrawer, closeDrawer, overlayStack, useEscape, CLIENT_STATUS, SUB_STATUS, BOOKING_STATUS, LEAD_STAGES, SOURCES, sourceLabel, createSeed, makeReviewsFromVisits, clientName, trainerName, hallName, typeOf, planOf, trainerOf, clientOf, trainerRatingStats, trainerReviewForVisit, activeSubs, activeSub, lastVisitOf, clientLTV, clientStatus, classBookings, classInfo, classStatusMeta, findScheduleConflict, monthKeys, weekKeys, isBirthdaySoon, ROLE_META, PERMS, can, COLLECTIONS, upsertArr, removeArr, commit, mergeSettings, getDeep, setDeep, notificationFor, addNotifications, userForClient, notifTargetForClient, broadcastRecipients, SEGMENTS, segmentClients, clientSubscriptionGate, reducer, loadInitialState, createDictionaries, dictList, dictName, createFinancialSeed, annuityPayment, loanSchedule, financialModel, taxComparison };
}
