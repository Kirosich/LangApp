import { Router } from 'express';
import { createLinkCode, telegramStatus, unlinkTelegram } from '../telegram/bot.js';

// Telegram per user (social stage 6): link / unlink the current user's own
// chat. Linking itself finishes in the bot, when the user presses Start on
// the t.me link with the one-time code.
export const telegramRouter = Router();

telegramRouter.get('/', (req, res) => res.json(telegramStatus(req.authUser)));

telegramRouter.post('/link', (req, res) => {
  const status = telegramStatus(req.authUser);
  if (!status.enabled || !status.bot) return res.status(503).json({ error: 'Бот сейчас недоступен' });
  res.json(createLinkCode(req.authUser));
});

telegramRouter.delete('/link', (req, res) => {
  unlinkTelegram(req.authUser);
  res.json(telegramStatus(req.authUser));
});
