/* Provides the responsive outer frame, subtle toast banner, and flow-step quick switcher (Login, Sign Up, Space, Profile, App) so you can inspect every screen easily during development */

import React from 'react';
import { useSpace } from '../../context/SpaceContext';
import { LiquidGlassNav } from './LiquidGlassNav';

const FLOW_STEPS = [
  { id: 'signup', label: '1. Sign Up' },
  { id: 'login', label: '2. Login' },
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
      {toast ? (
        <div className="fixed top-16 right-6 z-50 bg-[#0A0A0A] text-white text-xs font-medium px-3.5 py-2 rounded-full shadow-lg">
          {toast}
        </div>
      ) : null}

      {loading ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="gj-liquid-glass px-5 py-3 rounded-2xl text-sm font-medium text-[#0A0A0A]">
            Loading G&amp;J space...
          </div>
        </div>
      ) : currentStep === 'app' ? (
        <div className="flex-1 flex min-w-0">
          <LiquidGlassNav />
          <main className="flex-1 min-w-0 px-4 sm:px-8 pt-4 pb-24 md:pb-10 max-w-5xl w-full">
            {/* Top-Right Flow Capsule */}
            <div className="flex justify-end mb-2">
              <div className="gj-liquid-glass rounded-full px-3 py-1.5 flex items-center gap-1 overflow-x-auto max-w-full">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5852] px-2">
                  Flow
                </span>
                {FLOW_STEPS.map((step) => {
                  const active = currentStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleStepSelect(step.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-[#0A0A0A] text-white'
                          : 'text-[#5C5852] hover:text-[#0A0A0A]'
                      }`}
                    >
                      {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {children}
          </main>
        </div>
      ) : (
        <main className="flex-1 min-w-0 px-4 py-6 sm:py-10 flex flex-col items-center justify-center gap-6">
          <div className="gj-liquid-glass rounded-full px-3 py-1.5 flex items-center gap-1 overflow-x-auto max-w-full">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5852] px-2">
              Flow
            </span>
            {FLOW_STEPS.map((step) => {
              const active = currentStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleStepSelect(step.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#0A0A0A] text-white'
                      : 'text-[#5C5852] hover:text-[#0A0A0A]'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </div>
          <div className="w-full max-w-md">{children}</div>
        </main>
      )}
    </div>
  );
}