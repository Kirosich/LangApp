import { Link } from 'react-router-dom';
import { BookIcon, ZapIcon, ListCheckIcon, ChatIcon, DocIcon, PenIcon, GrammarIcon, TrophyIcon, MusicIcon, ChevronRightIcon } from '../components/icons';

const GROUPS = [
  { title: 'Слова', items: [
    { to: '/quiz', label: 'Квизы', description: 'Выбор ответа, ввод слова и предложения', Icon: ListCheckIcon },
    { to: '/study', label: 'Учить слова', description: 'Повторение и новые слова', Icon: BookIcon },
    { to: '/learn/leech-drill', label: 'Сложные слова', description: 'Повторить то, что не запоминается', Icon: ZapIcon },
  ] },
  { title: 'Язык в контексте', items: [
    { to: '/theory?tab=dialogues', label: 'Диалоги', description: 'Слова в живой речи', Icon: ChatIcon },
    { to: '/theory?tab=reading', label: 'Чтение', description: 'Тексты и понимание', Icon: DocIcon },
    { to: '/writing', label: 'Письмо', description: 'Выражай свои мысли', Icon: PenIcon },
    { to: '/theory', label: 'Грамматика', description: 'Правила и упражнения', Icon: GrammarIcon },
  ] },
  { title: 'Дополнительно', items: [
    { to: '/learn/exams', label: 'Экзамены и тесты', description: 'Проверь свой уровень', Icon: TrophyIcon },
    { href: '/guitarism/', label: 'Guitarism', description: 'Обучение игре на гитаре', Icon: MusicIcon },
  ] },
];

function PracticeRow({ item }) {
  const body = <>
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0"><item.Icon size={23} /></span>
    <div className="min-w-0 flex-1">
      <div className="font-semibold">{item.label}</div>
      <div className="text-xs text-neutral-400 leading-snug mt-0.5">{item.description}</div>
    </div>
    <ChevronRightIcon size={16} className="text-neutral-500 shrink-0" />
  </>;
  const cls = 'flex items-center gap-3 px-3.5 py-3 hover:bg-neutral-800/50 transition-colors';
  return item.href ? <a href={item.href} className={cls}>{body}</a> : <Link to={item.to} className={cls}>{body}</Link>;
}

export default function Learn() {
  return (
    <div className="px-5 pt-7 pb-6 max-w-lg mx-auto lg:max-w-2xl lg:p-6 space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Практика</h1>
      {GROUPS.map(group => (
        <section key={group.title} aria-label={group.title}>
          <h2 className="px-1 text-sm font-medium text-neutral-400 mb-2">{group.title}</h2>
          <div className="rounded-[20px] border border-neutral-800 bg-neutral-900 divide-y divide-neutral-800 overflow-hidden">
            {group.items.map(item => <PracticeRow key={item.label} item={item} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
