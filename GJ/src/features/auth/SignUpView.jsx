/* Sign-up page */

import React, { useState } from 'react';
import { authService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

export function SignUpView() {
  const { setSession, notify } = useSpace();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const next = await authService.signUpWithEmail({ email, name });
      if (next?.sent) {
        setSentTo(next.email || email.trim());
        notify(`Verification link sent to ${next.email || email.trim()}`);
      } else {
        setSession(next);
        notify('Account created — set up your space');
      }
    } catch (err) {
      notify(err?.message || 'Could not sign up');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setSubmitting(true);
    try {
      const next = await authService.continueWithGoogle('signup');
      if (next?.redirecting) return;
      setSession(next);
      notify('Signed up with Google');
    } catch (err) {
      notify(err?.message || 'Could not sign up with Google');
    } finally {
      setSubmitting(false);
    }
  };

  const switchToLogin = async () => {
    const next = await authService.setOnboardingStep('login');
    setSession(next);
  };

  return (
    <div className="bg-white rounded-3xl border border-black/10 shadow-sm p-6 sm:p-8 w-full max-w-[420px] mx-auto">
      <div className="mb-7 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#0A0A0A]">Create your space</h1>
        <p className="text-sm text-[#5C5852] mt-1">
          Just the two of you.
        </p>
      </div>

      <button
        type="button"
        onClick={handleGoogleSignUp}
        disabled={submitting}
        className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-[#F3EFE9] text-[#0A0A0A] border border-black/15 text-sm sm:text-base font-medium flex items-center justify-center gap-2.5 transition cursor-pointer"
      >
        <span className="font-bold text-base">G</span>
        <span>Sign up with Google</span>
      </button>

      <div className="my-5 flex items-center gap-3 text-xs text-[#5C5852]">
        <div className="h-px flex-1 bg-black/10" />
        <span>or</span>
        <div className="h-px flex-1 bg-black/10" />
      </div>

      <form onSubmit={handleSignUp} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
            First name or initial
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. G"
            className="w-full px-4 py-3.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] placeholder:text-[#5C5852]/60 focus:outline-none focus:border-[#0A0A0A]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-4 py-3.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] placeholder:text-[#5C5852]/60 focus:outline-none focus:border-[#0A0A0A]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm sm:text-base font-medium transition cursor-pointer"
        >
          Continue with email
        </button>

        {sentTo ? (
          <p className="text-xs text-center text-[#5C5852]">
            Check {sentTo} for your confirmation link.
          </p>
        ) : null}
      </form>

      <p className="mt-6 pt-5 border-t border-black/10 text-xs text-center text-[#5C5852]">
        Already have a space?{' '}
        <button
          type="button"
          onClick={switchToLogin}
          className="font-semibold text-[#0A0A0A] underline underline-offset-4 cursor-pointer"
        >
          Log in
        </button>
      </p>

      <p className="mt-4 text-[11px] text-center text-[#5C5852]">
        By creating an account, you agree to our{' '}
        <a href="/terms" className="underline underline-offset-2 hover:text-[#0A0A0A]">
          Terms of Service
        </a>{' '}
        and{' '}
        <a href="/privacy" className="underline underline-offset-2 hover:text-[#0A0A0A]">
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}