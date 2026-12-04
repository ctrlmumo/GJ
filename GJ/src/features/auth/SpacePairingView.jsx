/* Handles creating & sharing invite code */

import React, { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { authService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

export function SpacePairingView() {
  const { session, setSession, notify } = useSpace();
  const [inviteInput, setInviteInput] = useState('');
  const [copied, setCopied] = useState(false);

  const spaceCode = session?.space?.code || 'GJ-8429';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(spaceCode);
      setCopied(true);
      notify('Invite code copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify(`Code: ${spaceCode}`);
    }
  };

  const handleContinueCreated = async () => {
    const next = await authService.setOnboardingStep('profile');
    setSession(next);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    const next = await authService.joinSpace(inviteInput);
    setSession(next);
    notify('Connected to partner space');
  };

  return (
    <div className="space-y-4 w-full max-w-[440px] mx-auto">
      <div className="bg-white rounded-3xl border border-black/10 shadow-sm p-6 sm:p-7">
        <h2 className="text-2xl font-bold text-[#0A0A0A]">Create a space</h2>
        <p className="text-xs text-[#5C5852] mt-1">
          Share this code with your partner. A space holds exactly two people.
        </p>

        <div className="mt-4 py-4 px-4 rounded-2xl border border-dashed border-black/25 bg-[#FAF8F5] text-center">
          <span className="text-xl sm:text-2xl font-bold tracking-[0.2em] text-[#0A0A0A]">
            {spaceCode}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="py-3 px-3 rounded-2xl border border-black/15 bg-white hover:bg-[#F3EFE9] text-xs sm:text-sm font-medium text-[#0A0A0A] flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleContinueCreated}
            className="py-3 px-3 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Continue</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-[#5C5852] px-2">
        <div className="h-px flex-1 bg-black/10" />
        <span>or</span>
        <div className="h-px flex-1 bg-black/10" />
      </div>

      <form
        onSubmit={handleJoin}
        className="bg-white rounded-3xl border border-black/10 shadow-sm p-6 sm:p-7 space-y-3.5"
      >
        <div>
          <h3 className="text-lg font-bold text-[#0A0A0A]">Join with a code</h3>
          <p className="text-xs text-[#5C5852] mt-0.5">
            Enter the code your partner shared with you.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5C5852] mb-1">
            Invite code
          </label>
          <input
            type="text"
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
            placeholder="GJ-XXXX"
            className="w-full px-4 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm font-medium tracking-wider uppercase text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm font-medium transition cursor-pointer"
        >
          Join space
        </button>
      </form>
    </div>
  );
}