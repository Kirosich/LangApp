import { Router } from 'express';
import { db } from '../db/index.js';
import { shuffle } from '../utils/shuffle.js';
import { buildReverseQuestions, overlaps, russianSenseKeys } from '../utils/quizSenses.js';
import { makeEnglishChoice, prepareEnglishChoiceDictionary } from '../utils/englishChoiceQuality.js';

export const quizRouter = Router();

const VALID_TYPES = new Set(['choice', 'typing', 'matching', 'sentence', 'listening']);

function buildFilterClause(theme, language, alias = 'c') {
  const conditions = [];
  const params = [];
  if (theme) {
    conditions.push(`${alias}.theme = ?`);
    params.push(theme);
  }
  if (language) {
    conditions.push(`${alias}.language = ?`);
    params.push(language);
  }
  return { clause: conditions.length ? `AND ${conditions.join(' AND ')}` : '', params };
}

// Which cards a quiz may draw from. Active ones; with includeMastered also
// every «уже знаю» card wherever it sits -- the placement test marks words
// known without taking them off the backlog, so a plain status = 'active'
// filter silently dropped ~all of them (found by an outside review,
// 2026-12-29); with includeBacklog the rest of the backlog too.
function poolClause(includeMastered, includeBacklog) {
  if (includeBacklog) return includeMastered ? "c.status IN ('active', 'backlog')" : "c.status IN ('active', 'backlog') AND c.mastered_at IS NULL";
  return includeMastered ? "(c.status = 'active' OR c.mastered_at IS NOT NULL)" : "c.status = 'active' AND c.mastered_at IS NULL";
}

function selectQuizCards({ theme, language, count, includeMastered, includeBacklog }) {
  // fsrs_due NULL means "never reviewed since the FSRS switch (Stage D)"
  // -- stays immediately reviewable, same as due_date used to default
  // to today. Backlog cards never have a progress row (see
  // backlog/introduce.js), so this query only ever matches active cards
  // regardless of includeBacklog -- that flag only widens the filler pool.
  const now = new Date().toISOString();
  const { clause, params } = buildFilterClause(theme, language);
  const masteredClause = includeMastered ? '' : 'AND c.mastered_at IS NULL';
  const pool = poolClause(includeMastered, includeBacklog);

  // Cap how much of the quiz comes from "due" cards at half the request.
  // Quizzes never advance FSRS scheduling (only Study's rate() does), so
  // a due pool >= count used to hand back the exact same set on every
  // single call -- those cards can't leave "due" through quizzing alone.
  const dueLimit = Math.ceil(count / 2);
  const due = db
    .prepare(
      `SELECT c.* FROM cards c JOIN progress p ON p.card_id = c.id
       WHERE (p.fsrs_due IS NULL OR p.fsrs_due <= ?) ${masteredClause} ${clause}
       ORDER BY COALESCE(p.fsrs_due, ?) ASC LIMIT ?`
    )
    .all(now, ...params, now, dueLimit);

  const excludeIds = due.map((c) => c.id);
  const placeholders = excludeIds.length ? excludeIds.map(() => '?').join(',') : null;
  const excludeClause = placeholders ? `AND c.id NOT IN (${placeholders})` : '';

  const filler = db
    .prepare(
      `SELECT c.* FROM cards c
       WHERE ${pool} ${clause} ${excludeClause}
       ORDER BY RANDOM() LIMIT ?`
    )
    .all(...params, ...excludeIds, count - due.length);

  const cards = [...due, ...filler];

  // Quiz sessions don't touch FSRS scheduling, so the "due" portion above
  // would otherwise come back in the exact same fsrs_due order every time
  // -- shuffle so repeat quizzes actually feel different.
  return shuffle(cards);
}

