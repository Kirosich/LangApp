const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
    term TEXT NOT NULL,
    translation_ru TEXT NOT NULL,
    transcription TEXT,
    theme TEXT NOT NULL,
    example_sentence TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS progress (
    card_id INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
    easiness_factor REAL NOT NULL DEFAULT 2.5,
    interval_days REAL NOT NULL DEFAULT 0,
    repetitions INTEGER NOT NULL DEFAULT 0,
    due_date TEXT NOT NULL DEFAULT (date('now')),
    last_reviewed TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching')),
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    ended_at TEXT,
    cards_reviewed INTEGER NOT NULL DEFAULT 0
  )`,
  // (A `DROP TABLE IF EXISTS review_log` used to sit here, left over from
  // removing a pre-FSRS table of the same name. Since every entry in this
  // list runs on every boot, it silently wiped the FSRS review history
  // (CREATE below) on each restart/deploy -- removed 2026-10-04.)
  `CREATE TABLE IF NOT EXISTS theory_courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS theory_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES theory_courses(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'done')),
    planned_minutes INTEGER,
    logged_minutes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS theory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    block_id INTEGER NOT NULL REFERENCES theory_blocks(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    label TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_progress_due_date ON progress(due_date)`,
  `CREATE INDEX IF NOT EXISTS idx_cards_theme ON cards(theme)`,
  `CREATE INDEX IF NOT EXISTS idx_cards_language ON cards(language)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at)`,
  `CREATE INDEX IF NOT EXISTS idx_theory_blocks_course ON theory_blocks(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_theory_items_block ON theory_items(block_id)`,
  `CREATE TABLE IF NOT EXISTS user_stats (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    total_xp INTEGER NOT NULL DEFAULT 0,
    current_level INTEGER NOT NULL DEFAULT 1,
    longest_streak INTEGER NOT NULL DEFAULT 0,
    best_day_cards INTEGER NOT NULL DEFAULT 0,
    best_session_minutes INTEGER NOT NULL DEFAULT 0
  )`,
  `INSERT OR IGNORE INTO user_stats (id) VALUES (1)`,
  `CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    earned_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS xp_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_xp_events_created_at ON xp_events(created_at)`,
  `CREATE TABLE IF NOT EXISTS theory_topics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    level TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS theory_sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL REFERENCES theory_topics(id) ON DELETE CASCADE,
    section_type TEXT NOT NULL CHECK (section_type IN ('explanation', 'example', 'common_mistake', 'exercise_hint')),
    content TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS theory_progress (
    topic_id INTEGER PRIMARY KEY REFERENCES theory_topics(id) ON DELETE CASCADE,
    read_at TEXT,
    read_count INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_theory_topics_language ON theory_topics(language)`,
  `CREATE INDEX IF NOT EXISTS idx_theory_sections_topic ON theory_sections(topic_id)`,
  `CREATE TABLE IF NOT EXISTS daily_intro_log (
    date TEXT NOT NULL,
    language TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (date, language)
  )`,
  // One row per day per language with the "known words" count (and its
  // per-CEFR-level split) as of that day's last read of /api/vocab. Card
  // state only says whether a word is known *now*, not since when -- these
  // snapshots are what week-over-week vocabulary growth is measured
  // against. Only accumulates from 2026-12-09 on; no backfill.
  `CREATE TABLE IF NOT EXISTS vocab_snapshots (
    date TEXT NOT NULL,
    language TEXT NOT NULL,
    known INTEGER NOT NULL,
    by_level_json TEXT NOT NULL,
    PRIMARY KEY (date, language)
  )`,
  // Real-life challenges (server/config/lifeChallenges.js): the content
  // lives in config, only personal state is stored. A challenge can be
  // done more than once -- every completion is its own row with the
  // user's note; started_at marks "в работе" for the dashboard/reminders.
  // Basic-vocabulary placement test (server/routes/placement.js): one row
  // per card asked, so it's never asked twice. Correct -> the card was
  // marked mastered; wrong -> left in the backlog for the normal drip.
  `CREATE TABLE IF NOT EXISTS placement_results (
    card_id INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
    correct INTEGER NOT NULL,
    answer TEXT,
    tested_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS life_challenge_started (
    slug TEXT PRIMARY KEY,
    started_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  // Progress of the separate static learning apps under apps/ (e.g.
  // /guitarism/), one JSON document per app+doc. Personal state, so it
  // lives in each user's own DB like everything else.
  `CREATE TABLE IF NOT EXISTS app_progress (
    app TEXT NOT NULL,
    doc TEXT NOT NULL,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (app, doc)
  )`,
  // Extra usage material for a card (2026-12-17): several original example
  // sentences in different situations, typical collocations and a short
  // note on meaning/confusions, shown on the back of the card in Study.
  // Content, not personal state -- seeded into every DB by term.
  //   examples_json:     [{"ctx": "work|music|stream|life", "en": "...", "ru": "..."}]
  //   collocations_json: ["fairly sure", ...]
  `CREATE TABLE IF NOT EXISTS card_usage (
    card_id INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
    examples_json TEXT NOT NULL,
    collocations_json TEXT,
    note TEXT
  )`,
  // «Письмо дня» (2026-12-18): short texts the user writes in English
  // without a translator. No automatic checking -- the user asks Claude in
  // a coding session, which reads entries without feedback and writes the
  // feedback back (scripts/writing.js), so it shows under the text.
  `CREATE TABLE IF NOT EXISTS writing_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    language TEXT NOT NULL DEFAULT 'en',
    text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    feedback TEXT,
    feedback_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS life_challenge_completions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL,
    completed_at TEXT NOT NULL DEFAULT (datetime('now')),
    note TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS intro_settings (
    language TEXT PRIMARY KEY,
    new_cards_per_day INTEGER NOT NULL DEFAULT 8
  )`,
  `INSERT OR IGNORE INTO intro_settings (language, new_cards_per_day) VALUES ('kz', 8)`,
  `INSERT OR IGNORE INTO intro_settings (language, new_cards_per_day) VALUES ('en', 8)`,
  // Optional link from a card theme to a theory reference topic (e.g.
  // theme "глаголы" -> slug "kz-verb-tenses"). Not every theme has one —
  // seeded separately via seed-theory-links.js, after theory topics exist.
  `CREATE TABLE IF NOT EXISTS theory_theme_links (
    language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
    theme TEXT NOT NULL,
    topic_slug TEXT NOT NULL REFERENCES theory_topics(slug) ON DELETE CASCADE,
    PRIMARY KEY (language, theme)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_theory_theme_links_slug ON theory_theme_links(topic_slug)`,
  // Grammar drills attached to a reference topic (Stage 8, wave 2):
  // multiple-choice questions where the distractors are meant to be
  // realistic mistakes (wrong vowel-harmony/voicing variant of a suffix),
  // not random noise -- content lives in seed-theory-drills.js.
  `CREATE TABLE IF NOT EXISTS theory_drills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id INTEGER NOT NULL REFERENCES theory_topics(id) ON DELETE CASCADE,
    prompt TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    distractors TEXT NOT NULL,
    explanation TEXT,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_theory_drills_topic ON theory_drills(topic_id)`,
  // Scenario dialogues (Stage 10, wave 2): reference content, read like a
  // theory topic (not a quiz -- no session_type needed). Content is
  // built predominantly from vocabulary already present in `cards`;
  // dialogue_new_words tracks the handful of words per dialogue that
  // aren't in the deck yet, shown transparently in the UI rather than
  // silently dumped into the dialogue.
  `CREATE TABLE IF NOT EXISTS dialogues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    scenario TEXT NOT NULL,
    level TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS dialogue_lines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dialogue_id INTEGER NOT NULL REFERENCES dialogues(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    speaker TEXT NOT NULL,
    text TEXT NOT NULL,
    translation_ru TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS dialogue_new_words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dialogue_id INTEGER NOT NULL REFERENCES dialogues(id) ON DELETE CASCADE,
    term TEXT NOT NULL,
    translation_ru TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS dialogue_progress (
    dialogue_id INTEGER PRIMARY KEY REFERENCES dialogues(id) ON DELETE CASCADE,
    read_at TEXT,
    read_count INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_dialogues_language ON dialogues(language)`,
  `CREATE INDEX IF NOT EXISTS idx_dialogue_lines_dialogue ON dialogue_lines(dialogue_id)`,
  `CREATE INDEX IF NOT EXISTS idx_dialogue_new_words_dialogue ON dialogue_new_words(dialogue_id)`,

  // --- FSRS migration, Stage A -------------------------------------
  // Raw review history -- doesn't exist yet (the old review_log table
  // was dropped years ago and never replaced). Needed both to build
  // each review's elapsed_days/scheduled_days and, later, to
  // personalize FSRS's weights once there's 1000+ reviews logged.
  `CREATE TABLE IF NOT EXISTS review_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating IN (1, 2, 3, 4)),
    reviewed_at TEXT NOT NULL DEFAULT (datetime('now')),
    elapsed_days REAL,
    scheduled_days REAL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_review_log_card ON review_log(card_id)`,
  `CREATE INDEX IF NOT EXISTS idx_review_log_reviewed_at ON review_log(reviewed_at)`,

  // Single-row settings table (same pattern as user_stats id=1) for the
  // one FSRS knob worth exposing: target retention. Not surfaced as a
  // required UI control -- deliberately DB-only for now, per the plan.
  `CREATE TABLE IF NOT EXISTS fsrs_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    request_retention REAL NOT NULL DEFAULT 0.9
  )`,
  `INSERT OR IGNORE INTO fsrs_settings (id) VALUES (1)`,

  // Vocabulary goal (2026-12-29): «знать N слов к дате», one per language.
  // quota/quota_date cache the day's new-cards quota the goal sets, so it
  // stays the same through the day (server/goals/compute.js).
  `CREATE TABLE IF NOT EXISTS vocab_goals (
    language TEXT PRIMARY KEY,
    target INTEGER NOT NULL,
    deadline TEXT NOT NULL,
    start_known INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    quota INTEGER,
    quota_date TEXT
  )`,

  // Exams (2026-12-29, after an outside review): every question set the
  // server hands out is remembered here, and an answer sheet is graded only
  // against exactly that set, once (server/exams/issues.js). Before, any
  // list of drill ids -- from another language or level, or a single
  // question -- could be submitted as a passed exam.
  `CREATE TABLE IF NOT EXISTS question_issues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    ref TEXT NOT NULL,
    keys_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    used_at TEXT
  )`,

  // One row per Study rating press (2026-12-29): the client sends a fresh
  // request_id with every press and the same one when a request is retried
  // (502/503 during a deploy), so a retry replays the stored response
  // instead of logging the review, moving FSRS and crediting XP again.
  `CREATE TABLE IF NOT EXISTS review_requests (
    request_id TEXT PRIMARY KEY,
    card_id INTEGER NOT NULL,
    response_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  // One original context per learner and sense; isolated from FSRS and XP.
  `CREATE TABLE IF NOT EXISTS context_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    review_id INTEGER NOT NULL REFERENCES review_log(id) ON DELETE CASCADE,
    context_key TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    answer TEXT,
    outcome TEXT CHECK (outcome IN ('target','alternate','other','skipped')),
    answered_at TEXT
  )`,
  // First-party, optional analytics. Per-user DB, never cloned as shared content.
  `CREATE TABLE IF NOT EXISTS product_analytics_settings (
    id INTEGER PRIMARY KEY CHECK(id=1),
    enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
    consent_at TEXT,
    last_prune TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS product_events (
    event_id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    language TEXT NOT NULL,
    surface TEXT,
    flow_id TEXT,
    step_index INTEGER,
    step TEXT,
    outcome TEXT,
    answered INTEGER,
    correct INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_product_events_at ON product_events(created_at)`,
  // A structured, private link from a reviewed text to two independent drill sets.
  `CREATE TABLE IF NOT EXISTS writing_focus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_type TEXT NOT NULL CHECK(source_type IN ('writing','phrase')),
    source_id INTEGER NOT NULL,
    language TEXT NOT NULL CHECK(language IN ('en','kz')),
    topic_slug TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    first_questions TEXT NOT NULL,
    recheck_questions TEXT NOT NULL,
    first_result TEXT,
    first_at TEXT,
    recheck_result TEXT,
    recheck_at TEXT,
    UNIQUE(source_type, source_id, topic_slug)
  )`,
  // Short private production attempts; never shared or counted as a full letter.
  `CREATE TABLE IF NOT EXISTS practice_phrases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    language TEXT NOT NULL CHECK(language IN ('en','kz')),
    request_id TEXT NOT NULL UNIQUE,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    feedback TEXT,
    feedback_at TEXT
  )`
];

function addColumnIfMissing(db, table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

// SQLite can't ALTER a CHECK constraint in place, so widening the allowed
// session_type set means recreating the table. Guarded by inspecting the
// stored schema text so this only runs once, ever.
function ensureSessionTypeAllowsSentence(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes('quiz_sentence')) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

function ensureSessionTypeAllowsTheoryDrill(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes('theory_drill')) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

function ensureSessionTypeAllowsListening(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes('quiz_listening')) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

// Same recreate-table dance, widening the CHECK once more for the level
// exam feature. Has to carry the `language` column through too (added
// later via addColumnIfMissing), since a table recreate loses any column
// not explicitly listed.
function ensureSessionTypeAllowsLevelExam(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes('level_exam')) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

function ensureSessionTypeAllowsReading(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'reading'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

function ensureSessionTypeAllowsMediaExam(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'media_exam'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

function ensureSessionTypeAllowsProficiencyTest(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'proficiency_test'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

// Reading a reference-topic page and going through a dialogue previously
// tracked no time at all (no session_type covered either). Added
// together since both are "just open the screen and read/listen"
// activities with no natural start/end signal besides page mount/unmount.
function ensureSessionTypeAllowsTheoryReadAndDialogue(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'theory_read'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test', 'theory_read', 'dialogue')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

// ru->lang typing (production direction: shown Russian, type the
// target-language word) tracked as its own session_type so accuracy
// there doesn't blend with the existing lang->ru direction -- they test
// different skills (recall vs. production).
function ensureSessionTypeAllowsTypingReverse(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'quiz_typing_reverse'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test', 'theory_read', 'dialogue', 'quiz_typing_reverse')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

// Widens badges from UNIQUE(code) to UNIQUE(code, language) -- most
// badges (streak_7, streak_30, words_100, words_250, perfect_quiz) can
// now be earned once per language; a few (night_owl, marathon_30min --
// about *when*/*how long* a session was, not its content) stay
// language-independent, stored with language = NULL. Existing badge
// rows keep language = NULL (legacy/unattributed), same reasoning as
// user_stats_by_language above -- there's no reliable way to say
// in hindsight which language a past streak_7 belonged to.
function ensureBadgesAllowPerLanguage(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'badges'`).get();
  if (!row || row.sql.includes('language')) return;

  db.exec(`
    ALTER TABLE badges RENAME TO badges_old;
    CREATE TABLE badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      language TEXT,
      earned_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO badges (id, code, earned_at) SELECT id, code, earned_at FROM badges_old;
    DROP TABLE badges_old;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_badges_code_language ON badges(code, language);
  `);
}

// Full-text Russian translations for reading texts, revealed behind a
// "Показать перевод" button (matching the dialogue-line pattern) instead
// of always shown -- keeps the initial read an actual comprehension check.
// Keyed by slug and only backfilled where still NULL, so a translation
// tweaked by hand later doesn't get silently overwritten on next boot.
// New reading texts should get their translation_ru at insert time instead
// of relying on this backfill.
const READING_TRANSLATIONS_RU = {
  'kz-family-trip': `Летом наша семья отправилась в путешествие. Мы на самолёте прилетели в Алматы. В аэропорту было много людей. Мой папа и мама были рады.

В Алматы мы остановились в гостинице. Гостиница была большая и чистая. Утром мы завтракали: хлеб, сыр, чай и кофе.

Днём мы поехали в горы. Гора была очень высокой и красивой. Погода была тёплой, светило солнце. Мы гуляли в парке и фотографировались.

Вечером мы пошли на базар. На базаре продают фрукты, овощи и сувениры. Я купил маме цветы, она очень обрадовалась.

Через пять дней мы вернулись домой. Путешествие было замечательным! Мы увидели много нового и узнали новые места.`,
  'kz-fox-and-hare': `Давным-давно в одном лесу жили лиса и заяц. Лиса была известна своей хитростью, а заяц — быстрым бегом.

Однажды заяц ел травку в поле. Вдруг он увидел лису. Лиса подошла к нему ближе.

— Привет, заяц! — сказала лиса. — Почему ты один?

Заяц испугался, но ответил:

— Я ищу еду. В лесу осталось мало ягод.

Лиса подумала: «Обману его и сделаю своим обедом». Но заяц был не глуп. Он заметил хитрость в глазах лисы.

— Мне нужна твоя помощь, — сказал заяц. — На горе растёт большая яблоня. Пойдём вместе?

Лиса согласилась. Но по дороге к горе заяц быстро убежал. Лиса не смогла его догнать — заяц был быстрее.

Так заяц спас себя хитростью. Он благополучно добрался домой.`,
  'en-marketing-agency-day': `Сара работает в маркетинговом агентстве в центре города. Каждое утро она проверяет почту и готовится к ежедневной встрече со своей командой.

Сегодня стартовая встреча по новому проекту. Её руководитель хочет распределить несколько задач между разными членами команды. Сара отвечает за стратегию клиента в соцсетях, поэтому ей нужно согласовать сроки с креативным отделом.

Во время встречи коллега поднимает вопрос о дедлайне. Он кажется слишком сжатым, учитывая объём работы. Команда решает взвесить все плюсы и минусы, прежде чем принять окончательное решение. В итоге они договариваются обсудить с клиентом немного более долгий срок.

После встречи у Сары личная беседа с руководителем. Они обсуждают её недавнюю оценку эффективности. Руководитель говорит, что она сильно продвинулась в этом квартале, и упоминает о возможном повышении в ближайшее время.

К концу дня Сара чувствует ответственность за свою часть проекта, но и радостное предвкушение того, что впереди.`,
  'en-brand-digital-detox': `Рано или поздно любая маркетинговая команда упирается в стену: вовлечённость падает, алгоритм меняется за одну ночь, а вчерашний виральный пост уже кажется древней историей. Так и тянет гнаться за каждым трендом и вскакивать в уходящий поезд того, что в моде на этой неделе. Но вот неприятная правда: постоянная реакция на происходящее — это скользкий путь к выгоранию, причём и для команды, и для идентичности бренда.

Подумайте об этом так. Бренд, который никогда не останавливается, чтобы отрефлексировать, похож на человека, листающего тревожные новости в два часа ночи — технически активен, но по факту никуда не движется. Самые устойчивые бренды — не самые громкие, а те, что искренне осознают, за что они стоят.

Так как же выглядит «цифровой детокс» для бренда? Это значит отступить от шума, считывать настроение аудитории, а не просто постить в пустоту, и быть честным с собой насчёт того, что реально работает, а что лишь создаёт ощущение продуктивности.

В конце концов, аудитория способна отличить бренд, который присутствует искренне, от того, что просто изображает активность. Можно сказать, что эта искренность — единственное, что алгоритм не способен подделать.`,
  'kz-shettegi-kezdesu': `Айгерим учится в Стамбуле. Она приехала сюда год назад. Сначала было трудно: язык чужой, люди незнакомые, каждый день накатывала тоска по дому.

Однажды в библиотеке она услышала знакомый голос — кто-то говорил по-казахски. Айгерим резко обернулась.

— Извините, вы тоже казашка? — спросила она радостно.

— Да! — засмеялась девушка. — Меня зовут Дана. Здесь казахов очень мало, поэтому, услышав знакомый голос, я обрадовалась.

Они сблизились и стали подругами. Дана рассказала, что каждый день читает книги на казахском, чтобы не забыть родной язык. Айгерим тоже пообещала себе делать так же.

— А ты почему приехала именно сюда? — спросила Дана.

— Моя бабушка была поэтессой, — сказала Айгерим. — Она заставляла меня учить казахские стихи наизусть. Я росла, видя, как она чтит родной язык, поэтому и я стараюсь не забывать свой.

Теперь они встречаются каждую неделю: говорят по-казахски, поют песни, делятся новостями с родины. Даже находясь далеко, они не дают своему родному языку и своей культуре раствориться.`,
  'kz-a1-menin-otbasym': 'Меня зовут Айгуль. Моя семья небольшая. Мой папа — врач, а мама — учительница. У меня есть старший брат, его зовут Ерлан. Мы живём вместе. Я люблю свою семью.',
  'kz-a1-menin-uyim': 'Мой дом небольшой, но тёплый. В доме три комнаты: кухня, спальня и гостиная. На кухне стоят стол и стулья. В спальне есть диван. Из окна видна улица.',
  'kz-a1-tangy-as': 'Я встаю в семь часов. Утром я ем хлеб, сыр и пью чай. Иногда я ем банан. Моя мама пьёт кофе, а папа пьёт чай. Завтрак очень вкусный.',
  'kz-a1-dukende': 'Сегодня я ходил в магазин. Я купил хлеб, молоко и яблоки. В магазине было много людей. Кассир был добрым. Я заплатил и вернулся домой.',
  'kz-a1-ava-rayy': 'Сегодня холодная погода. На небе много облаков, дует ветер. Вчера шёл дождь, а сегодня идёт снег. Я надел тёплую одежду. Думаю, завтра погода будет тёплой.',
  'kz-a1-menin-dosym': 'Моего друга зовут Нурлан. Он среднего роста, у него чёрные глаза. Нурлан — мой соседь. Мы встречаемся каждый день. Он весёлый и добрый. Я люблю с ним разговаривать.',
  'kz-a1-mektepte': 'Моя младшая сестра — школьница. Она идёт в школу в восемь часов. Её учитель — очень хороший человек. Уроки заканчиваются в шесть. Вечером она делает домашнее задание.',
  'kz-a1-darigerde': 'Вчера у меня болела голова. Я пошёл к врачу. Врач дал мне лекарство. Сегодня я чувствую себя хорошо. Когда болеешь, нужно отдыхать.',
  'kz-a1-demalys-kuni': 'Суббота — выходной день. Я долго спал, потом пошёл в парк. Светило солнце, погода была тёплой. Я был счастлив. Вечером я встретился с друзьями.',
  'kz-a1-sayahat': 'Завтра я отправляюсь в путешествие. Я положил в сумку одежду, паспорт и билет. Самолёт летит в девять часов. В аэропорт нужно приехать заранее. Я с нетерпением жду это путешествие.',
  'kz-a1-uy-zhanuary': 'У меня дома есть кот. Его зовут Мурзик. Он белого цвета. Мурзик каждый день пьёт молоко. Вечером он спит на диване. Я его люблю.',
  'kz-a1-kiim-dukeninde': 'Мне понадобилась новая куртка. Я пошёл в магазин одежды. Там было много платьев, брюк и обуви. Я выбрал куртку чёрного цвета. Она мне подошла.',
  'kz-a1-apta-kunderi': 'С понедельника по пятницу я работаю. Субботa и воскресенье — выходные дни. По средам я занимаюсь спортом. В пятницу я встречаюсь с друзьями. Неделя проходит быстро.',
  'kz-a1-auyrdym': 'Вчера вечером у меня поднялась температура. Ночью я плохо спал. Утром я сказал маме, и она отвела меня к врачу. Врач осмотрел меня и выписал лекарство. Через три дня я выздоровел.',
  'kz-a1-konakka-keldi': 'Сегодня вечером к нам домой пришли гости — наши друзья. Мама приготовила вкусную еду: мясо, хлеб и чай. Мы сидели вместе и много разговаривали. Дети играли, взрослые беседовали. Вечер прошёл очень интересно.',
  'kz-a1-zhaz-demalysy': 'Летом погода бывает жаркой. Я люблю ездить на море. В этом году мы с семьёй поехали на море. Гремел гром, иногда шёл дождь, но в основном погода была тёплой. Это был замечательный отдых.',
  'kz-a1-menin-zhumysym': 'Я работаю инженером. Моя работа интересная, но иногда сложная. Каждый день я иду на работу в девять часов. Мои коллеги добрые. Вечером я возвращаюсь домой и провожу время с семьёй.',
  'kz-a1-telefon-internet': 'У меня новый телефон. На нём интернет работает быстро. Каждый день я разговариваю с друзьями по телефону. Иногда я читаю интересные статьи на сайтах. Жить без телефона стало трудно.',
  'kz-a1-tangertengi-zhattygu': 'Я каждое утро делаю зарядку. Сначала бегаю, потом прыгаю. Это очень полезно для здоровья. После зарядки я чувствую себя бодрым. Физкультура поднимает мне настроение.',
  'kz-a1-bazarda-satyp-alu': 'Каждую неделю я хожу на базар. Там фрукты и овощи дешёвые. Я купил яблоки, бананы и рыбу. Мне нравится разговаривать с продавцами. С базара я принёс домой много вещей.'
};

function backfillReadingTranslations(db) {
  addColumnIfMissing(db, 'reading_texts', 'translation_ru', 'TEXT');
  const update = db.prepare('UPDATE reading_texts SET translation_ru = ? WHERE slug = ? AND translation_ru IS NULL');
  for (const [slug, translation] of Object.entries(READING_TRANSLATIONS_RU)) {
    update.run(translation, slug);
  }
}

export function runMigrations(db) {
  db.pragma('foreign_keys = ON');
  const migrate = db.transaction(() => {
    for (const sql of MIGRATIONS) {
      db.exec(sql);
    }
    addColumnIfMissing(db, 'study_sessions', 'correct_count', 'INTEGER');
    // Methodology (2026-12-29): which way round the card was asked and
    // whether the hint was opened -- "recalled on my own" vs "with a hint"
    // is the signal the vocabulary count alone can't give. Older rows: NULL.
    addColumnIfMissing(db, 'review_log', 'direction', 'TEXT');
    addColumnIfMissing(db, 'review_log', 'hint_used', 'INTEGER');
    // 1 means the actual displayed prompt and explicit hint choice arrived.
    // Older rows remain NULL and are excluded from delayed-recall eligibility.
    addColumnIfMissing(db, 'review_log', 'prompt_version', 'INTEGER');
    // Per-language on/off switch (2026-12-07): a disabled language is hidden
    // from the language selector and gets no new backlog cards or Telegram
    // counts, but none of its cards/progress are touched -- re-enabling it
    // brings everything back as it was.
    addColumnIfMissing(db, 'intro_settings', 'enabled', 'INTEGER NOT NULL DEFAULT 1');
    // Cards meant to be checked by the placement test first (2026-12-09,
    // seed-vocab-en-a1-core.js): the backlog drip skips them until they
    // have a placement_results row.
    addColumnIfMissing(db, 'cards', 'placement', 'INTEGER NOT NULL DEFAULT 0');
    ensureSessionTypeAllowsSentence(db);
    ensureSessionTypeAllowsTheoryDrill(db);
    ensureSessionTypeAllowsListening(db);
    addColumnIfMissing(db, 'cards', 'status', "TEXT NOT NULL DEFAULT 'active'");
    addColumnIfMissing(db, 'cards', 'activated_at', 'TEXT');
    addColumnIfMissing(db, 'cards', 'mastered_at', 'TEXT');
    // Backfill: cards that predate this column are already active, so treat
    // their creation as their activation moment.
    db.exec(`UPDATE cards SET activated_at = created_at WHERE status = 'active' AND activated_at IS NULL`);

    // FSRS fields on progress (Stage A). Old SM-2 columns (easiness_factor,
    // interval_days, repetitions, due_date, last_reviewed) are untouched
    // and keep being the live source of truth until Stage D switches
    // reads over to fsrs_due. All nullable: backlog/mastered cards never
    // get these populated (see Stage C), so a plain NULL check is how
    // "has this card been migrated to FSRS yet" gets answered later.
    addColumnIfMissing(db, 'progress', 'fsrs_stability', 'REAL');
    addColumnIfMissing(db, 'progress', 'fsrs_difficulty', 'REAL');
    addColumnIfMissing(db, 'progress', 'fsrs_state', 'TEXT');
    addColumnIfMissing(db, 'progress', 'fsrs_due', 'TEXT');
    // Round out ts-fsrs's Card shape so it can be reconstructed exactly
    // between reviews instead of being approximated each time.
    addColumnIfMissing(db, 'progress', 'fsrs_reps', 'INTEGER');
    addColumnIfMissing(db, 'progress', 'fsrs_lapses', 'INTEGER');
    addColumnIfMissing(db, 'progress', 'fsrs_learning_steps', 'INTEGER');
    addColumnIfMissing(db, 'progress', 'fsrs_elapsed_days', 'REAL');
    addColumnIfMissing(db, 'progress', 'fsrs_scheduled_days', 'REAL');
    addColumnIfMissing(db, 'progress', 'fsrs_last_review', 'TEXT');

    // CEFR level (A1/A2/B1/B2/C1) per card, nullable -- lets vocabulary
    // growth be scoped by difficulty instead of just theme. Backfilled for
    // existing cards by a one-off script, not here.
    addColumnIfMissing(db, 'cards', 'level', 'TEXT');

    // Which language a session was scoped to, nullable -- lets time-spent
    // stats be split per language. NULL for sessions started without a
    // language filter (the "Все" tab can mix kz+en cards in one session,
    // so there's no single language to attribute it to) and for anything
    // recorded before this column existed.
    addColumnIfMissing(db, 'study_sessions', 'language', 'TEXT');

    // Groups theory_topics into named categories (падежи, tenses, etc.) --
    // topics within a category can span multiple CEFR levels; the
    // category's own level range is computed from its topics rather than
    // stored, so it can't drift out of sync.
    addColumnIfMissing(db, 'theory_topics', 'category', 'TEXT');

    // Image slots for the grammar reference ("Карта освоения"): one per
    // topic, one per category. Both nullable -- the UI renders a
    // gradient placeholder until a real picture is dropped into
    // client/public/theory/ and its path written here.
    addColumnIfMissing(db, 'theory_topics', 'image_url', 'TEXT');

    // Revision counter for app_progress (2026-12-17): a PUT carries the
    // revision the page last saw and is refused with 409 if another device
    // wrote in between, so a stale open tab can't overwrite newer progress.
    addColumnIfMissing(db, 'app_progress', 'rev', 'INTEGER NOT NULL DEFAULT 0');

    // Study direction per card (2026-12-17): 'recognize' shows the English
    // word (EN -> RU, passive), 'recall' shows the Russian with the word's
    // shape and asks for the English (RU -> EN, active). Personal state like
    // status. When the column is first added, words the user couldn't
    // recall in the placement test start as 'recall' -- that test asks
    // RU -> EN, and the user sends such words to Study precisely to make
    // them active. Only on that first run, so a later manual switch sticks.
    const hadDirection = db.prepare('PRAGMA table_info(cards)').all().some((c) => c.name === 'direction');
    addColumnIfMissing(db, 'cards', 'direction', "TEXT NOT NULL DEFAULT 'recognize'");
    if (!hadDirection) {
      db.exec(`UPDATE cards SET direction = 'recall' WHERE id IN (SELECT card_id FROM placement_results WHERE correct = 0)`);
    }

    // Structured "laws" for a reference topic («Законы и формы» on the
    // topic page): a short rule, an optional table of forms, examples and
    // a comparison with Russian. Separate table rather than another
    // theory_sections.section_type, since it carries structured JSON and
    // section_type has a CHECK constraint that would need a recreate.
    //   table_json:    {"headers": [...], "rows": [[...], ...]}
    //   examples_json: [{"text": "балам", "translation": "мой ребёнок"}, ...]
    db.exec(`
      CREATE TABLE IF NOT EXISTS theory_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        topic_id INTEGER NOT NULL REFERENCES theory_topics(id) ON DELETE CASCADE,
        order_index INTEGER NOT NULL DEFAULT 0,
        title TEXT NOT NULL,
        body TEXT,
        table_json TEXT,
        examples_json TEXT,
        compare_note TEXT
      )
    `);
    db.exec('CREATE INDEX IF NOT EXISTS idx_theory_rules_topic ON theory_rules(topic_id)');
    db.exec(`
      CREATE TABLE IF NOT EXISTS theory_category_meta (
        language TEXT NOT NULL,
        category TEXT NOT NULL,
        image_url TEXT,
        description TEXT,
        PRIMARY KEY (language, category)
      )
    `);

    // Must run after the `language` column above -- it needs to carry that
    // column through the table recreate.
    ensureSessionTypeAllowsLevelExam(db);

    // One row per exam attempt (not just the best/latest) -- keeps a
    // full history, and "passed" is derived (score === total) rather than
    // trusted from the client, matching how every other score in this app
    // is server-computed.
    db.exec(`
      CREATE TABLE IF NOT EXISTS level_exam_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
        level TEXT NOT NULL,
        score INTEGER NOT NULL,
        total INTEGER NOT NULL,
        passed INTEGER NOT NULL,
        taken_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_level_exam_attempts_lang_level ON level_exam_attempts(language, level);
    `);

    // Reading section -- structurally a close copy of dialogues (text +
    // new-words callout + progress), plus per-text comprehension
    // exercises. `style` distinguishes texts built tightly around deck
    // vocabulary ('textbook') from ones written in an authentic genre
    // register with more natural (less constrained) language ('genre') --
    // both are original writing, never copied from external sources.
    db.exec(`
      CREATE TABLE IF NOT EXISTS reading_texts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        theme TEXT NOT NULL,
        level TEXT NOT NULL,
        style TEXT NOT NULL CHECK (style IN ('textbook', 'genre')),
        body TEXT NOT NULL,
        order_index INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS reading_new_words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text_id INTEGER NOT NULL REFERENCES reading_texts(id) ON DELETE CASCADE,
        term TEXT NOT NULL,
        translation_ru TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS reading_exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text_id INTEGER NOT NULL REFERENCES reading_texts(id) ON DELETE CASCADE,
        prompt TEXT NOT NULL,
        correct_answer TEXT NOT NULL,
        distractors TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS reading_progress (
        text_id INTEGER PRIMARY KEY REFERENCES reading_texts(id) ON DELETE CASCADE,
        read_at TEXT,
        read_count INTEGER NOT NULL DEFAULT 0,
        best_score INTEGER,
        best_score_total INTEGER
      );
      CREATE INDEX IF NOT EXISTS idx_reading_texts_language ON reading_texts(language);
      CREATE INDEX IF NOT EXISTS idx_reading_new_words_text ON reading_new_words(text_id);
      CREATE INDEX IF NOT EXISTS idx_reading_exercises_text ON reading_exercises(text_id);
    `);

    // Must run after study_sessions' `language` column exists (recreate
    // carries it through), same as ensureSessionTypeAllowsLevelExam.
    ensureSessionTypeAllowsReading(db);

    // Movies/series section: a media entry is a thematic anchor, not a
    // content source (see CLAUDE.md's copyright constraint) -- everything
    // written about it (media_texts.body, comprehension_questions) is
    // original writing "in the spirit of" the genre/setting, never a
    // retelling. media_vocab_links is a plain many-to-many join onto the
    // existing `cards` table -- vocab tied to a title still goes through
    // the normal backlog/theme mechanism, this table just remembers which
    // cards were picked for which title. comprehension_questions is a
    // JSON array (not a separate table like reading_exercises) since each
    // text only needs a handful and the exam pool reads the same JSON
    // across all of an entry's texts -- one fewer table for a small
    // amount of data per row.
    db.exec(`
      CREATE TABLE IF NOT EXISTS media_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('movie', 'series')),
        year INTEGER,
        genre TEXT,
        language_focus TEXT NOT NULL CHECK (language_focus IN ('kz', 'en')),
        one_line_theme TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS media_vocab_links (
        media_entry_id INTEGER NOT NULL REFERENCES media_entries(id) ON DELETE CASCADE,
        card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
        PRIMARY KEY (media_entry_id, card_id)
      );
      CREATE TABLE IF NOT EXISTS media_texts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        media_entry_id INTEGER NOT NULL REFERENCES media_entries(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        level TEXT NOT NULL,
        body TEXT NOT NULL,
        comprehension_questions TEXT NOT NULL,
        order_index INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS media_exam_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        media_entry_id INTEGER NOT NULL REFERENCES media_entries(id) ON DELETE CASCADE,
        score INTEGER NOT NULL,
        total INTEGER NOT NULL,
        passed INTEGER NOT NULL,
        taken_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_media_vocab_links_entry ON media_vocab_links(media_entry_id);
      CREATE INDEX IF NOT EXISTS idx_media_texts_entry ON media_texts(media_entry_id);
      CREATE INDEX IF NOT EXISTS idx_media_exam_results_entry ON media_exam_results(media_entry_id);
    `);

    // Must run after study_sessions' `language` column exists (same reason
    // as the two calls above).
    ensureSessionTypeAllowsMediaExam(db);

    // Proficiency test ("Тест на уровень"): a broader diagnostic than the
    // grammar-only level exam -- vocabulary + grammar now (Этап A),
    // listening and writing sections land in later stages. Only 4 fixed
    // test definitions exist (kz-A1, kz-A2, en-B1, en-B2), enforced at
    // the route layer, not by a CHECK here (keeps the schema from having
    // to change if a 5th test gets added later).
    db.exec(`
      CREATE TABLE IF NOT EXISTS proficiency_tests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
        target_level TEXT NOT NULL,
        started_at TEXT NOT NULL DEFAULT (datetime('now')),
        completed_at TEXT,
        overall_verdict TEXT
      );
      CREATE TABLE IF NOT EXISTS proficiency_test_sections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        test_id INTEGER NOT NULL REFERENCES proficiency_tests(id) ON DELETE CASCADE,
        section_type TEXT NOT NULL CHECK (section_type IN ('vocabulary', 'grammar', 'listening', 'writing')),
        score_percent INTEGER,
        skipped INTEGER NOT NULL DEFAULT 0,
        skip_reason TEXT,
        details TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_proficiency_tests_lang_level ON proficiency_tests(language, target_level);
      CREATE INDEX IF NOT EXISTS idx_proficiency_test_sections_test ON proficiency_test_sections(test_id);
    `);
    ensureSessionTypeAllowsProficiencyTest(db);

    // Listening section (Этап B): short original passages for the
    // "listen to a passage, answer questions" sub-type, and word pairs
    // for the "which did you hear" minimal-pairs sub-type. Both original
    // content, never copied.
    db.exec(`
      CREATE TABLE IF NOT EXISTS proficiency_listening_texts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
        level TEXT NOT NULL,
        body TEXT NOT NULL,
        comprehension_questions TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS proficiency_minimal_pairs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
        word_a TEXT NOT NULL,
        word_b TEXT NOT NULL,
        contrast_label TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_proficiency_listening_texts_lang_level ON proficiency_listening_texts(language, level);
      CREATE INDEX IF NOT EXISTS idx_proficiency_minimal_pairs_language ON proficiency_minimal_pairs(language);
    `);

    // Per-language XP/level/streak tracking, additive alongside the
    // existing app-wide `user_stats` (id=1) -- deliberately NOT backfilled
    // from history. Investigated before writing this: xp_events has no
    // card/session/language link at all (just amount + timestamp), and
    // review_log (which could otherwise map card_id -> language) has 0
    // rows -- it only started logging with the FSRS migration. 47 of the
    // 48 existing study_sessions predate the `language` column entirely.
    // There is no honest way to split the existing 616 XP / streak-2
    // history by language without inventing numbers, so these two rows
    // start at zero and accumulate for real from here on, same as every
    // XP-awarding code path already knows the language of what it's
    // crediting (a card, a reading text, a dialogue, a theory topic).
    db.exec(`
      CREATE TABLE IF NOT EXISTS user_stats_by_language (
        language TEXT PRIMARY KEY CHECK (language IN ('kz', 'en')),
        total_xp INTEGER NOT NULL DEFAULT 0,
        current_level INTEGER NOT NULL DEFAULT 1,
        longest_streak INTEGER NOT NULL DEFAULT 0,
        best_day_cards INTEGER NOT NULL DEFAULT 0,
        best_session_minutes INTEGER NOT NULL DEFAULT 0
      );
      INSERT OR IGNORE INTO user_stats_by_language (language) VALUES ('kz'), ('en');
    `);

    ensureBadgesAllowPerLanguage(db);
    ensureSessionTypeAllowsTheoryReadAndDialogue(db);
    ensureSessionTypeAllowsTypingReverse(db);
    ensureSessionTypeAllowsLeechDrill(db);
    ensureSessionTypeAllowsDailyChallenge(db);
    ensureSessionTypeAllowsPlacement(db);
    ensureSessionTypeAllowsGuidedPractice(db);

    // "Table" exercises (Stage: full declension/conjugation tables) --
    // independent of theory_topics granularity on purpose: a case-table
    // exercise should show all 7 cases at once, not just the one case
    // the current theory_topics row happens to be about. paradigm_type
    // is a free string ('cases', 'personal', 'possessive', 'tenses',
    // 'participles', ...), not a FK, so new types don't need a schema
    // change. cells is a JSON array of {label, answer}.
    db.exec(`
      CREATE TABLE IF NOT EXISTS theory_paradigms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        language TEXT NOT NULL CHECK (language IN ('kz', 'en')),
        paradigm_type TEXT NOT NULL,
        word TEXT NOT NULL,
        gloss TEXT NOT NULL,
        cells TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_theory_paradigms_lookup ON theory_paradigms(language, paradigm_type);
    `);

    // "Добивка слов" (2026-09-28): a sub-SRS reinforcement loop over the
    // leech pool (LEECH_CONDITION_SQL in gamification.js), separate from
    // the real FSRS schedule -- like the existing no-schedule-impact
    // "Тренировка" practice mode, rating a card here never touches
    // progress.fsrs_*/easiness_factor. Its own bar for "this word is
    // done": 5 lifetime Easy ratings *within this mode specifically*,
    // deliberately independent of (and stricter than) the real FSRS
    // difficulty threshold -- once easy_count reaches 5 the card is
    // excluded from future leech-drill sessions regardless of what FSRS
    // itself thinks, per the user's explicit ask for a higher bar here.
    // Not reset on a non-easy rating (see server/routes/cards.js) -- an
    // occasional slip doesn't erase prior progress toward graduating.
    db.exec(`
      CREATE TABLE IF NOT EXISTS leech_drill_state (
        card_id INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
        easy_count INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    backfillReadingTranslations(db);
  });
  migrate();
}

// See ensureSessionTypeAllowsTypingReverse above for the pattern this
// follows -- SQLite CHECK constraints can't be altered in place.
function ensureSessionTypeAllowsLeechDrill(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'leech_drill'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test', 'theory_read', 'dialogue', 'quiz_typing_reverse', 'leech_drill')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

// New "Тренировка дня" (2026-09-28 Stage 2): a single composite session
// spanning 5 different exercise-runner components in sequence (grammar
// drills, vocab choice, vocab typing, sentence-building, matching) --
// tracked as one session_type covering the whole thing, not five.
function ensureSessionTypeAllowsDailyChallenge(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'daily_challenge'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test', 'theory_read', 'dialogue', 'quiz_typing_reverse', 'leech_drill', 'daily_challenge')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}

// Basic-vocabulary placement test (2026-12-11) -- its time counts as study
// time like every other mode.
function ensureSessionTypeAllowsPlacement(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'placement'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test', 'theory_read', 'dialogue', 'quiz_typing_reverse', 'leech_drill', 'daily_challenge', 'placement')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}


// Preserve every existing session row while extending the allowed practice types.
function ensureSessionTypeAllowsGuidedPractice(db) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'study_sessions'`).get();
  if (!row || row.sql.includes("'context_check'") && row.sql.includes("'practice_phrase'")) return;

  db.exec(`
    ALTER TABLE study_sessions RENAME TO study_sessions_old;
    CREATE TABLE study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_type TEXT NOT NULL CHECK (session_type IN ('study', 'quiz_choice', 'quiz_typing', 'quiz_matching', 'quiz_sentence', 'theory_drill', 'quiz_listening', 'level_exam', 'reading', 'media_exam', 'proficiency_test', 'theory_read', 'dialogue', 'quiz_typing_reverse', 'leech_drill', 'daily_challenge', 'placement', 'context_check', 'practice_phrase')),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER,
      language TEXT
    );
    INSERT INTO study_sessions (id, session_type, started_at, ended_at, cards_reviewed, correct_count, language)
      SELECT id, session_type, started_at, ended_at, cards_reviewed, correct_count, language FROM study_sessions_old;
    DROP TABLE study_sessions_old;
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON study_sessions(started_at);
  `);
}
