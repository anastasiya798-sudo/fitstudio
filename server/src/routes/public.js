const express = require('express');
const { z } = require('zod');
const { publicTrialRequest } = require('../actions');

const router = express.Router();

const trialSchema = z.object({
  firstName: z.string().min(1).max(80),
  lastName: z.string().max(80).optional().default(''),
  phone: z.string().min(5).max(40),
  email: z.string().email().or(z.literal('')).optional().default(''),
  contactChannel: z.enum(['telegram', 'instagram', 'viber', 'whatsapp', 'sms']).optional().default('telegram'),
  contactValue: z.string().max(120).optional().default('')
});

// Заявка на пробное с экрана входа клиентского портала.
// Создаёт лид (не клиента) и уведомление администратору.
router.post('/trial-request', async (req, res, next) => {
  try {
    const body = trialSchema.parse(req.body);
    const out = await publicTrialRequest(body, { ip: req.ip });
    res.json({ data: out });
  } catch (e) { next(e); }
});

module.exports = router;
