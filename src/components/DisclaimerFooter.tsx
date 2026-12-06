import { AlertTriangle, ShieldAlert, Volume2 } from 'lucide-react';
import type { LanguageCode } from '../types';
import { UI_STRINGS } from '../lib/i18n';

export function UnverifiedBanner({
  lang,
  buildMode,
}: {
  lang: LanguageCode;
  buildMode: 'debug' | 'release';
}) {
  if (buildMode !== 'debug') return null;
  const t = UI_STRINGS[lang];
  return (
    <div
      role="status"
      aria-label={t.unverifiedBanner}
      className="w-full bg-red-800 text-white px-4 py-3 border-b border-red-950"
    >
      <div className="max-w-5xl mx-auto flex items-center gap-3 text-[18px] font-semibold">
        <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
        <span>{t.unverifiedBanner}</span>
      </div>
    </div>
  );
}

export function DisclaimerFooter({
  lang,
  onSpeakDisclaimer,
}: {
  lang: LanguageCode;
  onSpeakDisclaimer?: () => void;
}) {
  const t = UI_STRINGS[lang];
  return (
    <footer
      role="contentinfo"
      className="mt-8 border border-slate-300 bg-slate-100 rounded-2xl p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-7 h-7 text-slate-900 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[20px] leading-snug font-semibold text-slate-900">
            {t.disclaimer}
          </p>
        </div>
        {onSpeakDisclaimer && (
          <button
            type="button"
            onClick={onSpeakDisclaimer}
            aria-label={t.listenDisclaimer}
            className="min-h-[56px] px-5 py-3 rounded-xl border border-slate-900 bg-white text-slate-900 text-[18px] font-semibold inline-flex items-center justify-center gap-2.5 hover:bg-slate-200 transition-colors shrink-0 whitespace-nowrap"
          >
            <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.listenDisclaimer}</span>
          </button>
        )}
      </div>
    </footer>
  );
}
