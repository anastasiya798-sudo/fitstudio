const { WebSocketServer } = require('ws');
const crypto = require('crypto');
const { verifyAccess } = require('./auth');

const staffSockets = new Set();
const clientSockets = new Set();
let wss = null;

// Какие каналы доступны роли (см. README, §5.3).
const CHANNEL_ACCESS = {
  director: '*',
  admin: ['sync', 'bookings', 'class-instances', 'clients', 'subscriptions', 'notifications', 'dictionaries'],
  trainer: ['sync', 'bookings', 'class-instances', 'clients', 'notifications'],
  accountant: ['sync', 'finance', 'dictionaries', 'notifications'],
  client: ['client', 'bookings', 'class-instances', 'notifications']
};

function canSubscribe(ctx, channel) {
  if (!channel || typeof channel !== 'string') return false;
  if (channel === 'presence') return ctx.role !== 'client';
  if (ctx.role === 'client') {
    if (channel === 'client' || channel === `client:${ctx.clientId}`) return true;
    if (['notifications', 'bookings', 'class-instances'].includes(channel)) return true;
    if (channel.startsWith('class-instances:')) return true;
    return false;
  }
  const access = CHANNEL_ACCESS[ctx.role] || [];
  if (access === '*') return true;
  if (channel === 'sync') return true;
  return access.includes(channel) || access.some(a => channel.startsWith(a + ':'));
}

function send(ctx, payload) {
  try {
    if (ctx.ws.readyState === 1) ctx.ws.send(JSON.stringify(payload));
  } catch (e) { /* сокет закрывается */ }
}

function broadcastPresence(event, ctx) {
  const msg = { type: 'PRESENCE', event, tabId: ctx.id, user: { id: ctx.sub, name: ctx.name, role: ctx.role, avatarColor: ctx.avatarColor }, timestamp: new Date().toISOString() };
  staffSockets.forEach(s => send(s, msg));
}

function initWs(server) {
  wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { socket.destroy(); return; }
    if (url.pathname !== '/ws') { socket.destroy(); return; }
    let user;
    try { user = verifyAccess(url.searchParams.get('token') || ''); } catch {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req, user));
  });

  wss.on('connection', (ws, req, user) => {
    const ctx = {
      id: crypto.randomUUID(),
      ws,
      role: user.role,
      sub: user.sub,
      clientId: user.clientId || (user.role === 'client' ? user.sub : null),
      name: user.name || 'Пользователь',
      avatarColor: user.avatarColor || '#7C3AED',
      channels: new Set(),
      alive: true
    };
    if (ctx.role === 'client') {
      ctx.channels.add(`client:${ctx.clientId}`);
      ctx.channels.add('notifications');
      clientSockets.add(ctx);
    } else {
      ctx.channels.add('sync');
      staffSockets.add(ctx);
      broadcastPresence('join', ctx);
    }

    ws.on('pong', () => { ctx.alive = true; });
    ws.on('message', raw => {
      let msg;
      try { msg = JSON.parse(String(raw)); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'PING') { send(ctx, { type: 'PONG', timestamp: new Date().toISOString() }); return; }
      if (msg.type === 'SUBSCRIBE') {
        (msg.channels || []).forEach(ch => {
          if (canSubscribe(ctx, ch)) ctx.channels.add(ch);
          else send(ctx, { type: 'ERROR', code: 'FORBIDDEN_CHANNEL', message: `Нет доступа к каналу «${ch}»` });
        });
        send(ctx, { type: 'SUBSCRIBED', channels: Array.from(ctx.channels) });
        return;
      }
      if (msg.type === 'UNSUBSCRIBE') {
        (msg.channels || []).forEach(ch => {
          if (ch !== 'sync' && !String(ch).startsWith('client:')) ctx.channels.delete(ch);
        });
        send(ctx, { type: 'SUBSCRIBED', channels: Array.from(ctx.channels) });
      }
    });
    ws.on('close', () => {
      if (ctx.role === 'client') clientSockets.delete(ctx);
      else { staffSockets.delete(ctx); broadcastPresence('leave', ctx); }
    });
    ws.on('error', () => {});
  });

  const heartbeat = setInterval(() => {
    wss.clients.forEach(ws => {
      const ctx = [...staffSockets, ...clientSockets].find(c => c.ws === ws);
      if (!ctx) return;
      if (!ctx.alive) { try { ws.terminate(); } catch {} return; }
      ctx.alive = false;
      try { ws.ping(); } catch {}
    });
  }, 30000);
  wss.on('close', () => clearInterval(heartbeat));
}

// Полное событие действия — только сотрудникам (данные студии).
function broadcastStaffAction({ action, seq, actor, sourceTabId }) {
  const msg = {
    type: 'EVENT', channel: 'sync', event: 'action', payload: action, seq,
    actor: actor ? { id: actor.id, role: actor.role, name: actor.name } : null,
    sourceTabId: sourceTabId || null, timestamp: new Date().toISOString()
  };
  staffSockets.forEach(ctx => {
    if (ctx.channels.has('sync')) send(ctx, msg);
  });
}

// Клиентам — только сигнал «данные изменились», без чужих данных.
// Портал после этого перезапрашивает свой scoped-срез через REST.
function broadcastClientInvalidate({ seq, reason }) {
  clientSockets.forEach(ctx => {
    send(ctx, {
      type: 'INVALIDATE', channel: `client:${ctx.clientId}`, seq: seq || null,
      reason: reason || 'state_changed', timestamp: new Date().toISOString()
    });
  });
}

function onlineUsers() {
  return [...staffSockets].map(c => ({ id: c.sub, name: c.name, role: c.role, avatarColor: c.avatarColor }));
}

module.exports = { initWs, broadcastStaffAction, broadcastClientInvalidate, onlineUsers, canSubscribe };
