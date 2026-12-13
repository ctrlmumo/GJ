import React, { useCallback, useEffect, useState } from 'react';
import { SpaceProvider, useSpace } from './context/SpaceContext';
import { AppShell } from './components/layout/AppShell';
import { LoginView } from './features/auth/LoginView';
import { SignUpView } from './features/auth/SignUpView';
import { SpacePairingView } from './features/auth/SpacePairingView';
import { ProfileSetupView } from './features/auth/ProfileSetupView';
import { HomeView } from './features/home/HomeView';
import { CalendarView } from './features/calendar/CalendarView';
import { DayScheduleView } from './features/calendar/DayScheduleView';
import { CountdownsView } from './features/countdowns/CountdownsView';
import { BookmarksView } from './features/bookmarks/BookmarksView';
import { LegalView } from './features/legal/LegalView';

function CurrentStage() {
  const { session, activeTab, calendarSubView } = useSpace();
  const step = session?.onboardingStep || 'app';

  if (step === 'login') return <LoginView />;
  if (step === 'signup') return <SignUpView />;
  if (step === 'space') return <SpacePairingView />;
  if (step === 'profile') return <ProfileSetupView />;

  if (activeTab === 'home') return <HomeView />;
  if (activeTab === 'calendar') {
    return calendarSubView === 'day' ? <DayScheduleView /> : <CalendarView />;
  }
  if (activeTab === 'countdowns') return <CountdownsView />;
  return <BookmarksView />;
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setPathname(path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (pathname === '/privacy' || pathname === '/privacy/') {
    return <LegalView type="privacy" onNavigate={navigate} />;
  }

  if (pathname === '/terms' || pathname === '/terms/') {
    return <LegalView type="terms" onNavigate={navigate} />;
  }

  return (
    <SpaceProvider>
      <AppShell>
        <CurrentStage />
      </AppShell>
    </SpaceProvider>
  );
}
