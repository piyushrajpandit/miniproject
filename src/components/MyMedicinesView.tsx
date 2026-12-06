import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Pill,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { InteractionRecord, LanguageCode, MedicineRecord } from '../types';
import { UI_STRINGS } from '../lib/i18n';
import { findInteractionsForMedicines } from '../lib/interactions';
import { ttsService } from '../lib/tts';
import { DisclaimerFooter } from './DisclaimerFooter';

interface MyMedicinesViewProps {
  lang: LanguageCode;
  speechRate: number;
  savedMedicines: MedicineRecord[];
  allInteractions: InteractionRecord[];
  onSelectMedicine: (medicine: MedicineRecord) => void;
  onRemoveMedicine: (medicineId: string) => void;
  onScanMore: () => void;
  onBack: () => void;
  onSpeakDisclaimer: () => void;
}

export function MyMedicinesView({
  lang,
  speechRate,
  savedMedicines,
  allInteractions,
  onSelectMedicine,
  onRemoveMedicine,
  onScanMore,
  onBack,
  onSpeakDisclaimer,
}: MyMedicinesViewProps) {
  const t = UI_STRINGS[lang];

  const detectedInteractions = useMemo(
    () => findInteractionsForMedicines(savedMedicines, allInteractions),
    [savedMedicines, allInteractions]
  );

  const handleListenAlert = (adviceText: string, severityLabel: string) => {
    ttsService.speak(`${severityLabel}. ${adviceText}`, lang, speechRate);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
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
          {t.myMedicinesTitle}
        </h1>
      </div>

      {/* Deterministic Interaction Alerts */}
      <section aria-label={t.interactionsTitle} className="space-y-4">
        <h2 className="text-[24px] font-extrabold text-slate-900">{t.interactionsTitle}</h2>

        {detectedInteractions.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-6 flex items-start gap-4">
            <CheckCircle2 className="w-7 h-7 text-teal-800 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[20px] leading-relaxed text-slate-800">{t.noInteractions}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {detectedInteractions.map((item) => {
              const isMajor = item.interaction.severity === 'major';
              const sevLabel = isMajor ? t.severityMajor : t.severityModerate;
              const advice =
                lang === 'kn'
                  ? item.interaction.plain_advice_kn
                  : item.interaction.plain_advice_en;

              return (
                <article
                  key={item.interaction.id}
                  className={`p-6 rounded-2xl border-2 space-y-4 ${
                    isMajor
                      ? 'bg-red-50 border-red-800 text-red-950'
                      : 'bg-amber-50 border-amber-800 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-3 text-[22px] font-extrabold">
                    <AlertTriangle className="w-7 h-7 shrink-0" aria-hidden="true" />
                    <span>{sevLabel}</span>
                  </div>
                  <p className="text-[21px] font-bold">
                    {item.medicineA.brand_names[0]} ({item.medicineA.molecule}) +{' '}
                    {item.medicineB.brand_names[0]} ({item.medicineB.molecule})
                  </p>
                  <p className="text-[20px] leading-relaxed">{advice}</p>
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <span className="text-[17px] font-mono">
                      {t.sourcesButton}: {item.interaction.source_ids.join(', ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleListenAlert(advice, sevLabel)}
                      className="min-h-[56px] px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[19px] font-bold inline-flex items-center gap-2.5"
                    >
                      <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                      <span>{t.listenAlert}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Medicine List (Stored On-Device Only) */}
      <section aria-label={t.myMedicinesTitle} className="space-y-4">
        {savedMedicines.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-8 space-y-5 text-center">
            <Pill className="w-10 h-10 text-slate-700 mx-auto" aria-hidden="true" />
            <p className="text-[21px] text-slate-800">{t.myMedicinesEmpty}</p>
            <button
              type="button"
              onClick={onScanMore}
              className="min-h-[64px] px-8 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-[22px] font-bold"
            >
              {t.homeScan}
            </button>
          </div>
        ) : (
          <ul className="space-y-4">
            {savedMedicines.map((med) => (
              <li
                key={med.id}
                className="bg-white border border-slate-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectMedicine(med)}
                  aria-label={`${med.brand_names[0]}, ${med.molecule}, ${med.strength}`}
                  className="min-h-[56px] text-left flex-1 space-y-1 hover:underline"
                >
                  <div className="text-[24px] font-extrabold text-slate-900">
                    {med.brand_names[0]}
                  </div>
                  <div className="text-[20px] text-slate-700">
                    {med.molecule} · {med.strength} · {med.form}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveMedicine(med.id)}
                  aria-label={`${t.removeMedicine} ${med.brand_names[0]}`}
                  className="min-h-[56px] px-5 py-3 rounded-xl border-2 border-red-800 bg-white hover:bg-red-50 text-red-900 text-[19px] font-bold inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.removeMedicine}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <DisclaimerFooter lang={lang} onSpeakDisclaimer={onSpeakDisclaimer} />
    </main>
  );
}
