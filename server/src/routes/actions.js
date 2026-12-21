const express = require('express');
const { authenticate } = require('../auth');
const { performAction } = require('../actions');

const router = express.Router();

// Единая точка мутаций для админки и клиентского портала.
// Тело: { action: {...}, tabId?: "tab_..." }
router.post('/', authenticate, async (req, res, next) => {
  try {
    const u = req.user;
    const actor = {
      id: u.sub, sub: u.sub, role: u.role,
      clientId: u.clientId || (u.role === 'client' ? u.sub : null),
      name: u.name, trainerId: u.trainerId || null
    };
    const out = await performAction(actor, req.body?.action, { sourceTabId: req.body?.tabId || null, ip: req.ip });
    res.json({ data: out });
  } catch (e) { next(e); }
});

module.exports = router;
