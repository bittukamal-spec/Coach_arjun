import LaunchScreen from './components/LaunchScreen';
import { useLaunchHold } from './hooks/useLaunchHold';
import ScrollManager from './components/ScrollManager';
import WebsiteLightTheme from './components/WebsiteLightTheme';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useTheme } from './hooks/useTheme';
import { usePresenceHeartbeat } from './hooks/usePresenceHeartbeat';
import LandingPage from './pages/LandingPage';
import InstallPage from './pages/InstallPage';
import InstallAfterSignup from './components/site/InstallAfterSignup';
import AuthPage from './pages/AuthPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import RefundPage from './pages/RefundPage';
import ContactPage from './pages/ContactPage';
import Dashboard from './pages/Dashboard';
import OnboardingPage from './pages/OnboardingPage';
import ChatPage from './pages/ChatPage';
import AccountPage from './pages/AccountPage';
import RitualPage from './pages/RitualPage';
import StartingProfilePage from './pages/StartingProfilePage';
import PerformanceCheckinPage from './pages/PerformanceCheckinPage';
import TrainPage from './pages/TrainPage';
import WelcomePage from './pages/WelcomePage';
import PathReflectPage from './pages/PathReflectPage';
import ToolsPage from './pages/ToolsPage';
import DebriefRedirect from './pages/DebriefRedirect';
import FocusLockGame from './pages/games/FocusLockGame';
import ResetRallyGame from './pages/games/ResetRallyGame';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DeleteAccountPage from './pages/DeleteAccountPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import GuardianConsentPage from './pages/GuardianConsentPage';
import PricingPage from './pages/PricingPage';
import PremiumPage from './pages/site/PremiumPage';
import PathProGate from './components/pro/PathProGate';
import PlansPage from './pages/site/PlansPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import MindJournalPage from './pages/MindJournalPage';
import QuickNotePage from './pages/mindJournal/QuickNotePage';
import GuidedReflectionPage from './pages/mindJournal/GuidedReflectionPage';
import ReflectionWizard from './pages/mindJournal/ReflectionWizard';
import GuidedReflectionDetailsPage from './pages/mindJournal/GuidedReflectionDetailsPage';
import ReflectionSavedPage from './pages/mindJournal/ReflectionSavedPage';
import ReflectionDetailPage from './pages/mindJournal/ReflectionDetailPage';
import ArjunContextPage from './pages/mindJournal/ArjunContextPage';
import VisualizationPage from './pages/VisualizationPage';
import SelfTalkPage from './pages/SelfTalkPage';
import FocusSelfTalkSkillPath from './pages/skills/FocusSelfTalkSkillPath';
import PressureResetSkillPath from './pages/skills/PressureResetSkillPath';
import FocusDeckPage from './pages/FocusDeckPage';
import BodyResetPage from './pages/BodyResetPage';
import ResetHistoryPage from './pages/ResetHistoryPage';
import MentalRepPage from './pages/MentalRepPage';
import WeeklyReviewsPage from './pages/WeeklyReviewsPage';
import MyPracticePage from './pages/MyPracticePage';
import PathChapterPage from './pages/PathChapterPage';
import PathLessonPage from './pages/PathLessonPage';
import MindChallengePage from './pages/MindChallengePage';
import PathUnlockedPage from './pages/PathUnlockedPage';
import ProtectedRoute from './components/ProtectedRoute';
import BottomNav from './components/BottomNav';
import AppUpdatePrompt from './components/AppUpdatePrompt';
import { translations } from './i18n/translations';
import { isPlayApp } from './utils/storeApp';

// Play Store app (founder, Dec 2026): payments are on the website only, so the
// plans, checkout and refund pages are never shown inside the Play app.
function NoPaymentsInPlayApp({ children }) {
  return isPlayApp() ? <Navigate to="/" replace /> : children;
}

