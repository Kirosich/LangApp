import { Router } from 'express';
import { createLinkCode, telegramStatus, unlinkTelegram, claimChatToken } from '../telegram/bot.js';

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

// The link the bot sends (main way): /tg/<token> in the app calls this.
telegramRouter.post('/claim/:token', (req, res) => {
  if (!claimChatToken(req.params.token, req.authUser)) return res.status(404).json({ error: 'Ссылка устарела — напиши боту ещё раз, он пришлёт новую' });
  res.json(telegramStatus(req.authUser));
});

telegramRouter.delete('/link', (req, res) => {
  unlinkTelegram(req.authUser);
  res.json(telegramStatus(req.authUser));
});
