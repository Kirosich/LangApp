import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Breadcrumbs from '../components/Breadcrumbs';

const LANGUAGE_LABEL = { kz: 'Казахский', en: 'English' };
const VERDICT_TONE = { прочно: 'emerald', шатко: 'amber', 'не дотягивает': 'red' };

export default function ProficiencyTestList() {
  const navigate = useNavigate();
  const [tests, setTests] = useState(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(null);

  function load() {
    api.getProficiencyTests().then(setTests).catch((e) => setError(e.message));
  }

  useEffect(load, []);

  async function start(def) {
    setStarting(`${def.language}-${def.target_level}`);
    try {
      const { id } = await api.startProficiencyTest(def.language, def.target_level);
      navigate(`/proficiency-test/${id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setStarting(null);
    }
  }

  if (error) return <div className="p-4 text-red-400">{error}</div>;
  if (!tests) return <div className="p-4 text-neutral-400">Загрузка…</div>;

  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'Практика', to: '/learn' }, { label: 'Экзамены', to: '/learn/exams' }, { label: 'Тест на уровень' }]} />
      <div>
        <h1 className="text-lg font-semibold">Тест на уровень</h1>
        <p className="text-xs text-neutral-500 mt-1">
          Комплексная диагностика: словарь + грамматика (аудирование и письмо — позже). Отдельно от «Экзамена» в Теории —
          там узкая грамматическая сертификация на 100%, здесь профиль по секциям.
        </p>
      </div>

      <div className="space-y-2">
        {tests.map((def) => {
          const key = `${def.language}-${def.target_level}`;
          const noPool = def.vocab_pool_size === 0 && def.grammar_pool_size === 0;
          return (
            <div key={key} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-medium">
                  {LANGUAGE_LABEL[def.language]} · {def.target_level}
                </span>
                {def.last_result?.overall_verdict && (
                  <Badge tone={VERDICT_TONE[def.last_result.overall_verdict]}>{def.last_result.overall_verdict}</Badge>
                )}
              </div>
              <div className="text-xs text-neutral-500 mb-3">
                словарь: {def.vocab_pool_size} слов · грамматика: {def.grammar_pool_size} вопросов · аудирование: {def.listening_pool_size}{' '}
                вопросов
                {def.vocab_pool_size < 10 && def.vocab_pool_size > 0 && ' (маловато для точной картины)'}
              </div>
              {noPool ? (
                <p className="text-xs text-neutral-600">Пока нет материала для этого уровня.</p>
              ) : def.in_progress_test_id ? (
                <Button
                  to={`/proficiency-test/${def.in_progress_test_id}`}
                  radius="lg"
                  className="block text-center px-3 py-2 text-sm font-medium"
                >
                  Продолжить
                </Button>
              ) : (
                <Button
                  onClick={() => start(def)}
                  disabled={starting === key}
                  radius="lg"
                  className="w-full px-3 py-2 text-sm font-medium"
                >
                  {starting === key ? 'Начинаю…' : def.last_result ? 'Пройти заново' : 'Начать'}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
