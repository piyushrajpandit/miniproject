import { BookOpen, X } from 'lucide-react';
import type { LanguageCode, SourceRecord } from '../types';
import { UI_STRINGS } from '../lib/i18n';

interface SourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceIds: string[];
  allSources: SourceRecord[];
  lang: LanguageCode;
}

export function SourceModal({
  isOpen,
  onClose,
  sourceIds,
  allSources,
  lang,
}: SourceModalProps) {
  if (!isOpen) return null;
  const t = UI_STRINGS[lang];
  const matchedSources = allSources.filter((s) => sourceIds.includes(s.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-6"
    >
      <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-slate-300 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-teal-800 shrink-0" aria-hidden="true" />
            <h2 id="source-modal-title" className="text-[24px] font-bold text-slate-900">
              {t.sourcesTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[56px] px-5 py-3 rounded-xl border border-slate-300 bg-slate-100 text-slate-900 text-[20px] font-semibold inline-flex items-center gap-2 hover:bg-slate-200 transition-colors"
          >
            <X className="w-6 h-6" aria-hidden="true" />
            <span>{t.close}</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {matchedSources.map((src) => (
            <div
              key={src.id}
              className="p-5 rounded-2xl border border-slate-300 bg-slate-50 space-y-2"
            >
              <div className="text-[18px] font-mono font-semibold text-teal-900">
                {src.id} · {src.section}
              </div>
              <h3 className="text-[22px] font-bold text-slate-900">{src.title}</h3>
              <p className="text-[20px] text-slate-800">
                {src.publisher} · Accessed {src.accessed_on}
              </p>
              <p className="text-[18px] text-slate-700 break-all font-mono">{src.url}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
