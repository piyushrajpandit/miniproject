import { Camera, Languages, Pill } from 'lucide-react';
import type { LanguageCode } from '../types';
import { UI_STRINGS } from '../lib/i18n';
import { DisclaimerFooter } from './DisclaimerFooter';

interface HomeViewProps {
  lang: LanguageCode;
  savedCount: number;
  onOpenScan: () => void;
  onOpenMyMedicines: () => void;
  onOpenLanguage: () => void;
  onSpeakDisclaimer: () => void;
}

export function HomeView({
  lang,
  savedCount,
  onOpenScan,
  onOpenMyMedicines,
  onOpenLanguage,
  onSpeakDisclaimer,
}: HomeViewProps) {
  const t = UI_STRINGS[lang];

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h1 className="text-[36px] sm:text-[42px] font-extrabold tracking-tight text-slate-900 leading-tight">
              {t.appName}
            </h1>
            <p className="text-[22px] leading-relaxed text-slate-800">
              {lang === 'kn'
                ? 'ಮುದ್ರಿತ ಔಷಧಿ ಪಟ್ಟಿಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟ ಧ್ವನಿ ಮಾಹಿತಿ ಪಡೆಯಿರಿ.'
                : 'Scan printed medicine strips to hear clear, verified guidance in English and Kannada.'}
            </p>
          </div>

          <div className="border border-slate-300 bg-white rounded-2xl p-6 space-y-3">
            <p className="text-[20px] font-semibold text-slate-900">
              {lang === 'kn' ? 'ನಿಮ್ಮ ಗೌಪ್ಯತೆ ಸುರಕ್ಷಿತವಾಗಿದೆ' : 'On-Device Privacy'}
            </p>
            <p className="text-[20px] leading-relaxed text-slate-700">
              {lang === 'kn'
                ? 'ಫೋಟೋಗಳು ಮತ್ತು ನಿಮ್ಮ ಔಷಧಿ ಪಟ್ಟಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತವೆ. ಯಾವುದೇ ಖಾತೆ ಅಗತ್ಯವಿಲ್ಲ.'
                : 'Strip photos and your personal medicine list stay on your device. No login or personal details required.'}
            </p>
          </div>
        </section>

        {/* Home has strictly 3 big primary buttons: Scan, My Medicines, Language */}
        <section
          aria-label="Primary actions"
          className="lg:col-span-7 flex flex-col gap-5"
        >
          <button
            type="button"
            onClick={onOpenScan}
            aria-label={`${t.homeScan}. ${t.homeScanSub}`}
            className="w-full min-h-[104px] p-6 rounded-2xl bg-teal-800 hover:bg-teal-900 active:scale-[0.99] text-white text-left flex items-center gap-5 transition-all"
          >
            <div className="w-16 h-16 rounded-xl bg-teal-950/40 flex items-center justify-center shrink-0">
              <Camera className="w-9 h-9 text-white" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-[26px] font-bold leading-tight">{t.homeScan}</div>
              <div className="text-[20px] text-teal-50 leading-snug">{t.homeScanSub}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenMyMedicines}
            aria-label={`${t.homeMyMedicines} (${savedCount}). ${t.homeMyMedicinesSub}`}
            className="w-full min-h-[104px] p-6 rounded-2xl bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-900 border-2 border-slate-900 text-left flex items-center gap-5 transition-all"
          >
            <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-center shrink-0">
              <Pill className="w-9 h-9 text-slate-900" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-[26px] font-bold leading-tight tabular-nums">
                {t.homeMyMedicines} · {savedCount}
              </div>
              <div className="text-[20px] text-slate-700 leading-snug">{t.homeMyMedicinesSub}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenLanguage}
            aria-label={`${t.homeLanguage}. ${t.homeLanguageSub}`}
            className="w-full min-h-[104px] p-6 rounded-2xl bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-900 border-2 border-slate-400 text-left flex items-center gap-5 transition-all"
          >
            <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-center shrink-0">
              <Languages className="w-9 h-9 text-slate-900" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-[26px] font-bold leading-tight">{t.homeLanguage}</div>
              <div className="text-[20px] text-slate-700 leading-snug">{t.homeLanguageSub}</div>
            </div>
          </button>
        </section>
      </div>

      <DisclaimerFooter lang={lang} onSpeakDisclaimer={onSpeakDisclaimer} />
    </main>
  );
}
