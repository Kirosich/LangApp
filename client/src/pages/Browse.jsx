import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTheoryThemeLinks } from '../hooks/useTheoryThemeLinks';
import SpeakButton from '../components/SpeakButton';
import CardUsage from '../components/CardUsage';
import { ChevronRightIcon } from '../components/icons';

const PAGE_SIZE = 80;
const STATUS_OPTIONS = [
  { value: '', label: 'Все слова' },
  { value: 'active', label: 'В изучении' },
  { value: 'backlog', label: 'Не в изучении' },
  { value: 'mastered', label: 'Отмечено «знаю»' }
];

function cardStatus(card) {
  return card.mastered_at ? 'mastered' : card.status === 'backlog' ? 'backlog' : 'active';
}
function statusLabel(card) {
  return STATUS_OPTIONS.find(opt => opt.value === cardStatus(card)).label;
}
function nextReview(card) {
  if (card.mastered_at || !card.progress) return null;
  return card.progress.fsrs_due?.slice(0, 10) || card.progress.due_date || null;
}
const selectClass = 'w-full min-w-0 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm';

export default function Browse() {
  const { language } = useLanguage();
  const { authRevision } = useAuth();
  // Reset all state and pending effects when the language/account changes.
  return <Dictionary key={language + ':' + authRevision} language={language} />;
}