function App() {
  const { loading, language, user } = useAuth();
  const t = translations[language];
  // Installed app: show the Teer launch screen briefly on open, even when
  // the athlete is already signed in (hooks/useLaunchHold.js).
  const launchHold = useLaunchHold();
  useTheme(); // initializes data-theme on <html> from localStorage

  // Mounted once here, above every route — internally a no-op (no touch,
  // no listener, no timer) whenever there's no authenticated session; see
  // hooks/usePresenceHeartbeat.js for the full behaviour.
  usePresenceHeartbeat();

  // Mounted once here, above both the loading branch and every route below
  // — a stale client is a concern regardless of screen or auth state, not
  // a Home-only or logged-in-only one. Renders nothing of its own unless a
  // real waiting service worker exists (see AppUpdatePrompt.jsx).
  const updatePrompt = <AppUpdatePrompt />;

  if (loading || launchHold) {
    return (
      <>
        {updatePrompt}
        <LaunchScreen tagline={t.common.launchTagline} loadingLabel={t.common.loading} />
      </>
    );
  }

  return (
    <>
    {updatePrompt}
    <ScrollManager />
    <WebsiteLightTheme />
    <InstallAfterSignup user={user} />
    <Routes>
      {/* Public */}
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
      <Route path="/install" element={<InstallPage />} />
      <Route path="/auth" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
      <Route path="/premium" element={<NoPaymentsInPlayApp><PremiumPage /></NoPaymentsInPlayApp>} />
      <Route path="/pro" element={<NoPaymentsInPlayApp><PremiumPage /></NoPaymentsInPlayApp>} />
      <Route path="/plans" element={<NoPaymentsInPlayApp><PlansPage /></NoPaymentsInPlayApp>} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/refund" element={<NoPaymentsInPlayApp><RefundPage /></NoPaymentsInPlayApp>} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/delete-account" element={<DeleteAccountPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/guardian-consent" element={<GuardianConsentPage />} />

      {/* Onboarding — logged in but NOT yet onboarded */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute requireOnboarding={false}>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      {/* Starting Performance Profile — shown right after onboarding completes */}
      <Route
        path="/starting-profile"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <StartingProfilePage />
          </ProtectedRoute>
        }
      />
      {/* Performance Check-in — returning-user profile update flow. Reuses
          the completed profile, never re-triggers onboarding. */}
      <Route
        path="/starting-profile/check-in"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <PerformanceCheckinPage />
          </ProtectedRoute>
        }
      />
      {/* Retired (PR 3): the old AI "mental game profile" is replaced by the
          Starting Performance Profile. Old links and bookmarks redirect. */}
      <Route
        path="/mental-game-profile"
        element={<Navigate to="/starting-profile" replace state={{ entryMode: 'saved-profile' }} />}
      />

      {/* App — logged in AND onboarded — include BottomNav */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <Dashboard />
            <BottomNav />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coaching"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ChatPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />
      <Route path="/checkin" element={<Navigate to="/mental-fitness" replace />} />
      {/* Retired athlete-facing library/progress surfaces. The Mental Playbook
          page is gone — Home, Train, Coach and Profile are the four
          destinations now — and Progress was already only a redirect into it.
          Both land on Home so old links and bookmarks never 404. `replace`
          keeps them out of the history stack, so Back from Home goes wherever
          the athlete actually came from instead of bouncing through the
          redirect again.

          Nothing on the server changed: GET /api/playbook, prescription
          outcomes, saved cues, Focus Cards, ToolReports, Mind Journal entries
          and legacy Debrief rows are all untouched. */}
      <Route path="/playbook" element={<Navigate to="/dashboard" replace />} />
      <Route path="/progress" element={<Navigate to="/dashboard" replace />} />
      <Route
        path="/account"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <AccountPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />
      <Route
        path="/account/profile"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <AccountPage view="profile" />
            <BottomNav />
          </ProtectedRoute>
        }
      />

      {/* Before You Play + Bounce Back removed — retired for MVP, redirect to Train */}
      <Route path="/bounce-back" element={<Navigate to="/tools" replace />} />
      <Route path="/before-you-play" element={<Navigate to="/tools" replace />} />
      {/* Standalone Breathing tool folded into Pressure Reset (Body Reset) — redirect to keep old links/bookmarks alive */}
      <Route path="/breathing" element={<Navigate to="/body-reset" replace />} />
      <Route
        path="/ritual"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <RitualPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />
      {/* Match & Practice Reflection retired as an athlete entry point
          (PR 2 cutover) — reflection is the Mind Journal now. Old links keep
          working: a prescribed reflection carries its prescriptionId into
          the reflection flow, everything else lands on the journal. */}
      <Route path="/debrief" element={<DebriefRedirect />} />
      {/* Games hub folded into Train — redirect to keep old links/bookmarks alive */}
      <Route path="/games" element={<Navigate to="/tools" replace />} />
      {/* Mental Reps games — full screen, no BottomNav */}
      <Route
        path="/games/focus-lock"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <FocusLockGame />
          </ProtectedRoute>
        }
      />
      <Route
        path="/games/reset-rally"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ResetRallyGame />
          </ProtectedRoute>
        }
      />
      {/* Mind Journal — score-free, replaces the old scored Mental Fitness
          check-in. Every screen is full screen, no BottomNav.

          Literal segments and /saved/:id are declared before /:id so the
          detail route can never swallow /quick, /new, /new/details,
          /context, or /saved/:id. */}
      <Route
        path="/mind-journal"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <MindJournalPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mind-journal/quick"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <QuickNotePage />
          </ProtectedRoute>
        }
      />
      {/* Unified reflection (PR 1). The previous two-page guided flow is
          still routed at /mind-journal/new/details for any in-flight deep
          link; it redirects to this wizard when opened without step-1 state.
          PR 2 removes it. */}
      <Route
        path="/mind-journal/new"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ReflectionWizard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mind-journal/new/details"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <GuidedReflectionDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mind-journal/context"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ArjunContextPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mind-journal/saved/:id"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ReflectionSavedPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mind-journal/:id"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ReflectionDetailPage />
          </ProtectedRoute>
        }
      />
      {/* Old bookmarked Mental Fitness link — redirect to the new score-free
          experience for compatibility. The legacy server endpoint and data
          are untouched; this route just stops opening the old scored UI. */}
      <Route path="/mental-fitness" element={<Navigate to="/mind-journal" replace />} />

      {/* Payment flows — no BottomNav */}
      <Route
        path="/pricing"
        element={
          <NoPaymentsInPlayApp><ProtectedRoute requireOnboarding={true}>
            <PricingPage />
          </ProtectedRoute></NoPaymentsInPlayApp>
        }
      />
      <Route
        path="/payment-success"
        element={
          <NoPaymentsInPlayApp><ProtectedRoute requireOnboarding={true}>
            <PaymentSuccessPage />
          </ProtectedRoute></NoPaymentsInPlayApp>
        }
      />

      <Route
        path="/train"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <TrainPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />

      {/* Tools tab — the practices to repeat on your own (Nov 2026) */}
      <Route
        path="/tools"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ToolsPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />

      <Route
        path="/visualization"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <VisualizationPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/self-talk"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <SelfTalkPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/skills/focus-self-talk"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <FocusSelfTalkSkillPath />
          </ProtectedRoute>
        }
      />

      <Route
        path="/skills/pressure-reset"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <PressureResetSkillPath />
          </ProtectedRoute>
        }
      />

      {/* Daily Mental Rep — full screen, no BottomNav */}
      <Route
        path="/mental-rep"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <MentalRepPage />
          </ProtectedRoute>
        }
      />

      {/* My practice — plain look-back (reached from Train). */}
      <Route
        path="/my-practice"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <MyPracticePage />
            <BottomNav />
          </ProtectedRoute>
        }
      />
      {/* Learning path (docs/PATH-STRATEGY.md) — full-screen flows, no bottom nav */}
      <Route
        path="/path/:chapterKey"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <PathProGate><PathChapterPage /></PathProGate>
          </ProtectedRoute>
        }
      />
      <Route
        path="/path/unlocked/:chapterKey"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <PathUnlockedPage />
          </ProtectedRoute>
        }
      />
      {/* First run after the short onboarding: next match → Mind Challenge */}
      <Route
        path="/welcome"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <WelcomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mind-challenge"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <MindChallengePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/path/:chapterKey/learn"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <PathProGate><PathLessonPage /></PathProGate>
          </ProtectedRoute>
        }
      />
      <Route
        path="/path/:chapterKey/reflect"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <PathProGate><PathReflectPage /></PathProGate>
          </ProtectedRoute>
        }
      />

      {/* Weekly Reviews — weekly coaching summaries, outside the live chat
          stream. Reached from the Chat header; back goes to Coach. */}
      <Route
        path="/weekly-reviews"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <WeeklyReviewsPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />

      <Route
        path="/focus-deck"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <FocusDeckPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />

      <Route
        path="/body-reset"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <BodyResetPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/body-reset/history"
        element={
          <ProtectedRoute requireOnboarding={true}>
            <ResetHistoryPage />
            <BottomNav />
          </ProtectedRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}

export default App;
