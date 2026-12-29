import { useSearchParams } from 'react-router-dom';
import LearningFlow from '../components/LearningFlow';
import { useLanguage } from '../context/LanguageContext';

export default function LearningFlowPage() {
  const { language } = useLanguage();
  const [params] = useSearchParams();
  return <LearningFlow key={language} language={language} autoStart={params.get('start') === 'choice'} preferWritingFocus={params.get('start') === 'focus'} />;
}
