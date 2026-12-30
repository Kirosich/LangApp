import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { basicAuth } from './middleware/basicAuth.js';
import { cardsRouter } from './routes/cards.js';
import { contextCheckRouter } from './routes/contextCheck.js';
import { practicePhrasesRouter } from './routes/practicePhrases.js';
import { quizRouter } from './routes/quiz.js';
import { startProductRetention } from './analytics/prune.js';
import { productAnalyticsRouter } from './routes/productAnalytics.js';
import { statsRouter } from './routes/stats.js';
import { sessionsRouter } from './routes/sessions.js';
import { theoryRouter } from './routes/theory.js';
import { theoryReferenceRouter } from './routes/theoryReference.js';
import { gamificationRouter } from './routes/gamification.js';
import { backlogRouter } from './routes/backlog.js';
import { dialoguesRouter } from './routes/dialogues.js';
import { questsRouter } from './routes/quests.js';
import { goalsRouter } from './routes/goals.js';
import { coachingRouter } from './routes/coaching.js';
import { examRouter } from './routes/exam.js';
import { readingRouter } from './routes/reading.js';
import { mediaRouter } from './routes/media.js';
import { proficiencyTestRouter } from './routes/proficiencyTest.js';
import { vocabRouter } from './routes/vocab.js';
import { lifeChallengesRouter } from './routes/lifeChallenges.js';
import { writingFocusRouter } from './routes/writingFocus.js';
import { writingRouter } from './routes/writing.js';
import { friendsRouter, joinRouter } from './routes/friends.js';
import { duelsRouter } from './routes/duels.js';
import { telegramRouter } from './routes/telegram.js';
import { roomsRouter } from './routes/rooms.js';
import { notificationsRouter } from './routes/notifications.js';
import { placementRouter } from './routes/placement.js';
import { appProgressRouter } from './routes/appProgress.js';
import { appearanceRouter } from './routes/appearance.js';
import { startTelegramBot } from './telegram/bot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const CLIENT_DIST = path.resolve(__dirname, '..', 'client', 'dist');

const app = express();
// gzip for everything (the main JS bundle is ~800 KB raw, ~230 KB gzipped)
// -- nginx in front only proxies, it doesn't compress.
app.use(compression());
// App progress documents (notes + every logged practice) outgrow the default
// 100 KB over time; parsed here first, so the global parser skips them.
app.use('/api/apps', express.json({ limit: '2mb' }));
app.use(express.json());
// Scoped to /api only (not the SPA shell/static assets below) -- gating
// everything used to make the browser/OS's own native "Enter password"
// dialog challenge the very first page load, before the app's own
// Login.jsx ever got a chance to render. That native prompt doesn't
// reliably persist across app restarts (especially iOS PWA standalone
// mode), which is what "постоянно выкидывает" was. A fetch() 401 with
// WWW-Authenticate does NOT trigger that native dialog -- only a
// top-level navigation does -- so scoping this to /api keeps the same
// server-side check but only ever surfaces as a normal in-app login.
// Sign-up through a friend's invite link -- the only API route without a login.
app.use('/api/join', joinRouter);
app.use('/api', basicAuth);

app.use('/api/cards', cardsRouter);
app.use('/api/context-check', contextCheckRouter);
app.use('/api/practice-phrases', practicePhrasesRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/stats', statsRouter);
app.use('/api/product-analytics', productAnalyticsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/theory', theoryRouter);
app.use('/api/theory', theoryReferenceRouter);
app.use('/api/gamification', gamificationRouter);
app.use('/api/backlog', backlogRouter);
app.use('/api/dialogues', dialoguesRouter);
app.use('/api/quests', questsRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/coaching', coachingRouter);
app.use('/api/exam', examRouter);
app.use('/api/reading', readingRouter);
app.use('/api/media', mediaRouter);
app.use('/api/proficiency-tests', proficiencyTestRouter);
app.use('/api/vocab', vocabRouter);
app.use('/api/life-challenges', lifeChallengesRouter);
app.use('/api/writing-focus', writingFocusRouter);
app.use('/api/writing', writingRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/duels', duelsRouter);
app.use('/api/telegram', telegramRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/placement', placementRouter);
app.use('/api/apps', appProgressRouter);
app.use('/api/appearance', appearanceRouter);

// Separate self-contained learning apps the user built elsewhere, served as
// plain static pages next to LangApp (no login, no shared data): e.g.
// apps/guitarism -> /guitarism/. They keep their own progress in the
// browser's localStorage, synced to /api/apps when logged in to LangApp.
const APPS_DIR = path.resolve(__dirname, '..', 'apps');
app.use('/guitarism', express.static(path.join(APPS_DIR, 'guitarism')));

// Content-hashed build files never change, so they can be cached for good.
app.use('/assets', express.static(path.join(CLIENT_DIST, 'assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(CLIENT_DIST));
// A missing file (e.g. an old build's /assets/index-<hash>.js requested by a
// stale cached shell) must be a real 404, not index.html with a 200 -- the
// HTML would be run as JS and the app would hang on a blank screen.
app.get(['/assets/*', /\.[a-z0-9]+$/i], (req, res) => {
  res.sendStatus(404);
});
app.get('*', (req, res) => {
  res.sendFile(path.join(CLIENT_DIST, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`langapp server listening on port ${PORT}`);
});

startProductRetention();
startTelegramBot();
