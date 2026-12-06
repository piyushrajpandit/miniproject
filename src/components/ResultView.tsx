import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import type {
  DetectedInteraction,
  ExplainResponse,
  InteractionRecord,
  LanguageCode,
  MedicineRecord,
  SourceRecord,
} from '../types';
import { UI_STRINGS } from '../lib/i18n';
import { fetchExplainWithFallback } from '../lib/explainClient';
import { findNewInteractionsForCandidate } from '../lib/interactions';
import { ttsService, type TtsStatus } from '../lib/tts';
import { DisclaimerFooter } from './DisclaimerFooter';
import { SourceModal } from './SourceModal';

interface ResultViewProps {
  medicine: MedicineRecord;
  lang: LanguageCode;
  speechRate: number;
  allSources: SourceRecord[];
  allInteractions: InteractionRecord[];
  savedMedicines: MedicineRecord[];
  onAddToMyMedicines: (medicine: MedicineRecord) => void;
  onOpenMyMedicines: () => void;
  onBack: () => void;
  onSpeakDisclaimer: () => void;
}

export function ResultView({
  medicine,
  lang,
  speechRate,
  allSources,
  allInteractions,
  savedMedicines,
  onAddToMyMedicines,
  onOpenMyMedicines,
  onBack,
  onSpeakDisclaimer,
}: ResultViewProps) {
  const t = UI_STRINGS[lang];
  const [explain, setExplain] = useState<ExplainResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [sourceOpen, setSourceOpen] = useState<boolean>(false);
  const [ttsStatus, setTtsStatus] = useState<TtsStatus>(ttsService.getStatus());
  const [justAddedAlerts, setJustAddedAlerts] = useState<DetectedInteraction[]>([]);

  const isSaved = savedMedicines.some((m) => m.id === medicine.id);

  useEffect(() => {
    const unsub = ttsService.subscribe(setTtsStatus);
    return () => {
      unsub();
      ttsService.stop();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchExplainWithFallback(medicine, lang, 8000).then((res) => {
      if (active) {
        setExplain(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [medicine, lang]);

  const fullSpeechScript = useMemo(() => {
    if (!explain) return '';
    const brand = medicine.brand_names[0] || medicine.molecule;
    const parts = [
      `${brand}, ${medicine.molecule}, ${medicine.strength}.`,
      `${t.purpose}: ${explain.sections.purpose.map((s) => s.text).join(' ')}`,
      `${t.timing}: ${explain.sections.timing.map((s) => s.text).join(' ')}`,
      `${t.precautions}: ${explain.sections.precautions.map((s) => s.text).join(' ')}`,
      `${t.warningSigns}: ${explain.sections.warning_signs.map((s) => s.text).join(' ')}`,
      t.disclaimer,
    ];
    return parts.join(' ');
  }, [explain, medicine, t]);

  const handlePlayOrToggle = () => {
    if (!fullSpeechScript) return;
    if (ttsStatus === 'speaking') {
      ttsService.pause();
    } else if (ttsStatus === 'paused') {
      ttsService.resume();
    } else {
      ttsService.speak(fullSpeechScript, lang, speechRate);
    }
  };

  const handleReplay = () => {
    if (!fullSpeechScript) return;
    ttsService.speak(fullSpeechScript, lang, speechRate);
  };

  const handleSaveMedicine = () => {
    const newAlerts = findNewInteractionsForCandidate(
      medicine,
      savedMedicines,
      allInteractions
    );
    onAddToMyMedicines(medicine);
    setJustAddedAlerts(newAlerts);

    if (newAlerts.length > 0) {
      const alertSpeech = newAlerts
        .map((a) => {
          const sevLabel =
            a.interaction.severity === 'major' ? t.severityMajor : t.severityModerate;
          const advice =
            lang === 'kn' ? a.interaction.plain_advice_kn : a.interaction.plain_advice_en;
          return `${sevLabel}: ${advice}`;
        })
        .join(' ');
      ttsService.speak(alertSpeech, lang, speechRate);
    }
  };

  const allDisplaySourceIds = explain?.source_ids ?? medicine.source_ids;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.back}
          className="min-h-[56px] px-5 py-3 rounded-xl border-2 border-slate-900 bg-white text-slate-900 text-[20px] font-bold inline-flex items-center gap-2 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" aria-hidden="true" />
          <span>{t.back}</span>
        </button>

        <button
          type="button"
          onClick={() => setSourceOpen(true)}
          aria-label={`${t.sourcesButton} (${allDisplaySourceIds.join(', ')})`}
          className="min-h-[56px] px-5 py-3 rounded-xl border-2 border-teal-800 bg-white text-teal-900 text-[20px] font-bold inline-flex items-center gap-2 hover:bg-teal-50 transition-colors"
        >
          <BookOpen className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{t.sourcesButton}</span>
        </button>
      </div>

      {/* Medicine Header */}
      <section className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 space-y-3">
        <h1 className="text-[32px] sm:text-[38px] font-extrabold text-slate-900 leading-tight">
          {medicine.brand_names[0]}
        </h1>
        <p className="text-[22px] font-semibold text-slate-800">
          {medicine.molecule} · {medicine.strength} · {medicine.form}
        </p>
        {medicine.review_status === 'UNVERIFIED_SAMPLE' && (
          <p className="text-[18px] font-semibold text-red-900">
            {lang === 'kn'
              ? 'ಸ್ಥಿತಿ: ಪರಿಶೀಲಿಸದ ಮಾದರಿ (UNVERIFIED_SAMPLE)'
              : 'Status: UNVERIFIED_SAMPLE fixture'}
          </p>
        )}

        {/* Primary Voice Bar */}
        <div className="pt-4 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={loading || !explain}
            onClick={handlePlayOrToggle}
            aria-label={
              ttsStatus === 'speaking'
                ? t.pauseAudio
                : ttsStatus === 'paused'
                  ? t.resumeAudio
                  : t.playAudio
            }
            className="flex-1 min-h-[64px] px-6 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:bg-slate-400 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3 transition-colors"
          >
            {ttsStatus === 'speaking' ? (
              <>
                <Pause className="w-7 h-7 shrink-0" aria-hidden="true" />
                <span>{t.pauseAudio}</span>
              </>
            ) : ttsStatus === 'paused' ? (
              <>
                <Play className="w-7 h-7 shrink-0" aria-hidden="true" />
                <span>{t.resumeAudio}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-7 h-7 shrink-0" aria-hidden="true" />
                <span>{t.playAudio}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={loading || !explain}
            onClick={handleReplay}
            aria-label={t.replayAudio}
            className="min-h-[64px] px-6 py-4 rounded-xl border-2 border-slate-900 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-900 text-[20px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>{t.replayAudio}</span>
          </button>
        </div>
      </section>

      {justAddedAlerts.length > 0 && (
        <section
          role="alert"
          aria-live="assertive"
          className="space-y-4"
        >
          {justAddedAlerts.map((item) => {
            const isMajor = item.interaction.severity === 'major';
            const advice =
              lang === 'kn'
                ? item.interaction.plain_advice_kn
                : item.interaction.plain_advice_en;
            return (
              <div
                key={item.interaction.id}
                className={`p-6 rounded-2xl border-2 space-y-2 ${
                  isMajor
                    ? 'bg-red-50 border-red-800 text-red-950'
                    : 'bg-amber-50 border-amber-800 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-3 text-[22px] font-extrabold">
                  <AlertTriangle className="w-7 h-7 shrink-0" aria-hidden="true" />
                  <span>{isMajor ? t.severityMajor : t.severityModerate}</span>
                </div>
                <p className="text-[20px] font-bold">
                  {item.medicineA.brand_names[0]} ({item.medicineA.molecule}) +{' '}
                  {item.medicineB.brand_names[0]} ({item.medicineB.molecule})
                </p>
                <p className="text-[20px] leading-relaxed">{advice}</p>
                <p className="text-[17px] font-mono">
                  {t.sourcesButton}: {item.interaction.source_ids.join(', ')}
                </p>
              </div>
            );
          })}
        </section>
      )}

      {loading && (
        <div
          role="status"
          className="bg-white border border-slate-300 rounded-2xl p-8 flex items-center gap-4"
        >
          <Loader2 className="w-8 h-8 text-teal-800 animate-spin shrink-0" aria-hidden="true" />
          <span className="text-[21px] font-semibold text-slate-900">
            {t.loadingExplanation}
          </span>
        </div>
      )}

      {!loading && explain && (
        <div className="space-y-5">
          {explain.mode === 'template' && (
            <p className="text-[18px] text-slate-700 px-1">
              {explain.validation_reason?.includes('Offline')
                ? t.offlineFallbackNotice
                : t.templateModeNotice}
            </p>
          )}

          {(
            [
              { key: 'purpose', title: t.purpose, items: explain.sections.purpose },
              { key: 'timing', title: t.timing, items: explain.sections.timing },
              { key: 'precautions', title: t.precautions, items: explain.sections.precautions },
              { key: 'warning_signs', title: t.warningSigns, items: explain.sections.warning_signs },
            ] as const
          ).map((sec) => (
            <section
              key={sec.key}
              className="bg-white border border-slate-300 rounded-2xl p-6 space-y-3"
            >
              <h2 className="text-[24px] font-extrabold text-slate-900">{sec.title}</h2>
              <ul className="space-y-3">
                {sec.items.map((stmt, idx) => (
                  <li key={`${sec.key}-${idx}`} className="space-y-1">
                    <p className="text-[21px] leading-relaxed text-slate-900">{stmt.text}</p>
                    <p className="text-[16px] font-mono text-slate-600">
                      {t.sourcesButton}: {stmt.source_id}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Single Primary Bottom Action */}
      <div className="pt-2">
        {!isSaved ? (
          <button
            type="button"
            onClick={handleSaveMedicine}
            className="w-full min-h-[68px] px-6 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3 transition-colors"
          >
            <Plus className="w-7 h-7 shrink-0" aria-hidden="true" />
            <span>{t.addToList}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenMyMedicines}
            className="w-full min-h-[68px] px-6 py-4 rounded-xl border-2 border-teal-800 bg-teal-50 hover:bg-teal-100 text-teal-950 text-[22px] font-bold inline-flex items-center justify-center gap-3 transition-colors"
          >
            <Check className="w-7 h-7 shrink-0" aria-hidden="true" />
            <span>
              {t.alreadySaved} · {t.viewMyMedicines}
            </span>
          </button>
        )}
      </div>

      <DisclaimerFooter lang={lang} onSpeakDisclaimer={onSpeakDisclaimer} />

      <SourceModal
        isOpen={sourceOpen}
        onClose={() => setSourceOpen(false)}
        sourceIds={allDisplaySourceIds}
        allSources={allSources}
        lang={lang}
      />
    </main>
  );
}
