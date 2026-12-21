const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const config = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || 'fitstudio-dev-secret-change-me',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'fitstudio-dev-refresh-secret-change-me',
  accessTtl: process.env.ACCESS_TTL || '15m',
  refreshTtlDays: Number(process.env.REFRESH_TTL_DAYS || 30),
  demoCode: process.env.DEMO_CODE || '1234',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000').split(',').map(s => s.trim()).filter(Boolean),
  ngrokDomain: process.env.NGROK_DOMAIN || '',
  isProd: process.env.NODE_ENV === 'production'
};

module.exports = config;
