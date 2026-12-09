import { Router } from 'express';
import { db } from '../db/index.js';
import { GOALS, findLifeChallenge } from '../config/lifeChallenges.js';
import { listLifeChallengeStates, prepStatus as prepStatusFor, withState as withStateFor } from '../lifeChallenges/state.js';
import { boostIntroduceThemeCards } from '../backlog/introduce.js';

export const lifeChallengesRouter = Router();

// Prep/personal state lives in server/lifeChallenges/state.js (shared with
// the Telegram bot); these bind it to the current request's DB.
const prepStatus = (item, language) => prepStatusFor(db, item, language);
const withState = (challenge) => withStateFor(db, challenge);

lifeChallengesRouter.get('/', (req, res) => {
  const { language } = req.query;
  const challenges = listLifeChallengeStates(db, language);
  res.json({ goals: GOALS, challenges });
});

lifeChallengesRouter.get('/:slug', (req, res) => {
  const challenge = findLifeChallenge(req.params.slug);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  res.json({ goal: GOALS.find((g) => g.key === challenge.goal), challenge: withState(challenge) });
});

lifeChallengesRouter.post('/:slug/start', (req, res) => {
  const challenge = findLifeChallenge(req.params.slug);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  db.prepare(`INSERT INTO life_challenge_started (slug) VALUES (?) ON CONFLICT(slug) DO UPDATE SET started_at = datetime('now')`).run(challenge.slug);
  res.json(withState(challenge));
});

// "Отложить" -- takes it out of "в работе" without touching completions.
lifeChallengesRouter.delete('/:slug/start', (req, res) => {
  const challenge = findLifeChallenge(req.params.slug);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  db.prepare('DELETE FROM life_challenge_started WHERE slug = ?').run(challenge.slug);
  res.json(withState(challenge));
});

lifeChallengesRouter.post('/:slug/complete', (req, res) => {
  const challenge = findLifeChallenge(req.params.slug);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 2000) : '';
  db.transaction(() => {
    db.prepare('INSERT INTO life_challenge_completions (slug, note) VALUES (?, ?)').run(challenge.slug, note || null);
    db.prepare('DELETE FROM life_challenge_started WHERE slug = ?').run(challenge.slug);
  })();
  res.json(withState(challenge));
});

// Pull a prep item's theme words from the backlog into SRS, on request.
lifeChallengesRouter.post('/:slug/prep/:index/activate', (req, res) => {
  const challenge = findLifeChallenge(req.params.slug);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  const item = challenge.prep[Number(req.params.index)];
  if (!item || item.type !== 'words') return res.status(400).json({ error: 'Not a words prep item' });
  const status = prepStatus(item, challenge.language);
  const introduced = status.can_activate > 0 ? boostIntroduceThemeCards(db, challenge.language, item.theme, status.can_activate) : 0;
  res.json({ introduced, challenge: withState(challenge) });
});
