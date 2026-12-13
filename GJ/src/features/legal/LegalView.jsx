import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { LEGAL_DOCS } from './legalContent';

export function LegalView({ type, onNavigate }) {
  const doc = type === 'terms' ? LEGAL_DOCS.terms : LEGAL_DOCS.privacy;
  const otherPath = type === 'terms' ? '/privacy' : '/terms';
  const otherLabel = type === 'terms' ? 'Privacy Policy' : 'Terms of Service';

  const handleLinkClick = (e, path) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="gj-backdrop min-h-screen w-full flex flex-col">
      <header className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-2 flex items-center justify-between">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5C5852] hover:text-[#0A0A0A] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to G&amp;J</span>
        </a>
        <a
          href={otherPath}
          onClick={(e) => handleLinkClick(e, otherPath)}
          className="text-xs sm:text-sm font-medium text-[#5C5852] hover:text-[#0A0A0A] underline underline-offset-4 transition"
        >
          {otherLabel}
        </a>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6">
        <article className="bg-white rounded-3xl border border-black/10 shadow-sm p-6 sm:p-10 space-y-6">
          <div className="border-b border-black/10 pb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5852]">
              G&amp;J Legal
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] mt-1">
              {doc.title}
            </h1>
            <p className="text-xs text-[#5C5852] mt-2">
              Effective Date: {doc.effectiveDate} · Service URL:{' '}
              <a
                href={doc.serviceUrl}
                className="underline underline-offset-2 hover:text-[#0A0A0A]"
              >
                {doc.serviceUrl}
              </a>
            </p>
          </div>

          <p className="text-sm text-[#3F3C38] leading-relaxed">{doc.intro}</p>

          <div className="space-y-5">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h2 className="text-base font-semibold text-[#0A0A0A]">
                  {section.heading}
                </h2>
                {section.body.map((paragraph, idx) => (
                  <p key={idx} className="text-sm text-[#3F3C38] leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </main>

      <footer className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 text-xs text-[#5C5852] flex flex-wrap items-center justify-between gap-3">
        <span>© {new Date().getFullYear()} G&amp;J</span>
        <div className="flex items-center gap-4">
          <a
            href="/privacy"
            onClick={(e) => handleLinkClick(e, '/privacy')}
            className="hover:text-[#0A0A0A] underline underline-offset-4"
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            onClick={(e) => handleLinkClick(e, '/terms')}
            className="hover:text-[#0A0A0A] underline underline-offset-4"
          >
            Terms of Service
          </a>
        </div>
      </footer>
    </div>
  );
}
