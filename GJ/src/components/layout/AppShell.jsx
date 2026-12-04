/* Provides the responsive outer frame, subtle toast banner, and flow-step quick switcher (Login, Sign Up, Space, Profile, App) so you can inspect every screen easily during development */

import React from 'react';
import { useSpace } from '../../context/SpaceContext';
import { LiquidGlassNav } from './LiquidGlassNav';

const FLOW_STEPS = [
  { id: 'login', label: '1. Login' },
  { id: 'signup', label: '2. Sign Up' },
  { id: 'space', label: '3. Space' },
  { id: 'profile', label: '4. Profile' },
  { id: 'app', label: '5. App' },
];

export function AppShell({ children }) {
  const { session, setSession, toast, loading } = useSpace();
  const currentStep = session?.onboardingStep || 'app';

  const handleStepSelect = (step) => {
    if (!session) return;
    setSession({
      ...session,
      isAuthenticated: step !== 'login' && step !== 'signup',
      onboardingStep: step,
    });
  };

  return (
    <div className="gj-backdrop min-h-screen w-full overflow-x-hidden flex flex-col">
      {/* Top Dev/Preview Flow Strip */}
      <header className="w-full px-3 sm:px-6 pt-3 pb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-tight text-[#0A0A0A]/70 shrink-0">
          G&amp;J V1
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {FLOW_STEPS.map((step) => {
            const active = currentStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleStepSelect(step.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-[#0A0A0A] text-white'
                    : 'bg-white/75 text-[#0A0A0A] border border-black/10 hover:bg-white'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast Feedback */}
      {toast ? (
        <div className="fixed top-12 right-4 z-50 bg-[#0A0A0A] text-white text-xs font-medium px-3.5 py-2 rounded-full shadow-lg">
          {toast}
        </div>
      ) : null}

      {/* Main Content Frame */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="gj-liquid-glass px-5 py-3 rounded-2xl text-sm font-medium text-[#0A0A0A]">
            Loading G&amp;J space...
          </div>
        </div>
      ) : currentStep === 'app' ? (
        <div className="flex-1 flex min-w-0">
          <LiquidGlassNav />
          <main className="flex-1 min-w-0 px-3.5 sm:px-6 lg:px-8 pt-3 pb-24 md:pb-10 max-w-5xl w-full mx-auto">
            {children}
          </main>
        </div>
      ) : (
        <main className="flex-1 min-w-0 px-4 py-6 sm:py-10 flex items-center justify-center">
          <div className="w-full max-w-md">{children}</div>
        </main>
      )}
    </div>
  );
}