function Dictionary({ language }) {
  const [cards, setCards] = useState([]);
  const [theme, setTheme] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, reload] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const [filters, setFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [busy, setBusy] = useState(false);
  const themeLinks = useTheoryThemeLinks();

  useEffect(() => {
    let current = true;
    api.getCards({ language }).then(rows => {
      if (current) setCards(rows);
    }).catch(e => {
      if (current) setError(e.message);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [language, revision]);

  const themes = useMemo(() => [...new Set(cards.map(c => c.theme).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'ru')), [cards]);
  const sorted = useMemo(() => [...cards].sort((a,b) => a.term.localeCompare(b.term, language === 'kz' ? 'kk' : 'en', {sensitivity:'base'}) || a.id-b.id), [cards, language]);
  const query = search.trim().toLocaleLowerCase();
  const filtered = useMemo(() => sorted.filter(c =>
    (!theme || c.theme === theme) && (!status || cardStatus(c) === status) &&
    (!query || c.term.toLocaleLowerCase().includes(query) || c.translation_ru.toLocaleLowerCase().includes(query))
  ), [sorted, theme, status, query]);

  const totalLabel = new Intl.PluralRules('ru').select(cards.length);
  const countLabel = {one:'слово', few:'слова', many:'слов', other:'слова'}[totalLabel];

  function resetList() {
    setExpanded(null);
    setLimit(PAGE_SIZE);
  }

  async function mutate(card, action) {
    if (busy) return;
    if (action === 'delete' && !window.confirm('Удалить карточку?')) return;
    setBusy(true);
    setError('');
    try {
      if (action === 'delete') {
        await api.deleteCard(card.id);
        setCards(prev => prev.filter(c => c.id !== card.id));
        setExpanded(null);
      } else {
        if (card.mastered_at) await api.unmasterCard(card.id);
        else await api.masterCard(card.id);
        setCards(prev => prev.map(c => c.id === card.id ? {...c, mastered_at: c.mastered_at ? null : new Date().toISOString()} : c));
        reload(n => n+1);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto lg:max-w-3xl lg:p-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h1 className="text-3xl font-bold tracking-tight">Словарь</h1>
        <Link to="/cards/new" className="flex h-11 items-center gap-1 text-indigo-400 font-semibold text-sm shrink-0">+ Добавить</Link>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <input type="search" aria-label="Поиск по слову или переводу" value={search} onChange={e => { setSearch(e.target.value); resetList(); }}
          placeholder="Слово или перевод" className="w-full min-w-0 flex-1 rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-3 text-base" />
        <button type="button" aria-expanded={filters} onClick={() => setFilters(v => !v)} className="h-12 shrink-0 rounded-xl px-3 border border-neutral-800 bg-neutral-900 text-sm text-indigo-400">
          Фильтры{theme || status ? ' •' : ''}
        </button>
      </div>
      {filters && <div className="grid gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-3 mb-3">
        <label className="text-xs text-neutral-400">Статус
          <select aria-label="Статус" className={selectClass + ' mt-1'} value={status} onChange={e => { setStatus(e.target.value); resetList(); }}>
            {STATUS_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-neutral-400">Тема
          <select aria-label="Тема" className={selectClass + ' mt-1'} value={theme} onChange={e => { setTheme(e.target.value); resetList(); }}>
            <option value="">Все темы</option>{themes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {(theme || status) && <button className="text-sm text-indigo-400 text-left" onClick={() => { setTheme(''); setStatus(''); resetList(); }}>Сбросить фильтры</button>}
      </div>}
      {error && <div role="alert" className="text-sm text-red-400 mb-3">{error} <button className="underline" onClick={() => { setError(''); setLoading(true); reload(n=>n+1); }}>Повторить</button></div>}
      {loading ? <p className="text-sm text-neutral-400">Загрузка…</p> : <>
        <p aria-live="polite" className="text-sm text-neutral-400 mb-2">{query || theme || status ? 'Найдено: ' + filtered.length.toLocaleString('ru-RU') + ' из ' + cards.length.toLocaleString('ru-RU') : cards.length.toLocaleString('ru-RU') + ' ' + countLabel}{theme || status ? ' · фильтры включены' : ''}</p>
        <div className="rounded-[20px] border border-neutral-800 bg-neutral-900 divide-y divide-neutral-800 overflow-hidden">
          {filtered.slice(0, limit).map(card => <div key={card.id}>
            <button type="button" aria-expanded={expanded === card.id} onClick={() => setExpanded(id => id === card.id ? null : card.id)}
              className="flex items-center gap-3 px-4 py-3 text-left w-full hover:bg-neutral-800/50">
              <div className="flex-1 min-w-0">
                <div className="font-semibold break-words">{card.term}</div>
                <div className="text-sm text-neutral-400 break-words">{card.translation_ru}</div>
              </div>
              <span className="max-w-[6.5rem] text-right text-xs text-neutral-400 break-words shrink-0">{statusLabel(card)}</span>
              <ChevronRightIcon size={16} className={'shrink-0 text-neutral-500 transition-transform ' + (expanded === card.id ? 'rotate-90' : '')} />
            </button>
            {expanded === card.id && <div className="px-4 pb-4 pt-1 border-t border-neutral-800/70 space-y-3">
              <div className="flex items-center gap-3 text-sm text-neutral-400">
                {card.transcription && <span>{card.transcription}</span>}
                <SpeakButton text={card.term} language={card.language} className="min-h-11 min-w-11 rounded-lg border border-neutral-800" />
                <span>{card.theme}</span>
              </div>
              {card.example_sentence && <div><div className="text-xs text-neutral-400 mb-1">Пример</div><p>{card.example_sentence}</p></div>}
              <CardUsage usage={card.usage} language={card.language} />
              {nextReview(card) && <p className="text-xs text-neutral-400">Следующее повторение: {nextReview(card)}</p>}
              {themeLinks[card.language + '::' + card.theme] && <Link className="block text-sm text-indigo-400" to={'/theory/topics/' + themeLinks[card.language + '::' + card.theme].topic_slug}>Связанная теория</Link>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <Link className="text-indigo-400 py-2.5" to={'/cards/' + card.id + '/edit'}>Изменить</Link>
                <button disabled={busy} className="text-indigo-400 py-2.5 disabled:opacity-50" onClick={() => mutate(card, 'master')}>{card.mastered_at ? 'Вернуть в изучение' : 'Отметить «знаю»'}</button>
                <button disabled={busy} className="text-red-400 py-2.5 disabled:opacity-50" onClick={() => mutate(card, 'delete')}>Удалить</button>
              </div>
            </div>}
          </div>)}
          {filtered.length === 0 && <p className="p-6 text-sm text-neutral-400 text-center">Слова не найдены</p>}
        </div>
        {filtered.length > limit && <button type="button" className="w-full py-4 text-indigo-400 font-medium text-sm" onClick={() => setLimit(n=>n+PAGE_SIZE)}>Показать ещё {Math.min(PAGE_SIZE, filtered.length-limit)}</button>}
      </>}
    </div>
  );
}
