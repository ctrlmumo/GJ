import React from 'react';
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

  return (
    <div className="bg-white rounded-3xl border border-black/10 p-6">
      <h1 className="text-2xl font-bold text-[#0A0A0A] capitalize">{activeTab}</h1>
      <p className="text-sm text-[#5C5852] mt-1">
        Next up: Bookmark folders &amp; ideas.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <SpaceProvider>
      <AppShell>
        <CurrentStage />
      </AppShell>
    </SpaceProvider>
  );
}