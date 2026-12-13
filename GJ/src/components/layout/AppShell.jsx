/* Provides the responsive outer frame, subtle toast banner, and flow-step quick switcher (Login, Sign Up, Space, Profile, App) so you can inspect every screen easily during development */

import React from 'react';
import { useSpace } from '../../context/SpaceContext';
import { LiquidGlassNav } from './LiquidGlassNav';

const SHOW_DEV_FLOW = import.meta.env.DEV && import.meta.env.VITE_HIDE_DEV_FLOW !== 'true';

const FLOW_STEPS = [
  { id: 'signup', label: '1. Sign Up' },
  { id: 'login', label: '2. Login' },
  { id: 'space', label: '3. Space' },
  { id: 'profile', label: '4. Profile' },
  { id: 'app', label: '5. App' },
];

function FlowSwitcher({ currentStep, onSelect }) {
  if (!SHOW_DEV_FLOW) return null;
  return (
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
            onClick={() => onSelect(step.id)}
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
  );
}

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
            {/* Top-Right Flow Capsule (dev only) */}
            {SHOW_DEV_FLOW ? (
              <div className="flex justify-end mb-2">
                <FlowSwitcher currentStep={currentStep} onSelect={handleStepSelect} />
              </div>
            ) : null}

            {children}
          </main>
        </div>
      ) : (
        <main className="flex-1 min-w-0 px-4 py-6 sm:py-10 flex flex-col items-center justify-center gap-6">
          <FlowSwitcher currentStep={currentStep} onSelect={handleStepSelect} />
          <div className="w-full max-w-md">{children}</div>
        </main>
      )}

      <footer className="w-full px-4 sm:px-8 py-4 text-[11px] text-[#5C5852] flex flex-wrap items-center justify-center sm:justify-between gap-3 border-t border-black/5">
        <span>© {new Date().getFullYear()} G&amp;J</span>
        <div className="flex items-center gap-4">
          <a href="/privacy" className="hover:text-[#0A0A0A] underline underline-offset-4">
            Privacy Policy
          </a>
          <a href="/terms" className="hover:text-[#0A0A0A] underline underline-offset-4">
            Terms of Service
          </a>
        </div>
      </footer>
    </div>
  );
}