const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./config');
const { ensureState, getState } = require('./state');
const authRoutes = require('./routes/auth');
const stateRoutes = require('./routes/state');
const resourceRoutes = require('./routes/resources');
const publicRoutes = require('./routes/public');
const { ApiError } = require('./errors');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false, crossOriginResourcePolicy: false }));
  app.use(cors({
    origin(origin, cb) {
      if (!origin || config.corsOrigins.includes(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true
  }));
  app.use(express.json({ limit: '8mb' }));

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Слишком много попыток. Попробуйте через 15 минут.' } } });
  const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Слишком много запросов' } } });
  const publicLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Слишком много заявок. Попробуйте позже.' } } });

  app.get('/api/health', (req, res) => res.json({ data: { ok: true, name: 'FitStudio API', version: '3.1.0', time: new Date().toISOString() } }));
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/public', publicLimiter, publicRoutes);
  app.use('/api', apiLimiter, stateRoutes);
  app.use('/api', apiLimiter, resourceRoutes);

  const adminDir = path.resolve(__dirname, '..', '..', 'admin');
  const clientDir = path.resolve(__dirname, '..', '..', 'client');
  // Manifest генерируется на сервере: имя студии берётся из настроек.
  app.get('/client/manifest.webmanifest', async (req, res, next) => {
    try {
      await ensureState();
      const name = getState().meta?.studioName || 'FitStudio';
      res.type('application/manifest+json').json({
        name: `${name} — запись`, short_name: name,
        description: 'Расписание, запись на занятия, абонемент и уведомления',
        lang: 'ru', start_url: '/client/', scope: '/client/', display: 'standalone', orientation: 'portrait',
        background_color: '#f8fafc', theme_color: '#7C3AED',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: '/client/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/client/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/client/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      });
    } catch (e) { next(e); }
  });
  app.use('/client', express.static(clientDir));
  app.get('/client', (req, res) => res.sendFile(path.join(clientDir, 'index.html')));
  app.use(express.static(adminDir));
  app.get('/', (req, res) => res.sendFile(path.join(adminDir, 'index.html')));
  app.use('/api', (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API endpoint не найден' } }));

  app.use((err, req, res, next) => {
    if (err instanceof ApiError) return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    if (err?.name === 'ZodError') return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Некорректные данные', details: err.issues } });
    if (err?.code === 'P2002') return res.status(409).json({ error: { code: 'CONFLICT', message: 'Такая запись уже существует' } });
    if (err?.code === 'P2025') return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Запись не найдена' } });
    console.error('[api]', err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Внутренняя ошибка сервера' } });
  });
  return app;
}

module.exports = { createApp };
