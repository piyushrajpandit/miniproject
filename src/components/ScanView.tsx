import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { LanguageCode, MedicineRecord } from '../types';
import { UI_STRINGS } from '../lib/i18n';
import { matchOcrText, type MatchResult } from '../lib/matcher';
import { renderSampleStripDataUrl, runOnDeviceOcr } from '../lib/ocr';
import { DisclaimerFooter } from './DisclaimerFooter';

interface ScanViewProps {
  lang: LanguageCode;
  medicines: MedicineRecord[];
  onConfirmMedicine: (medicine: MedicineRecord, latencyMeta: { ocrMs: number }) => void;
  onBack: () => void;
  onSpeakDisclaimer: () => void;
}

type ScanStage =
  | 'capture'
  | 'processing'
  | 'confirm_single'
  | 'confirm_top3'
  | 'not_found';

const SAMPLE_STRIPS = [
  {
    label: 'Testamol 500 (Fictional)',
    lines: ['Rx TESTAMOL 500', 'Fictimol Tablets IP 500 mg', 'Demo Pharma Pvt Ltd', 'Batch 44A'],
  },
  {
    label: 'Demovir 200 (Fictional)',
    lines: ['DEMOVIR 200', 'Pseudovir Capsules 200 mg', 'Sample Care Labs'],
  },
  {
    label: 'Fictizol 40 (Fictional)',
    lines: ['FICTIZOL-D 40 mg', 'Testoprazole Tablets', 'Store cool dry place'],
  },
];

