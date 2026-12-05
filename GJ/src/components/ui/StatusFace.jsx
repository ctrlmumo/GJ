import React from 'react';

export function StatusFace({ status = 'free', pngUrl = '', size = 'md' }) {
  const dims =
    size === 'lg'
      ? 'w-20 h-20 sm:w-24 sm:h-24'
      : size === 'sm'
      ? 'w-11 h-11'
      : 'w-14 h-14';

  if (pngUrl) {
    return (
      <div className={`${dims} rounded-2xl overflow-hidden border border-black/10 bg-[#FAF8F5] shrink-0`}>
        <img src={pngUrl} alt={status} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-2xl bg-[#FAF8F5] border border-black/8 flex items-center justify-center shrink-0 text-[#0A0A0A]`}
    >
      <svg viewBox="0 0 64 64" className="w-3/4 h-3/4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="32" cy="32" r="24" fill="#FFFFFF" />
        {status === 'asleep' ? (
          <>
            <path d="M22 28c2 2 4 2 6 0" />
            <path d="M36 28c2 2 4 2 6 0" />
            <path d="M28 39c2.5 1.5 5.5 1.5 8 0" />
          </>
        ) : status === 'busy' || status === 'in_a_meeting' ? (
          <>
            <circle cx="24" cy="27" r="1.8" fill="currentColor" stroke="none" />
            <circle cx="40" cy="27" r="1.8" fill="currentColor" stroke="none" />
            <line x1="25" y1="39" x2="39" y2="39" />
          </>
        ) : status === 'needs_a_call_now' ? (
          <>
            <circle cx="24" cy="26" r="2" fill="currentColor" stroke="none" />
            <circle cx="40" cy="26" r="2" fill="currentColor" stroke="none" />
            <circle cx="32" cy="39" r="3.5" />
          </>
        ) : (
          <>
            <circle cx="24" cy="27" r="1.8" fill="currentColor" stroke="none" />
            <circle cx="40" cy="27" r="1.8" fill="currentColor" stroke="none" />
            <path d="M25 36.5c2 3.5 12 3.5 14 0" />
          </>
        )}
      </svg>
    </div>
  );
}