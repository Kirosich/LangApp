import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Progress from './pages/Progress';
import Learn from './pages/Learn';
import LearnVocabulary from './pages/LearnVocabulary';
import LearnExams from './pages/LearnExams';
import LeechDrill from './pages/LeechDrill';
import DailyChallenge from './pages/DailyChallenge';
import LifeChallenges from './pages/LifeChallenges';
import LifeChallengeDetail from './pages/LifeChallengeDetail';
import Placement from './pages/Placement';
import Study from './pages/Study';
import LearningFlowPage from './pages/LearningFlowPage';
import Quiz from './pages/Quiz';
import Browse from './pages/Browse';
import AddCard from './pages/AddCard';
import Theory from './pages/Theory';
import TheoryCourse from './pages/TheoryCourse';
import TheoryBlock from './pages/TheoryBlock';
import TheoryTopic from './pages/TheoryTopic';
import TheoryCategory from './pages/TheoryCategory';
import DialogueDetail from './pages/DialogueDetail';
import ReadingDetail from './pages/ReadingDetail';
import MediaList from './pages/MediaList';
import MediaDetail from './pages/MediaDetail';
import ProficiencyTestList from './pages/ProficiencyTestList';
import ProficiencyTestRound from './pages/ProficiencyTestRound';
import Settings from './pages/Settings';
import KnownWords from './pages/KnownWords';
import More from './pages/More';
import Writing from './pages/Writing';
import Profile from './pages/Profile';
import Friends, { JoinPage } from './pages/Friends';
import Duel from './pages/Duel';
import Room from './pages/Room';
import TelegramLink from './pages/TelegramLink';

function ProtectedRoute({ children }) {
  const { authed } = useAuth();
  const location = useLocation();
  // Remember where we were going (e.g. the Telegram link) and come back after login.
  if (!authed) return <Navigate to={location.pathname === '/' ? '/login' : `/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return children;
}

// Invite links work logged in or not (sign up vs. accept).
function JoinRoute() {
  const { authed, login } = useAuth();
  return <JoinPage authed={authed} login={login} />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/join/:code" element={<JoinRoute />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="progress" element={<Progress />} />
        <Route path="learn" element={<Learn />} />
        <Route path="learn/vocabulary" element={<LearnVocabulary />} />
        <Route path="learn/exams" element={<LearnExams />} />
        <Route path="learn/leech-drill" element={<LeechDrill />} />
        <Route path="daily-challenge" element={<DailyChallenge />} />
        <Route path="challenges" element={<LifeChallenges />} />
        <Route path="writing" element={<Writing />} />
        <Route path="friends" element={<Friends />} />
        <Route path="friends/:username" element={<Profile />} />
        <Route path="duel/:id" element={<Duel />} />
        <Route path="room/:id" element={<Room />} />
        <Route path="tg/:token" element={<TelegramLink />} />
        <Route path="challenges/:slug" element={<LifeChallengeDetail />} />
        <Route path="placement" element={<Placement />} />
        <Route path="study" element={<Study />} />
        <Route path="flow" element={<LearningFlowPage />} />
        <Route path="quiz" element={<Quiz />} />
        <Route path="browse" element={<Browse />} />
        <Route path="cards/new" element={<AddCard />} />
        <Route path="cards/:id/edit" element={<AddCard />} />
        <Route path="theory" element={<Theory />} />
        <Route path="theory/courses/:id" element={<TheoryCourse />} />
        <Route path="theory/blocks/:id" element={<TheoryBlock />} />
        <Route path="theory/topics/:slug" element={<TheoryTopic />} />
        <Route path="theory/category/:language/:category" element={<TheoryCategory />} />
        <Route path="theory/dialogues/:slug" element={<DialogueDetail />} />
        <Route path="theory/reading/:slug" element={<ReadingDetail />} />
        <Route path="media" element={<MediaList />} />
        <Route path="media/:id" element={<MediaDetail />} />
        <Route path="proficiency-test" element={<ProficiencyTestList />} />
        <Route path="proficiency-test/:id" element={<ProficiencyTestRound />} />
        <Route path="settings" element={<Settings />} />
        <Route path="known" element={<KnownWords />} />
        <Route path="more" element={<More />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LanguageProvider>
          <AppRoutes />
        </LanguageProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
