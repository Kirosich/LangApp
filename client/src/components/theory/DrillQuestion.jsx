import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { diffForms } from '../../utils/diffForms';
import RuleCard from './RuleCard';

// One multiple-choice grammar drill: prompt, options, and feedback after
// answering. Shared by the per-topic drill round and the mixed
// "Грамматика вперемешку" review; the latter also passes the drill's
// topic so the answer can link back to the rule and expand its full
// breakdown inline.
export default function DrillQuestion({ drill, selected, onChoose, showTopic = false }) {
  const isCorrect = selected === drill.correct_answer;

  return (
    <>
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-center">{drill.prompt}</div>

      <div className="grid grid-cols-1 gap-2">
        {drill.options.map((option) => {
          const isThisCorrect = option === drill.correct_answer;
          const isThisSelected = option === selected;
          let cls = 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800';
          if (selected) {
            if (isThisCorrect) cls = 'border-emerald-500 bg-emerald-500/20';
            else if (isThisSelected) cls = 'border-red-500 bg-red-500/20';
          }
          return (
            <button key={option} onClick={() => onChoose(option)} className={`rounded-xl border px-4 py-3 text-left transition-colors ${cls}`}>
              {option}
            </button>
          );
        })}
      </div>

      {selected && isCorrect && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {drill.explanation}
          {showTopic && drill.topic_slug && <TopicLink drill={drill} />}
        </div>
      )}

      {selected && !isCorrect && (
        <WrongAnswerCard drill={drill} selected={selected} showTopic={showTopic} />
      )}
    </>
  );
}

function TopicLink({ drill }) {
  return (
    <div className="mt-2 text-xs">
      Правило:{' '}
      <Link to={`/theory/topics/${drill.topic_slug}`} className="underline underline-offset-2">
        {drill.topic_title}
      </Link>
    </div>
  );
}

function WrongAnswerCard({ drill, selected, showTopic }) {
  const { prefix, wrongMid, correctMid, suffix } = diffForms(selected, drill.correct_answer);
  const [open, setOpen] = useState(false);
  const [rules, setRules] = useState(null);
  const [loadingRules, setLoadingRules] = useState(false);

  function toggle() {
    setOpen((o) => !o);
    if (!open && rules === null && drill.topic_slug) {
      setLoadingRules(true);
      api
        .getTheoryTopic(drill.topic_slug)
        .then((topic) => setRules(topic.rules ?? []))
        .catch(() => setRules([]))
        .finally(() => setLoadingRules(false));
    }
  }

  return (
    <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-4 space-y-3">
      <div className="text-sm font-semibold text-red-400">Сравните формы</div>

      <div className="rounded-lg bg-neutral-950 divide-y divide-neutral-800 text-lg font-semibold">
        <FormRow label="Ваша форма" prefix={prefix} mid={wrongMid} suffix={suffix} midClass="bg-red-500/25 text-red-300" />
        <FormRow label="Правильно" prefix={prefix} mid={correctMid} suffix={suffix} midClass="bg-emerald-500/25 text-emerald-300" />
      </div>

      <p className="text-sm text-neutral-300 leading-relaxed">{drill.explanation}</p>

      {showTopic && drill.topic_slug && <TopicLink drill={drill} />}

      {drill.topic_slug && (
        <div>
          <button
            onClick={toggle}
            className="w-full flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 px-3 py-2 text-sm text-neutral-300 transition-colors"
          >
            <span>Подробный разбор</span>
            <span className={`text-neutral-500 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
          </button>
          {open && (
            <div className="mt-3 space-y-3">
              {loadingRules && <p className="text-xs text-neutral-500">Загрузка…</p>}
              {rules?.length === 0 && !loadingRules && (
                <p className="text-xs text-neutral-500">Для этой темы пока нет подробного разбора.</p>
              )}
              {rules?.map((rule, i) => (
                <RuleCard key={i} rule={rule} index={i + 1} compact />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FormRow({ label, prefix, mid, suffix, midClass }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <span className="text-xs font-medium text-neutral-500 shrink-0">{label}</span>
      <span className="truncate">
        <span className="text-neutral-100">{prefix}</span>
        {mid && <span className={`rounded px-1 ${midClass}`}>{mid}</span>}
        <span className="text-neutral-100">{suffix}</span>
      </span>
    </div>
  );
}