// Guided flow: no unintroduced words, no mixed-language distractors, up to
// five targeted + fresh cards. The normal standalone quiz keeps its own pool.
function parseIds(value, max = 100) {
  if (typeof value !== 'string') return [];
  return [...new Set(value.split(',').map(Number).filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, max);
}

function selectFlowCards({ type, language, count, focusIds, excludeIds }) {
  const sentenceClause = type === 'sentence'
    ? "AND c.example_sentence IS NOT NULL AND instr(trim(c.example_sentence), ' ') > 0 AND length(c.example_sentence) <= 150"
    : '';
  const cards = db.prepare(`SELECT c.* FROM cards c WHERE c.language = ?
    AND (c.status = 'active' OR c.mastered_at IS NOT NULL) ${sentenceClause}`).all(language);
  const excluded = new Set(excludeIds), seenTerms = new Set();
  const byId = new Map(cards.map(c => [c.id,c]));
  const picked = [];
  const add = (c) => {
    if (!c || excluded.has(c.id) || seenTerms.has(c.term.trim().toLowerCase()) || picked.length >= count) return;
    seenTerms.add(c.term.trim().toLowerCase());
    picked.push(c);
  };
  // Keep room for variety even when a learner has a long weakness queue.
  for (const id of focusIds) {
    if (picked.length >= Math.ceil(count/2)) break;
    add(byId.get(id));
  }
  for (const c of shuffle(cards)) add(c);
  return shuffle(picked);
}

function buildChoiceQuestions(cards, contextual = false) {
  const allCards = db.prepare('SELECT id, language, term, translation_ru, theme, level FROM cards').all().map(c=>({...c,senses:russianSenseKeys(c.translation_ru)}));
  const english = contextual ? prepareEnglishChoiceDictionary(allCards.filter(c=>c.language==='en')) : [];

  return cards.map((card) => {
    if(contextual && card.language==='en') return makeEnglishChoice(card,english,true);
    const senses=russianSenseKeys(card.translation_ru);
    const distractorPool = allCards.filter(c=>c.id!==card.id && c.language===card.language && !overlaps(senses,c.senses));
    const normalized = new Set([card.translation_ru.trim().toLowerCase()]);
    const distractors = [];
    for (const c of shuffle(distractorPool)) {
      const key = c.translation_ru.trim().toLowerCase();
      if (!key || normalized.has(key)) continue;
      normalized.add(key);
      distractors.push(c.translation_ru);
      if (distractors.length === 3) break;
    }
    const options = shuffle([card.translation_ru, ...distractors]);

    return {
      card_id: card.id,
      language: card.language,
      term: card.term,
      theme: card.theme,
      options,
      correct_answer: card.translation_ru
    };
  }).filter(q => q.options.length >= 2);
}

// Reverse questions must accept all dictionary-equivalent meanings, not
// make the learner guess which card owns the Russian gloss.
function buildTypingQuestions(cards, direction) {
  if (direction === 'ru_to_lang') {
    const dictionary = db.prepare('SELECT id, language, term, translation_ru FROM cards').all();
    return buildReverseQuestions(cards,dictionary);
  }
  return cards.map((card) => ({
    card_id: card.id,
    language: card.language,
    term: card.term,
    transcription: card.transcription,
    theme: card.theme,
    expected_answer: card.translation_ru,
    prompt_language: card.language
  }));
}

// "Собери предложение": only cards with a real example sentence; backlog
// cards are included only if includeBacklog is set, and (unless
// includeMastered) mastered ("уже знаю") cards are excluded by default,
// see cardsRouter POST /:id/master.
function selectSentenceCards({ theme, language, count, includeMastered, includeBacklog }) {
  const { clause, params } = buildFilterClause(theme, language);
  return db
    .prepare(
      `SELECT c.* FROM cards c
       WHERE ${poolClause(includeMastered, includeBacklog)} AND c.example_sentence IS NOT NULL
         AND instr(trim(c.example_sentence), ' ') > 0 ${clause}
       ORDER BY RANDOM() LIMIT ?`
    )
    .all(...params, count);
}

function buildSentenceQuestions(cards) {
  return cards.map((card) => {
    // Splitting on whitespace keeps punctuation glued to its word
    // (e.g. "Bread," "wait!") instead of turning it into a separate tile.
    const words = card.example_sentence.trim().split(/\s+/);
    const tokens = words.map((text, position) => ({ id: position, text }));

    return {
      card_id: card.id,
      language: card.language,
      theme: card.theme,
      term: card.term,
      translation_ru: card.translation_ru,
      sentence: card.example_sentence,
      word_count: tokens.length,
      words: shuffle(tokens)
    };
  });
}

function buildMatchingRounds(cards) {
  const chunks=[];
  for (const card of cards) {
    const senses=russianSenseKeys(card.translation_ru);
    const chunk=chunks.find(group=>group.length<6 && !group.some(other=>
      other.translation_ru.trim().toLowerCase()===card.translation_ru.trim().toLowerCase() ||
      overlaps(senses,russianSenseKeys(other.translation_ru))));
    if(chunk) chunk.push(card); else chunks.push([card]);
  }
  return chunks.filter(chunk=>chunk.length>=2).map(chunk=>chunk.map(card=>({
    card_id:card.id,term:card.term,translation_ru:card.translation_ru
  })));
}

quizRouter.get('/', (req, res) => {
  const { type = 'choice', theme, language } = req.query;
  const count = Math.min(Math.max(parseInt(req.query.count, 10) || 10, 1), 50);
  const includeMastered = req.query.includeMastered === 'true' || req.query.includeMastered === '1';
  const includeBacklog = req.query.includeBacklog === 'true' || req.query.includeBacklog === '1';
  const direction = req.query.direction === 'ru_to_lang' ? 'ru_to_lang' : 'lang_to_ru';

  if (!VALID_TYPES.has(type)) {
    return res.status(400).json({ error: `type must be one of: ${[...VALID_TYPES].join(', ')}` });
  }

  if (req.query.flow === 'true') {
    if (!['en','kz'].includes(language) || !['choice','typing','sentence','listening'].includes(type)) {
      return res.status(400).json({error:'Invalid guided exercise type or language'});
    }
    const cards = selectFlowCards({type, language, count: Math.min(count,5),
      focusIds: parseIds(req.query.focusIds, 20), excludeIds: parseIds(req.query.excludeIds)});
    const questions = type === 'sentence' ? buildSentenceQuestions(cards)
      : type === 'typing' ? buildTypingQuestions(cards, 'ru_to_lang')
      : buildChoiceQuestions(cards, type === 'choice');
    return res.json({type, questions});
  }

  if (type === 'sentence') {
    const sentenceCards = selectSentenceCards({ theme, language, count, includeMastered, includeBacklog });
    return res.json({ type, questions: buildSentenceQuestions(sentenceCards) });
  }

  const cards = selectQuizCards({ theme, language, count, includeMastered, includeBacklog });

  if (cards.length === 0) {
    return res.json({ type, questions: [] });
  }

  if (type === 'choice' || type === 'listening') {
    // Listening reuses the exact same question shape as choice (term +
    // translation options) -- the only difference is client-side: the
    // term is spoken via TTS instead of shown as text until answered.
    return res.json({ type, questions: buildChoiceQuestions(cards, type === 'choice') });
  }
  if (type === 'typing') {
    return res.json({ type, questions: buildTypingQuestions(cards, direction) });
  }
  return res.json({ type, rounds: buildMatchingRounds(cards) });
});
