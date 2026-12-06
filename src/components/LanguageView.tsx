import { ArrowLeft, Check, Languages, Volume2 } from 'lucide-react';
import type { LanguageCode } from '../types';
import { LANGUAGE_REGISTRY, UI_STRINGS } from '../lib/i18n';
import { ttsService } from '../lib/tts';
import { DisclaimerFooter } from './DisclaimerFooter';

interface LanguageViewProps {
  lang: LanguageCode;
  speechRate: number;
  onChangeLanguage: (next: LanguageCode) => void;
  onChangeSpeechRate: (rate: number) => void;
  onBack: () => void;
}

export function LanguageView({
  lang,
  speechRate,
  onChangeLanguage,
  onChangeSpeechRate,
  onBack,
}: LanguageViewProps) {
  const t = UI_STRINGS[lang];
  const rates = [
    { value: 0.75, label: t.rateSlow },
    { value: 0.9, label: t.rateCalm },
    { value: 1.0, label: t.rateNormal },
    { value: 1.15, label: t.rateFast },
  ];

  const handleTestVoice = () => {
    ttsService.speak(UI_STRINGS[lang].disclaimer, lang, speechRate);
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.backHome}
          className="min-h-[56px] px-5 py-3 rounded-xl border-2 border-slate-900 bg-white text-slate-900 text-[20px] font-bold inline-flex items-center gap-2 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" aria-hidden="true" />
          <span>{t.backHome}</span>
        </button>
        <h1 className="text-[28px] sm:text-[32px] font-extrabold text-slate-900">
          {t.languageTitle}
        </h1>
      </div>

      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <Languages className="w-7 h-7 text-teal-800 shrink-0" aria-hidden="true" />
          <h2 className="text-[24px] font-bold text-slate-900">{t.chooseLanguage}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.values(LANGUAGE_REGISTRY)
            .filter((item) => item.enabled)
            .map((item) => {
              const selected = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeLanguage(item.code)}
                  aria-pressed={selected}
                  aria-label={`${item.nativeLabel} (${item.label})`}
                  className={`min-h-[76px] p-5 rounded-2xl border-2 text-left flex items-center justify-between gap-4 transition-colors ${
                    selected
                      ? 'bg-teal-800 border-teal-900 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <div>
                    <div className="text-[24px] font-bold">{item.nativeLabel}</div>
                    <div className={`text-[18px] ${selected ? 'text-teal-50' : 'text-slate-700'}`}>
                      {item.label}
                    </div>
                  </div>
                  {selected && <Check className="w-7 h-7 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
        </div>
      </section>

      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5">
        <h2 className="text-[24px] font-bold text-slate-900">{t.speechRateTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {rates.map((r) => {
            const active = Math.abs(speechRate - r.value) < 0.01;
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => onChangeSpeechRate(r.value)}
                aria-pressed={active}
                className={`min-h-[60px] px-5 py-4 rounded-xl border-2 text-[20px] font-bold flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>{r.label}</span>
                {active && <Check className="w-6 h-6 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleTestVoice}
          aria-label={t.testVoice}
          className="w-full min-h-[64px] px-6 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3 transition-colors"
        >
          <Volume2 className="w-7 h-7 shrink-0" aria-hidden="true" />
          <span>{t.testVoice}</span>
        </button>
      </section>

      <DisclaimerFooter lang={lang} onSpeakDisclaimer={handleTestVoice} />
    </main>
  );
}