export function ScanView({
  lang,
  medicines,
  onConfirmMedicine,
  onBack,
  onSpeakDisclaimer,
}: ScanViewProps) {
  const t = UI_STRINGS[lang];
  const [stage, setStage] = useState<ScanStage>('capture');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string>('');
  const [ocrText, setOcrText] = useState<string>('');
  const [ocrDurationMs, setOcrDurationMs] = useState<number>(0);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleOpenCamera = async () => {
    setErrorMessage('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(
        lang === 'kn'
          ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ನೇರ ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಫೋಟೋ ಆಯ್ಕೆ ಮಾಡಿ.'
          : 'Live camera is unavailable in this browser. Please choose a photo instead.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setErrorMessage(
        lang === 'kn'
          ? 'ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ದೊರೆಯಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.'
          : 'Camera permission was not granted. You can upload a strip photo below.'
      );
    }
  };

  const processImageOnDevice = async (dataUrl: string) => {
    stopCamera();
    setErrorMessage('');
    setStage('processing');
    setStatusMessage(t.processingImage);

    try {
      setStatusMessage(t.runningOcr);
      const ocr = await runOnDeviceOcr(dataUrl);
      setOcrPreviewUrl(ocr.preprocessedDataUrl);
      setOcrText(ocr.rawText);
      setOcrDurationMs(ocr.durationMs);

      const matched = matchOcrText(ocr.rawText, medicines);
      setMatchResult(matched);

      if (matched.outcome === 'single_confirm' && matched.matches.length > 0) {
        setStage('confirm_single');
      } else if (matched.outcome === 'top3' && matched.matches.length > 0) {
        setStage('confirm_top3');
      } else {
        setStage('not_found');
      }
    } catch {
      setErrorMessage(
        lang === 'kn'
          ? 'ಚಿತ್ರವನ್ನು ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
          : 'Could not read the image on this device. Please try a clearer photo.'
      );
      setStage('capture');
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    void processImageOnDevice(dataUrl);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void processImageOnDevice(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSampleStrip = (lines: string[]) => {
    const dataUrl = renderSampleStripDataUrl(lines);
    if (dataUrl) {
      void processImageOnDevice(dataUrl);
    }
  };

  const resetToCapture = () => {
    setMatchResult(null);
    setOcrText('');
    setOcrPreviewUrl('');
    setErrorMessage('');
    setStage('capture');
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onBack();
          }}
          aria-label={t.backHome}
          className="min-h-[56px] px-5 py-3 rounded-xl border-2 border-slate-900 bg-white text-slate-900 text-[20px] font-bold inline-flex items-center gap-2 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" aria-hidden="true" />
          <span>{t.backHome}</span>
        </button>
        <h1 className="text-[28px] sm:text-[32px] font-extrabold text-slate-900">
          {stage === 'confirm_single' || stage === 'confirm_top3'
            ? t.confirmTitle
            : t.scanTitle}
        </h1>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-5 rounded-2xl border-2 border-red-800 bg-red-50 text-red-950 text-[20px] font-semibold flex items-start gap-3"
        >
          <AlertCircle className="w-7 h-7 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {stage === 'capture' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-300 rounded-2xl p-6 space-y-6">
            <p className="text-[21px] leading-relaxed text-slate-900">{t.scanPrompt}</p>

            {cameraActive && (
              <div className="space-y-4">
                <div className="rounded-2xl overflow-hidden border-2 border-slate-900 bg-slate-950">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full max-h-[380px] object-cover"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    className="min-h-[64px] px-6 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3"
                  >
                    <Camera className="w-7 h-7" aria-hidden="true" />
                    <span>{t.capturePhoto}</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[64px] px-6 py-4 rounded-xl border-2 border-slate-900 bg-white hover:bg-slate-100 text-slate-900 text-[22px] font-bold inline-flex items-center justify-center gap-3"
                  >
                    <span>{t.stopCamera}</span>
                  </button>
                </div>
              </div>
            )}

            {!cameraActive && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  className="min-h-[72px] px-6 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3 transition-colors"
                >
                  <Camera className="w-7 h-7 shrink-0" aria-hidden="true" />
                  <span>{t.openCamera}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[72px] px-6 py-4 rounded-xl border-2 border-slate-900 bg-white hover:bg-slate-100 text-slate-900 text-[22px] font-bold inline-flex items-center justify-center gap-3 transition-colors"
                >
                  <Upload className="w-7 h-7 shrink-0" aria-hidden="true" />
                  <span>{t.uploadPhoto}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label={t.uploadPhoto}
                />
              </div>
            )}
          </div>

          <section className="bg-slate-100 border border-slate-300 rounded-2xl p-6 space-y-4">
            <h2 className="text-[22px] font-bold text-slate-900">{t.sampleTestTitle}</h2>
            <p className="text-[19px] text-slate-700">{t.sampleTestHint}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SAMPLE_STRIPS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => handleSampleStrip(sample.lines)}
                  className="min-h-[56px] px-4 py-3 rounded-xl border border-slate-400 bg-white hover:bg-slate-200 text-slate-900 text-[18px] font-semibold text-left transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {stage === 'processing' && (
        <div
          role="status"
          aria-live="polite"
          className="bg-white border border-slate-300 rounded-2xl p-10 flex flex-col items-center text-center gap-5"
        >
          <Loader2 className="w-12 h-12 text-teal-800 animate-spin" aria-hidden="true" />
          <p className="text-[24px] font-bold text-slate-900">{statusMessage}</p>
        </div>
      )}

      {stage === 'confirm_single' && matchResult?.matches[0] && (
        <section className="bg-white border-2 border-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-[20px] font-semibold text-teal-900">
              {t.confirmQuestion(matchResult.matches[0].matchedBrand)}
            </p>
            <h2 className="text-[32px] font-extrabold text-slate-900">
              {matchResult.matches[0].matchedBrand}
            </h2>
            <p className="text-[21px] text-slate-800">
              {matchResult.matches[0].medicine.molecule} ·{' '}
              {matchResult.matches[0].medicine.strength} ·{' '}
              {matchResult.matches[0].medicine.form}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="button"
              onClick={() =>
                onConfirmMedicine(matchResult.matches[0].medicine, { ocrMs: ocrDurationMs })
              }
              className="flex-1 min-h-[68px] px-6 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3"
            >
              <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
              <span>{t.confirmYes}</span>
            </button>

            <button
              type="button"
              onClick={() => setStage('confirm_top3')}
              className="min-h-[68px] px-6 py-4 rounded-xl border-2 border-slate-900 bg-white hover:bg-slate-100 text-slate-900 text-[20px] font-bold inline-flex items-center justify-center gap-2"
            >
              <span>{t.confirmSeeOthers}</span>
            </button>
          </div>

          {ocrPreviewUrl && (
            <details className="pt-4 border-t border-slate-200 text-[18px] text-slate-700">
              <summary className="cursor-pointer font-semibold py-2">
                {lang === 'kn' ? 'ಸಾಧನದಲ್ಲೇ ಓದಿದ ಪಠ್ಯವನ್ನು ನೋಡಿ' : 'Inspect on-device OCR output'}
              </summary>
              <div className="mt-3 space-y-3">
                <img
                  src={ocrPreviewUrl}
                  alt="Preprocessed medicine strip"
                  className="max-h-44 rounded-xl border border-slate-300"
                />
                <pre className="p-3 bg-slate-100 rounded-xl text-[15px] font-mono whitespace-pre-wrap">
                  {ocrText || '(No text extracted)'}
                </pre>
              </div>
            </details>
          )}
        </section>
      )}

      {stage === 'confirm_top3' && matchResult && (
        <section className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-[26px] font-bold text-slate-900">{t.top3Title}</h2>
            <p className="text-[20px] text-slate-700">{t.top3Subtitle}</p>
          </div>

          <div className="space-y-4">
            {matchResult.matches.map((item) => (
              <button
                key={item.medicine.id}
                type="button"
                onClick={() => onConfirmMedicine(item.medicine, { ocrMs: ocrDurationMs })}
                className="w-full min-h-[84px] p-5 rounded-2xl border-2 border-slate-900 bg-slate-50 hover:bg-teal-50 text-left flex items-center justify-between gap-4 transition-colors"
              >
                <div className="space-y-1">
                  <div className="text-[24px] font-bold text-slate-900">
                    {item.matchedBrand}
                  </div>
                  <div className="text-[19px] text-slate-800">
                    {item.medicine.molecule} · {item.medicine.strength} · {item.medicine.form}
                  </div>
                </div>
                <span className="text-[18px] font-mono font-bold text-teal-900 tabular-nums shrink-0">
                  {Math.round(item.score * 100)}%
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setStage('not_found')}
            className="w-full min-h-[60px] px-6 py-4 rounded-xl border-2 border-slate-400 bg-white hover:bg-slate-100 text-slate-900 text-[20px] font-bold"
          >
            {t.noneOfThese}
          </button>
        </section>
      )}

      {stage === 'not_found' && (
        <section className="bg-white border-2 border-amber-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-9 h-9 text-amber-900 shrink-0 mt-1" aria-hidden="true" />
            <div className="space-y-2">
              <h2 className="text-[28px] font-extrabold text-slate-900">{t.notFoundTitle}</h2>
              <p className="text-[21px] leading-relaxed text-slate-800">{t.notFoundBody}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetToCapture}
            className="w-full min-h-[68px] px-6 py-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-[22px] font-bold inline-flex items-center justify-center gap-3"
          >
            <RotateCcw className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>{t.scanAgain}</span>
          </button>
        </section>
      )}

      <DisclaimerFooter lang={lang} onSpeakDisclaimer={onSpeakDisclaimer} />
    </main>
  );
}
