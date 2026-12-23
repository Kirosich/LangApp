import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import Avatar, { COLOR_CLASSES } from '../components/Avatar';

// A profile (2026-12-23): your own at /friends/me, a friend's at
// /friends/<login>. Real-progress numbers only -- level, words known,
// passed exams, letters, duels -- no streaks. On your own profile the look
// (avatar, colour, motto) is editable; avatars and colours unlock with
// progress. Removing a friend lives only here, at the very bottom, so it
// can't be hit by accident from the list.
const card = 'rounded-[22px] border border-neutral-800 bg-neutral-900 p-4';

function since(iso) {
  if (!iso) return '';
  return new Date(iso.replace(' ', 'T') + 'Z').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function Stat({ value, label }) {
  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-3">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-neutral-400">{label}</div>
    </div>
  );
}

export default function Profile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const [nameDraft, setNameDraft] = useState(null);
  const [mottoDraft, setMottoDraft] = useState(null);

  const load = () => api.getProfile(username).then(setP).catch((e) => setError(e.message));
  useEffect(() => {
    setP(null);
    load();
  }, [username]);

  async function save(patch) {
    setError('');
    try {
      await api.updateMyProfile(patch);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function play(kind) {
    try {
      const { id } = kind === 'room' ? await api.createRoom(p.username) : await api.createDuel(p.username);
      navigate(kind === 'room' ? `/room/${id}` : `/duel/${id}`);
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeFriend() {
    if (!window.confirm(`Удалить ${p.name} из друзей? Дуэли и письма останутся, но вы перестанете видеть друг друга.`)) return;
    try {
      await api.removeFriend(p.username);
      navigate('/friends');
    } catch (e) {
      setError(e.message);
    }
  }

  const crumbs = <Breadcrumbs items={[{ label: 'Друзья', to: '/friends' }, { label: p?.is_me ? 'Мой профиль' : p?.name || 'Профиль' }]} />;
  if (!p) return <div className="px-5 pt-4 max-w-lg mx-auto">{crumbs}<p className={`mt-4 text-sm ${error ? 'text-red-400' : 'text-neutral-500'}`}>{error || 'Загрузка…'}</p></div>;

  const s = p.stats;
  const pct = s.level_to > s.level_from ? Math.round(((s.xp - s.level_from) / (s.level_to - s.level_from)) * 100) : 0;
  const ring = COLOR_CLASSES[p.color] || COLOR_CLASSES.indigo;

  return (
    <div className="px-5 pt-4 pb-8 max-w-lg mx-auto space-y-4">
      {crumbs}

      <div className={`${card} flex flex-col items-center text-center gap-2 pt-6`}>
        <Avatar name={p.name} avatar={p.avatar} color={p.color} size="lg" />
        <h1 className="text-2xl font-bold tracking-tight">{p.name}</h1>
        {p.motto && <p className="text-sm italic text-neutral-300">«{p.motto}»</p>}
        <p className="text-xs text-neutral-500">{p.is_me ? 'Так тебя видят друзья' : `Друзья с ${since(p.friends_since)}`}</p>
        {!p.is_me && (
          <div className="mt-2 flex flex-col items-center gap-1.5">
            <button onClick={() => play('room')} className="rounded-xl bg-indigo-500/15 px-5 py-2 text-sm font-medium text-indigo-300">⚔️ Дуэль</button>
            <button onClick={() => play('duel')} className="text-xs text-neutral-500 hover:text-neutral-300" title="10 слов: ты сейчас, друг — когда сможет (48 ч)">
              или по очереди — когда другу удобно
            </button>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className={card}>
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">Уровень {s.level}</span>
          <span className="text-xs text-neutral-400">{s.level_name}</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-neutral-800">
          <div className={`h-2 rounded-full ${ring.solid}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 text-xs text-neutral-500">{s.xp} / {s.level_to} XP</div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Stat value={s.words} label="слов знает" />
        <Stat value={s.exams.length ? s.exams.join(' · ') : '—'} label="сданные экзамены" />
        <Stat value={s.letters} label="писем написано" />
        <Stat value={`${s.duelWins} / ${s.duelsPlayed}`} label="побед в дуэлях" />
        <Stat value={s.duelAvgMs == null ? '—' : `${Math.round(s.duelAvgMs / 1000)} с`} label="среднее время дуэли" />
        <Stat value={s.duelBestPerfectMs == null ? '—' : `${Math.round(s.duelBestPerfectMs / 1000)} с`} label="рекорд на 10/10" />
      </div>

      {!p.is_me && p.overlap && (
        <div className={card}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-3">Общий словарь</h2>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div>
              <div className="text-3xl font-bold">{p.overlap.they_know_mine_pct ?? '—'}{p.overlap.they_know_mine_pct != null && '%'}</div>
              <div className="text-xs text-neutral-400">твоего словаря знает {p.name}</div>
            </div>
            <div>
              <div className="text-3xl font-bold">{p.overlap.i_know_theirs_pct ?? '—'}{p.overlap.i_know_theirs_pct != null && '%'}</div>
              <div className="text-xs text-neutral-400">словаря {p.name} знаешь ты</div>
            </div>
          </div>
          <div className="mt-3 h-2 rounded-full bg-neutral-800">
            <div className={`h-2 rounded-full ${ring.solid}`} style={{ width: `${p.overlap.they_know_mine_pct ?? 0}%` }} />
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            {p.overlap.common} общих слов
            {p.overlap.only_theirs > 0 ? ` · ${p.overlap.only_theirs} знает только ${p.name}` : ''}
          </p>
        </div>
      )}

      {!p.is_me && p.h2h && (
        <div className={`${card} text-center`}>
          <div className="text-xs text-neutral-500 mb-1">Ваш счёт в дуэлях</div>
          <div className="text-3xl font-bold">
            {p.h2h.wins} <span className="text-neutral-600">:</span> {p.h2h.losses}
          </div>
          <div className="text-xs text-neutral-500">
            ты — {p.name}
            {p.h2h.draws ? ` · ничьих ${p.h2h.draws}` : ''}
          </div>
        </div>
      )}

      {p.is_me && (
        <Link to="/progress" className={`${card} flex items-center justify-between hover:border-neutral-700`}>
          <span>
            <span className="block font-semibold">Подробный прогресс</span>
            <span className="text-xs text-neutral-500">Словарь по неделям, точность, время, знания</span>
          </span>
          <span className="text-neutral-500">›</span>
        </Link>
      )}

      {p.week && (
        <div className={card}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-2">Эта неделя</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span><b>{p.week.reviews}</b> повторений</span>
            <span><b>{p.week.new_words}</b> новых слов</span>
            <span><b>{p.week.letters}</b> писем</span>
            <span><b>{p.week.days}</b> дн. занятий</span>
          </div>
        </div>
      )}

      <div className={card}>
        <h2 className="text-sm font-semibold text-neutral-400 mb-3">Словарь по уровням</h2>
        <div className="flex items-end gap-2 h-20">
          {s.words_by_level.map((l) => {
            const max = Math.max(1, ...s.words_by_level.map((x) => x.known));
            return (
              <div key={l.level} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-neutral-300">{l.known}</span>
                <div className={`w-full rounded-md ${ring.solid}`} style={{ height: `${Math.max(3, (l.known / max) * 48)}px` }} />
                <span className="text-[11px] text-neutral-500">{l.level}</span>
              </div>
            );
          })}
        </div>
      </div>

      {s.badges.length > 0 && (
        <div className={card}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-2">Бейджи</h2>
          <div className="flex flex-wrap gap-2">
            {s.badges.map((b) => (
              <span key={b.code} className="rounded-full border border-neutral-700 px-2.5 py-1 text-sm">
                {b.icon} {b.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {p.is_me && (
        <div className={`${card} space-y-4`}>
          <h2 className="text-sm font-semibold text-neutral-400">Оформление</h2>

          <label className="block">
            <span className="text-xs text-neutral-500">Имя для друзей</span>
            <input
              value={nameDraft ?? (p.name === p.username ? '' : p.name)}
              maxLength={40}
              placeholder={p.username}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => nameDraft !== null && save({ name: nameDraft }).then(() => setNameDraft(null))}
              className="mt-1 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
            />
          </label>

          <label className="block">
            <span className="text-xs text-neutral-500">Девиз</span>
            <input
              value={mottoDraft ?? p.motto}
              maxLength={80}
              placeholder="Например: Every day a little better"
              onChange={(e) => setMottoDraft(e.target.value)}
              onBlur={() => mottoDraft !== null && save({ motto: mottoDraft }).then(() => setMottoDraft(null))}
              className="mt-1 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm"
            />
          </label>

          <div>
            <span className="text-xs text-neutral-500">Аватар</span>
            <div className="mt-2 grid grid-cols-6 gap-2">
              <button
                onClick={() => save({ avatar: null })}
                className={`aspect-square rounded-xl border text-sm font-semibold ${!p.avatar ? 'border-indigo-500 bg-indigo-500/15' : 'border-neutral-800'}`}
                title="Первая буква имени"
              >
                {(p.name[0] || '?').toUpperCase()}
              </button>
              {p.look.avatars.map((a) => (
                <button
                  key={a.emoji}
                  onClick={() => (a.unlocked ? save({ avatar: a.emoji }) : setHint(`${a.emoji} откроется: ${a.need}`))}
                  className={`relative aspect-square rounded-xl border text-xl ${p.avatar === a.emoji ? 'border-indigo-500 bg-indigo-500/15' : 'border-neutral-800'} ${a.unlocked ? '' : 'opacity-35 grayscale'}`}
                  title={a.unlocked ? '' : `Откроется: ${a.need}`}
                >
                  {a.emoji}
                  {!a.unlocked && <span className="absolute -right-1 -top-1 text-[10px]">🔒</span>}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs text-neutral-500">Цвет</span>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {p.look.colors.map((c) => (
                <button
                  key={c.key}
                  onClick={() => (c.unlocked ? save({ color: c.key }) : setHint(`${c.label} откроется: ${c.need}`))}
                  className={`relative h-9 w-9 rounded-full ${COLOR_CLASSES[c.key].solid} ${p.color === c.key ? 'ring-2 ring-offset-2 ring-offset-neutral-900 ring-neutral-200' : ''} ${c.unlocked ? '' : 'opacity-30'}`}
                  title={c.unlocked ? c.label : `${c.label} — откроется: ${c.need}`}
                  aria-label={c.label}
                >
                  {!c.unlocked && <span className="absolute inset-0 flex items-center justify-center text-xs">🔒</span>}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-neutral-500 min-h-4">{hint || 'Новые аватары и цвета открываются за уровень, слова, экзамены и победы в дуэлях.'}</p>
        </div>
      )}

      {!p.is_me && (
        <button onClick={removeFriend} className="block mx-auto pt-4 text-xs text-neutral-500 hover:text-red-400">
          Удалить из друзей
        </button>
      )}
    </div>
  );
}
