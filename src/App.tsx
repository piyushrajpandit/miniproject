import { useEffect, useState } from 'react';
import curatedFallbackBundle from './data/curated_bundle.json';
import { UnverifiedBanner } from './components/DisclaimerFooter';
import { HomeView } from './components/HomeView';
import { LanguageView } from './components/LanguageView';
import { MyMedicinesView } from './components/MyMedicinesView';
import { ResultView } from './components/ResultView';
import { ScanView } from './components/ScanView';
import { UI_STRINGS } from './lib/i18n';
import { ttsService } from './lib/tts';
import type { CuratedBundle, LanguageCode, MedicineRecord } from './types';

type ActiveScreen = 'home' | 'scan' | 'result' | 'my_medicines' | 'language';

const STORAGE_LANG_KEY = 'aushadhimitra_lang';
const STORAGE_RATE_KEY = 'aushadhimitra_speech_rate';
const STORAGE_MEDS_KEY = 'aushadhimitra_my_medicines';
const STORAGE_DISCLAIMER_KEY = 'aushadhimitra_disclaimer_spoken';

function readStoredLanguage(): LanguageCode {
  try {
    const val = localStorage.getItem(STORAGE_LANG_KEY);
    return val === 'kn' ? 'kn' : 'en';
  } catch {
    return 'en';
  }
}

function readStoredSpeechRate(): number {
  try {
    const val = Number(localStorage.getItem(STORAGE_RATE_KEY));
    return Number.isFinite(val) && val >= 0.5 && val <= 1.5 ? val : 0.9;
  } catch {
    return 0.9;
  }
}

function readStoredMedicineIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_MEDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [bundle, setBundle] = useState<CuratedBundle>(curatedFallbackBundle as CuratedBundle);
  const [screen, setScreen] = useState<ActiveScreen>('home');
  const [lang, setLang] = useState<LanguageCode>(readStoredLanguage);
  const [speechRate, setSpeechRate] = useState<number>(readStoredSpeechRate);
  const [savedIds, setSavedIds] = useState<string[]>(readStoredMedicineIds);
  const [selectedMedicine, setSelectedMedicine] = useState<MedicineRecord | null>(null);
  const [resultReturnScreen, setResultReturnScreen] = useState<'home' | 'scan' | 'my_medicines'>('home');

  // Sync active curated bundle from server (respects BUILD_MODE=release filtering on server)
  useEffect(() => {
    fetch('/api/bundle')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CuratedBundle | null) => {
        if (data?.medicines) {
          setBundle(data);
        }
      })
      .catch(() => {
        // Offline fallback uses bundled JSON
      });
  }, []);

  // Rule R7: Speak disclaimer on first launch (with one-time gesture fallback if browser blocks autoplay)
  useEffect(() => {
    let alreadySpoken = false;
    try {
      alreadySpoken = localStorage.getItem(STORAGE_DISCLAIMER_KEY) === 'true';
    } catch {
      alreadySpoken = false;
    }
    if (alreadySpoken) return;

    const speakOnce = () => {
      try {
        if (localStorage.getItem(STORAGE_DISCLAIMER_KEY) === 'true') return;
        localStorage.setItem(STORAGE_DISCLAIMER_KEY, 'true');
      } catch {
        // ignore storage errors
      }
      ttsService.speak(UI_STRINGS[lang].disclaimer, lang, speechRate);
      window.removeEventListener('pointerdown', speakOnce);
    };

    // Attempt immediately on launch; if browser blocks audio before user gesture, fire on first tap
    ttsService.speak(UI_STRINGS[lang].disclaimer, lang, speechRate);
    window.addEventListener('pointerdown', speakOnce, { once: true });
    return () => window.removeEventListener('pointerdown', speakOnce);
  }, [lang, speechRate]);

  const savedMedicines = bundle.medicines.filter((m) => savedIds.includes(m.id));

  const handleLanguageChange = (next: LanguageCode) => {
    setLang(next);
    try {
      localStorage.setItem(STORAGE_LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleSpeechRateChange = (rate: number) => {
    setSpeechRate(rate);
    try {
      localStorage.setItem(STORAGE_RATE_KEY, String(rate));
    } catch {
      // ignore
    }
  };

  const handleAddMedicine = (med: MedicineRecord) => {
    setSavedIds((prev) => {
      if (prev.includes(med.id)) return prev;
      const next = [...prev, med.id];
      try {
        localStorage.setItem(STORAGE_MEDS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleRemoveMedicine = (medId: string) => {
    setSavedIds((prev) => {
      const next = prev.filter((id) => id !== medId);
      try {
        localStorage.setItem(STORAGE_MEDS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const speakDisclaimer = () => {
    ttsService.speak(UI_STRINGS[lang].disclaimer, lang, speechRate);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <UnverifiedBanner lang={lang} buildMode={bundle.build_mode} />

      {screen === 'home' && (
        <HomeView
          lang={lang}
          savedCount={savedMedicines.length}
          onOpenScan={() => setScreen('scan')}
          onOpenMyMedicines={() => setScreen('my_medicines')}
          onOpenLanguage={() => setScreen('language')}
          onSpeakDisclaimer={speakDisclaimer}
        />
      )}

      {screen === 'scan' && (
        <ScanView
          lang={lang}
          medicines={bundle.medicines}
          onConfirmMedicine={(med) => {
            setSelectedMedicine(med);
            setResultReturnScreen('scan');
            setScreen('result');
          }}
          onBack={() => setScreen('home')}
          onSpeakDisclaimer={speakDisclaimer}
        />
      )}

      {screen === 'result' && selectedMedicine && (
        <ResultView
          medicine={selectedMedicine}
          lang={lang}
          speechRate={speechRate}
          allSources={bundle.sources}
          allInteractions={bundle.interactions}
          savedMedicines={savedMedicines}
          onAddToMyMedicines={handleAddMedicine}
          onOpenMyMedicines={() => setScreen('my_medicines')}
          onBack={() => setScreen(resultReturnScreen)}
          onSpeakDisclaimer={speakDisclaimer}
        />
      )}

      {screen === 'my_medicines' && (
        <MyMedicinesView
          lang={lang}
          speechRate={speechRate}
          savedMedicines={savedMedicines}
          allInteractions={bundle.interactions}
          onSelectMedicine={(med) => {
            setSelectedMedicine(med);
            setResultReturnScreen('my_medicines');
            setScreen('result');
          }}
          onRemoveMedicine={handleRemoveMedicine}
          onScanMore={() => setScreen('scan')}
          onBack={() => setScreen('home')}
          onSpeakDisclaimer={speakDisclaimer}
        />
      )}

      {screen === 'language' && (
        <LanguageView
          lang={lang}
          speechRate={speechRate}
          onChangeLanguage={handleLanguageChange}
          onChangeSpeechRate={handleSpeechRateChange}
          onBack={() => setScreen('home')}
        />
      )}
    </div>
  );
}
