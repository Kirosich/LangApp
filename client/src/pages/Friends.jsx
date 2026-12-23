import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import Breadcrumbs from '../components/Breadcrumbs';
import Button from '../components/ui/Button';
import Comments from '../components/Comments';

// Friends (2026-12-23, stage 1 of the social features): invite a friend by
// link -- they sign up through it, or accept it if they already have an
// account -- and see who's in. Comparing progress, shared letters and duels
// build on this list in later stages.
function inviteUrl(code) {
  return `${window.location.origin}/join/${code}`;
}

export default function Friends() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState(null);
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState(null);
  const [feed, setFeed] = useState(null);
  const [week, setWeek] = useState(null);
  const [duels, setDuels] = useState(null);
  const [roomInvites, setRoomInvites] = useState([]);

  const load = () => api.getFriends().then(setData).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    api.getFriendsFeed().then(setFeed).catch(() => setFeed([]));
    api.getFriendsWeek().then(setWeek).catch(() => {});
    api.getDuels().then(setDuels).catch(() => setDuels([]));
    api.getRoomInvites().then(setRoomInvites).catch(() => {});
  }, []);

  async function invite() {
    setError('');
    try {
      const { code } = await api.createInvite();
      setFresh(code);
      setCopied(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function share(code) {
    const url = inviteUrl(code);
    const text = 'Давай учить английский вместе в LangApp — вот приглашение:';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'LangApp', text, url });
        return;
      } catch {
        // cancelled -- fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError('Не получилось скопировать — выдели ссылку вручную');
    }
  }

  async function challenge(username) {
    try {
      const { id } = await api.createDuel(username);
      navigate(`/duel/${id}`);
    } catch (e) {
      setError(e.message);
    }
  }

  async function inviteToRoom(username) {
    try {
      const { id } = await api.createRoom(username);
      navigate(`/room/${id}`);
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeFriend(username) {
    if (!window.confirm('Убрать из друзей?')) return;
    await api.removeFriend(username).catch((e) => setError(e.message));
    load();
  }

  const card = 'rounded-[22px] border border-neutral-800 bg-neutral-900 p-4';

  return (
    <div className="px-5 pt-4 pb-6 max-w-lg mx-auto space-y-4 lg:max-w-2xl lg:p-6">
      <Breadcrumbs items={[{ label: 'Обучение', to: '/learn' }, { label: 'Friends' }]} />
      <h1 className="text-3xl font-bold tracking-tight">Friends</h1>
      <p className="text-sm text-neutral-400">Учить английский вместе: пригласи друга ссылкой — он заведёт свой аккаунт, и вы появитесь друг у друга здесь.</p>
      {error && <p className="text-sm text-red-400">{error}</p>}

      {roomInvites.map((r) => (
        <Link key={r.id} to={`/room/${r.id}`} className="block rounded-[22px] border border-teal-500/50 bg-teal-500/10 p-4">
          <div className="font-semibold">🎮 {r.host_name} ждёт тебя в комнате</div>
          <div className="text-sm text-neutral-400">Дуэль вживую — нажми, чтобы зайти</div>
        </Link>
      ))}

      <div className={`${card} flex items-center gap-3`}>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-neutral-500">Друзья видят тебя как</div>
          {nameDraft === null ? (
            <div className="font-semibold truncate">{data?.name ?? '…'}</div>
          ) : (
            <input
              autoFocus
              value={nameDraft}
              maxLength={40}
              onChange={(e) => setNameDraft(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-2 py-1.5 text-sm"
            />
          )}
        </div>
        {nameDraft === null ? (
          <button onClick={() => setNameDraft(data?.name === data?.me ? '' : data?.name || '')} className="text-sm text-indigo-400">
            Изменить
          </button>
        ) : (
          <button
            onClick={async () => {
              await api.setMyName(nameDraft).catch((e) => setError(e.message));
              setNameDraft(null);
              load();
            }}
            className="text-sm text-indigo-400"
          >
            Сохранить
          </button>
        )}
      </div>

      <div className={`${card} space-y-3`}>
        <Button onClick={invite} className="w-full py-3 text-sm">
          Пригласить друга
        </Button>
        {fresh && (
          <div className="space-y-2">
            <div className="rounded-xl bg-neutral-950 px-3 py-2 text-xs break-all select-all">{inviteUrl(fresh)}</div>
            <Button variant="secondary" onClick={() => share(fresh)} className="w-full py-2.5 text-sm">
              {copied ? 'Скопировано ✓' : 'Отправить / скопировать ссылку'}
            </Button>
            <p className="text-xs text-neutral-500">Ссылка одноразовая, работает 14 дней.</p>
          </div>
        )}
      </div>

      <div className={card}>
        <h2 className="text-sm font-semibold text-neutral-400 mb-3">Друзья</h2>
        {!data && <p className="text-sm text-neutral-500">Загрузка…</p>}
        {data?.friends.length === 0 && <p className="text-sm text-neutral-500">Пока никого — отправь приглашение.</p>}
        <ul className="divide-y divide-neutral-800">
          {data?.friends.map((f) => (
            <li key={f.username} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/15 font-semibold text-indigo-400">
                  {f.name[0].toUpperCase()}
                </span>
                <span className="font-medium">{f.name}</span>
              </div>
              <span className="flex items-center gap-3">
                <button onClick={() => inviteToRoom(f.username)} className="rounded-lg bg-teal-500/15 px-2.5 py-1.5 text-xs font-medium text-teal-300" title="Дуэль вживую: оба одновременно">
                  🎮 Комната
                </button>
                <button onClick={() => challenge(f.username)} className="rounded-lg bg-indigo-500/15 px-2.5 py-1.5 text-xs font-medium text-indigo-300" title="Дуэль в своё время">
                  ⚔️ Дуэль
                </button>
                <button onClick={() => removeFriend(f.username)} className="text-xs text-neutral-500 hover:text-red-400">
                  Убрать
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {duels?.length > 0 && (
        <div className={card}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-3">Дуэли</h2>
          <ul className="divide-y divide-neutral-800">
            {duels.slice(0, 8).map((d) => {
              const myTurn = d.my_score === null;
              let status = myTurn ? 'Твой ход' : d.their_done ? `${d.my_score} : ${d.their_score}` : `${d.my_score}/${d.total} · ждём ход`;
              return (
                <li key={d.id}>
                  <Link to={`/duel/${d.id}`} className="flex items-center justify-between py-3">
                    <span className="text-sm">
                      {d.by_me ? 'Ты → ' : ''}
                      {d.other_name}
                      {d.by_me ? '' : ' → тебе'}
                    </span>
                    <span className={`text-sm ${myTurn ? 'font-semibold text-indigo-400' : 'text-neutral-400'}`}>{status}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {data?.friends.length > 0 && week && (
        <div className={`${card} space-y-4`}>
          <h2 className="text-sm font-semibold text-neutral-400">Неделя</h2>
          {week.goals.map((g) => {
            const pct = g.goal ? Math.min(100, Math.round((g.done / g.goal) * 100)) : 0;
            return (
              <div key={g.key} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span>{g.label}</span>
                  <span className={g.done >= g.goal ? 'font-semibold text-emerald-400' : 'text-neutral-400'}>
                    {g.done} / {g.goal}
                  </span>
                </div>
                <div className="h-2 rounded bg-neutral-800">
                  <div className={`h-2 rounded ${g.done >= g.goal ? 'bg-emerald-500' : 'bg-teal-400'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
          <ul className="divide-y divide-neutral-800">
            {week.people.map((p, i) => (
              <li key={p.username} className="py-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 text-sm text-neutral-500">{i + 1}</span>
                  <span className={`font-medium ${p.username === week.me ? 'text-indigo-300' : ''}`}>
                    {p.name}
                    {p.username === week.me ? ' (ты)' : ''}
                  </span>
                </div>
                <div className="mt-1 ml-7 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-400">
                  <span><b className="text-neutral-200">{p.reviews}</b> повторений</span>
                  <span><b className="text-neutral-200">{p.new_words}</b> новых слов</span>
                  <span><b className="text-neutral-200">{p.recall_pct === null ? '—' : `${p.recall_pct}%`}</b> вспоминает сам</span>
                  <span><b className="text-neutral-200">{p.letters}</b> писем</span>
                  <span><b className="text-neutral-200">{p.days}</b> дн.</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-neutral-500">С понедельника. «Вспоминает сам» — доля верных ответов, когда слово спрашивается с русского.</p>
        </div>
      )}

      {data?.friends.length > 0 && (
        <a href="/theory?tab=dialogues" className={`block ${card} hover:border-neutral-700`}>
          <h2 className="text-sm font-semibold">🎙️ Созвон по ролям</h2>
          <p className="text-xs text-neutral-500 mt-1">Выберите диалог, созвонитесь и разыграйте его: открой диалог → «С другом» → свою роль. Режим «своими словами» — лучшая тренировка речи.</p>
        </a>
      )}

      {data?.friends.length > 0 && (
        <div className={card}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-1">Письма друзей</h2>
          <p className="text-xs text-neutral-500 mb-3">Найди 1–2 ошибки и предложи, как сказать правильно, — это тренирует тебя не меньше, чем друга.</p>
          {feed === null && <p className="text-sm text-neutral-500">Загрузка…</p>}
          {feed?.length === 0 && <p className="text-sm text-neutral-500">Пока никто не поделился письмом. Свои можно открыть друзьям в «Письме дня».</p>}
          <div className="space-y-4">
            {feed?.map((w) => (
              <article key={w.id} className="space-y-2 border-t border-neutral-800 pt-3 first:border-0 first:pt-0">
                <div className="text-xs text-neutral-500">
                  <b className="text-neutral-300">{w.name}</b> · {new Date(`${w.written_at.replace(' ', 'T')}Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{w.text}</p>
                <Comments
                  sharedId={w.id}
                  comments={w.comments}
                  me={data?.me}
                  onChange={(comments) => setFeed((f) => f.map((x) => (x.id === w.id ? { ...x, comments } : x)))}
                />
              </article>
            ))}
          </div>
        </div>
      )}

      {data?.invites.length > 0 && (
        <div className={card}>
          <h2 className="text-sm font-semibold text-neutral-400 mb-3">Неиспользованные приглашения</h2>
          <ul className="space-y-2">
            {data.invites.map((i) => (
              <li key={i.code} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-neutral-400">…/join/{i.code.slice(0, 6)}…</span>
                <span className="flex shrink-0 gap-3">
                  <button onClick={() => share(i.code)} className="text-indigo-400">Отправить</button>
                  <button onClick={() => api.deleteInvite(i.code).then(load)} className="text-neutral-500 hover:text-red-400">Отозвать</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// /join/:code -- public page from an invite link. New person: pick a login
// and password, the account is created and they're in. Already logged in:
// one button to accept, then the friends page.
export function JoinPage({ authed, login }) {
  const { code } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getInvite(code).then(setInvite).catch((e) => setError(e.message));
  }, [code]);

  async function signUp(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.joinWithInvite(code, username.trim(), password);
      await login(username.trim(), password);
      navigate('/placement');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function accept() {
    setBusy(true);
    try {
      await api.acceptInvite(code);
      navigate('/friends');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const input = 'w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="min-h-dvh bg-neutral-950 text-neutral-100 px-5 py-10">
      <div className="mx-auto max-w-sm space-y-5">
        <div className="text-lg font-bold tracking-tight">Langapp</div>
        {!invite && !error && <p className="text-sm text-neutral-500">Загрузка…</p>}
        {invite && (
          <>
            <h1 className="text-3xl font-bold tracking-tight">{invite.inviter} зовёт тебя учить английский вместе</h1>
            <p className="text-sm text-neutral-400">
              Карточки с интервальным повторением, диалоги, чтение и письмо — и вы будете видеть успехи друг друга.
            </p>
            {authed ? (
              <Button onClick={accept} disabled={busy} className="w-full py-3">
                Добавить {invite.inviter} в друзья
              </Button>
            ) : (
              <form onSubmit={signUp} className="space-y-3">
                <input className={input} placeholder="Логин (латиницей)" autoCapitalize="none" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
                <input className={input} type="password" placeholder="Пароль (от 8 символов)" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <Button type="submit" disabled={busy || !username || password.length < 8} className="w-full py-3">
                  {busy ? 'Создаю аккаунт…' : 'Создать аккаунт'}
                </Button>
                <p className="text-xs text-neutral-500">После входа приложение предложит короткий тест словаря, чтобы подобрать слова под твой уровень.</p>
              </form>
            )}
          </>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </div>
  );
}
