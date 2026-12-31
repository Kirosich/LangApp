// Preserve old bookmarks and links without presenting a second vocabulary menu.
import { Navigate, useLocation } from 'react-router-dom';

export default function LearnVocabulary() {
  const { search, hash } = useLocation();
  return <Navigate to={'/browse' + search + hash} replace />;
}
