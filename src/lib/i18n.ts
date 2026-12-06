import type { LanguageCode } from '../types';

export interface LanguageConfig {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  bcp47: string;
  enabled: boolean;
}

// Pluggable language registry: adding Hindi ("hi") requires only config + data columns
export const LANGUAGE_REGISTRY: Record<LanguageCode, LanguageConfig> = {
  en: {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    bcp47: 'en-IN',
    enabled: true,
  },
  kn: {
    code: 'kn',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    bcp47: 'kn-IN',
    enabled: true,
  },
};

export interface UiStrings {
  appName: string;
  disclaimer: string;
  unverifiedBanner: string;
  homeScan: string;
  homeScanSub: string;
  homeMyMedicines: string;
  homeMyMedicinesSub: string;
  homeLanguage: string;
  homeLanguageSub: string;
  backHome: string;
  back: string;
  scanTitle: string;
  scanPrompt: string;
  openCamera: string;
  capturePhoto: string;
  stopCamera: string;
  uploadPhoto: string;
  sampleTestTitle: string;
  sampleTestHint: string;
  processingImage: string;
  runningOcr: string;
  confirmTitle: string;
  confirmQuestion: (brand: string) => string;
  confirmYes: string;
  confirmSeeOthers: string;
  top3Title: string;
  top3Subtitle: string;
  noneOfThese: string;
  notFoundTitle: string;
  notFoundBody: string;
  scanAgain: string;
  purpose: string;
  timing: string;
  precautions: string;
  warningSigns: string;
  playAudio: string;
  pauseAudio: string;
  resumeAudio: string;
  replayAudio: string;
  sourcesButton: string;
  sourcesTitle: string;
  close: string;
  addToList: string;
  alreadySaved: string;
  viewMyMedicines: string;
  myMedicinesTitle: string;
  myMedicinesEmpty: string;
  removeMedicine: string;
  interactionsTitle: string;
  noInteractions: string;
  severityMajor: string;
  severityModerate: string;
  listenAlert: string;
  languageTitle: string;
  chooseLanguage: string;
  speechRateTitle: string;
  testVoice: string;
  rateSlow: string;
  rateCalm: string;
  rateNormal: string;
  rateFast: string;
  listenDisclaimer: string;
  offlineFallbackNotice: string;
  templateModeNotice: string;
  loadingExplanation: string;
}

export const UI_STRINGS: Record<LanguageCode, UiStrings> = {
  en: {
    appName: 'AushadhiMitra',
    disclaimer: 'Informational aid only. Not a substitute for a doctor or pharmacist.',
    unverifiedBanner: 'UNVERIFIED SAMPLE DATA — Fictional demo fixtures only. Do not use for clinical care.',
    homeScan: 'Scan Medicine',
    homeScanSub: 'Take a photo or choose an image of your medicine strip',
    homeMyMedicines: 'My Medicines',
    homeMyMedicinesSub: 'View saved medicines and check interaction warnings',
    homeLanguage: 'Language',
    homeLanguageSub: 'Switch between English and ಕನ್ನಡ and adjust voice speed',
    backHome: 'Home',
    back: 'Back',
    scanTitle: 'Scan Medicine Strip',
    scanPrompt: 'Point your camera at printed medicine text or upload a clear photo. Photos stay on your device.',
    openCamera: 'Open Camera',
    capturePhoto: 'Capture Photo',
    stopCamera: 'Close Camera',
    uploadPhoto: 'Choose Photo',
    sampleTestTitle: 'Try Sample Strip Image (On-Device OCR)',
    sampleTestHint: 'Generates a strip image locally and runs real preprocessing and OCR.',
    processingImage: 'Cleaning photo contrast and alignment on your device...',
    runningOcr: 'Reading printed text on your device...',
    confirmTitle: 'Confirm Your Medicine',
    confirmQuestion: (brand) => `Is this ${brand}?`,
    confirmYes: 'Yes, This Is Correct',
    confirmSeeOthers: 'No, See Other Matches',
    top3Title: 'Select Matching Medicine',
    top3Subtitle: 'Tap the medicine name that matches your strip:',
    noneOfThese: 'None of These Match',
    notFoundTitle: 'Not in Database',
    notFoundBody: 'We could not match this strip clearly to a medicine in our verified list. Try taking a brighter, flatter photo of the printed brand name, or ask your pharmacist.',
    scanAgain: 'Scan Again',
    purpose: 'Purpose',
    timing: 'Dosage Timing',
    precautions: 'Precautions',
    warningSigns: 'Warning Signs',
    playAudio: 'Play Voice Guide',
    pauseAudio: 'Pause Voice',
    resumeAudio: 'Resume Voice',
    replayAudio: 'Replay Voice',
    sourcesButton: 'Source',
    sourcesTitle: 'Curated Reference Sources',
    close: 'Close',
    addToList: 'Add to My Medicines',
    alreadySaved: 'Saved in My Medicines',
    viewMyMedicines: 'Open My Medicines',
    myMedicinesTitle: 'My Medicines',
    myMedicinesEmpty: 'Your personal list is empty. Scan a medicine strip to save it on this device.',
    removeMedicine: 'Remove',
    interactionsTitle: 'Drug Interaction Alerts',
    noInteractions: 'No known interactions found among your saved medicines in the curated database.',
    severityMajor: 'MAJOR INTERACTION',
    severityModerate: 'MODERATE INTERACTION',
    listenAlert: 'Listen to Warning',
    languageTitle: 'Language & Voice',
    chooseLanguage: 'Choose Spoken and Text Language',
    speechRateTitle: 'Voice Speed',
    testVoice: 'Test Voice',
    rateSlow: 'Slow (0.75x)',
    rateCalm: 'Calm (0.9x)',
    rateNormal: 'Normal (1.0x)',
    rateFast: 'Faster (1.15x)',
    listenDisclaimer: 'Listen to Disclaimer',
    offlineFallbackNotice: 'Offline or server timeout: showing curated on-device text.',
    templateModeNotice: 'Showing verified database text directly.',
    loadingExplanation: 'Preparing clear voice guidance...',
  },
  kn: {
    appName: 'ಔಷಧಿ ಮಿತ್ರ',
    disclaimer: 'ಮಾಹಿತಿ ಸಹಾಯಕ್ಕಾಗಿ ಮಾತ್ರ. ವೈದ್ಯರು ಅಥವಾ ಔಷಧಶಾಸ್ತ್ರಜ್ಞರಿಗೆ ಬದಲಿಯಲ್ಲ.',
    unverifiedBanner: 'ಪರಿಶೀಲಿಸದ ಮಾದರಿ ಡೇಟಾ — ಪರೀಕ್ಷೆಗಾಗಿ ಮಾತ್ರ ಕಾಲ್ಪನಿಕ ಮಾಹಿತಿ. ಚಿಕಿತ್ಸೆಗೆ ಬಳಸಬೇಡಿ.',
    homeScan: 'ಔಷಧಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    homeScanSub: 'ಔಷಧಿ ಪಟ್ಟಿಯ ಫೋಟೋ ತೆಗೆಯಿರಿ ಅಥವಾ ಚಿತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ',
    homeMyMedicines: 'ನನ್ನ ಔಷಧಿಗಳು',
    homeMyMedicinesSub: 'ಉಳಿಸಿದ ಔಷಧಿಗಳು ಮತ್ತು ಪರಸ್ಪರ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನೋಡಿ',
    homeLanguage: 'ಭಾಷೆ (Language)',
    homeLanguageSub: 'ಕನ್ನಡ ಮತ್ತು English ನಡುವೆ ಬದಲಿಸಿ ಹಾಗೂ ಧ್ವನಿ ವೇಗ ಹೊಂದಿಸಿ',
    backHome: 'ಮುಖಪುಟ',
    back: 'ಹಿಂದೆ',
    scanTitle: 'ಔಷಧಿ ಪಟ್ಟಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    scanPrompt: 'ಮುದ್ರಿತ ಔಷಧಿ ಹೆಸರಿನ ಕಡೆಗೆ ಕ್ಯಾಮೆರಾ ಹಿಡಿಯಿರಿ ಅಥವಾ ಸ್ಪಷ್ಟ ಫೋಟೋ ಆಯ್ಕೆ ಮಾಡಿ. ಫೋಟೋಗಳು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತವೆ.',
    openCamera: 'ಕ್ಯಾಮೆರಾ ತೆರೆಯಿರಿ',
    capturePhoto: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    stopCamera: 'ಕ್ಯಾಮೆರಾ ಮುಚ್ಚಿ',
    uploadPhoto: 'ಫೋಟೋ ಆಯ್ಕೆ ಮಾಡಿ',
    sampleTestTitle: 'ಮಾದರಿ ಪಟ್ಟಿ ಚಿತ್ರವನ್ನು ಪರೀಕ್ಷಿಸಿ (ಸಾಧನದಲ್ಲೇ OCR)',
    sampleTestHint: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಪಟ್ಟಿ ಚಿತ್ರವನ್ನು ರಚಿಸಿ ನಿಜವಾದ OCR ನಡೆಸುತ್ತದೆ.',
    processingImage: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಫೋಟೋ ಸ್ಪಷ್ಟತೆ ಸರಿಪಡಿಸಲಾಗುತ್ತಿದೆ...',
    runningOcr: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಮುದ್ರಿತ ಪಠ್ಯವನ್ನು ಓದಲಾಗುತ್ತಿದೆ...',
    confirmTitle: 'ನಿಮ್ಮ ಔಷಧಿಯನ್ನು ದೃಢೀಕರಿಸಿ',
    confirmQuestion: (brand) => `ಇದು ${brand} ಹೌದೇ?`,
    confirmYes: 'ಹೌದು, ಇದು ಸರಿಯಾಗಿದೆ',
    confirmSeeOthers: 'ಇಲ್ಲ, ಇತರ ಆಯ್ಕೆಗಳನ್ನು ನೋಡಿ',
    top3Title: 'ಸರಿಯಾದ ಔಷಧಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ',
    top3Subtitle: 'ನಿಮ್ಮ ಪಟ್ಟಿಗೆ ಹೊಂದುವ ಔಷಧಿ ಹೆಸರನ್ನು ಒತ್ತಿ:',
    noneOfThese: 'ಇವುಗಳಲ್ಲಿ ಯಾವುದೂ ಇಲ್ಲ',
    notFoundTitle: 'ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ',
    notFoundBody: 'ಪರಿಶೀಲಿಸಿದ ಪಟ್ಟಿಯಲ್ಲಿ ಈ ಔಷಧಿಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮುದ್ರಿತ ಹೆಸರಿನ ಸ್ಪಷ್ಟ ಫೋಟೋ ತೆಗೆಯಿರಿ ಅಥವಾ ಔಷಧಶಾಸ್ತ್ರಜ್ಞರನ್ನು ಕೇಳಿ.',
    scanAgain: 'ಮತ್ತೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    purpose: 'ಉದ್ದೇಶ',
    timing: 'ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯ',
    precautions: 'ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
    warningSigns: 'ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳು',
    playAudio: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಕೇಳಿ',
    pauseAudio: 'ನಿಲ್ಲಿಸಿ',
    resumeAudio: 'ಮುಂದುವರಿಸಿ',
    replayAudio: 'ಮತ್ತೆ ಕೇಳಿ',
    sourcesButton: 'ಮೂಲ (Source)',
    sourcesTitle: 'ದೃಢೀಕರಿಸಿದ ಉಲ್ಲೇಖ ಮೂಲಗಳು',
    close: 'ಮುಚ್ಚಿ',
    addToList: 'ನನ್ನ ಔಷಧಿಗಳಿಗೆ ಸೇರಿಸಿ',
    alreadySaved: 'ನನ್ನ ಔಷಧಿಗಳಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
    viewMyMedicines: 'ನನ್ನ ಔಷಧಿಗಳನ್ನು ತೆರೆಯಿರಿ',
    myMedicinesTitle: 'ನನ್ನ ಔಷಧಿಗಳು',
    myMedicinesEmpty: 'ನಿಮ್ಮ ಪಟ್ಟಿ ಖಾಲಿಯಾಗಿದೆ. ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲು ಔಷಧಿ ಪಟ್ಟಿಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ.',
    removeMedicine: 'ತೆಗೆದುಹಾಕಿ',
    interactionsTitle: 'ಔಷಧಿ ಪರಸ್ಪರ ಎಚ್ಚರಿಕೆಗಳು',
    noInteractions: 'ಪರಿಶೀಲಿಸಿದ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಉಳಿಸಿದ ಔಷಧಿಗಳ ನಡುವೆ ಯಾವುದೇ ಪರಸ್ಪರ ಎಚ್ಚರಿಕೆ ಕಂಡುಬಂದಿಲ್ಲ.',
    severityMajor: 'ಪ್ರಮುಖ ಎಚ್ಚರಿಕೆ',
    severityModerate: 'ಮಧ್ಯಮ ಎಚ್ಚರಿಕೆ',
    listenAlert: 'ಎಚ್ಚರಿಕೆ ಕೇಳಿ',
    languageTitle: 'ಭಾಷೆ ಮತ್ತು ಧ್ವನಿ',
    chooseLanguage: 'ಧ್ವನಿ ಮತ್ತು ಪಠ್ಯದ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ',
    speechRateTitle: 'ಧ್ವನಿ ವೇಗ',
    testVoice: 'ಧ್ವನಿ ಪರೀಕ್ಷಿಸಿ',
    rateSlow: 'ನಿಧಾನ (0.75x)',
    rateCalm: 'ಸೌಮ್ಯ (0.9x)',
    rateNormal: 'ಸಾಮಾನ್ಯ (1.0x)',
    rateFast: 'ವೇಗ (1.15x)',
    listenDisclaimer: 'ಸೂಚನೆ ಕೇಳಿ',
    offlineFallbackNotice: 'ಆಫ್‌ಲೈನ್ ಅಥವಾ ಸಮಯ ಮೀರಿದೆ: ಸಾಧನದಲ್ಲಿನ ದೃಢೀಕರಿಸಿದ ಪಠ್ಯ ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
    templateModeNotice: 'ದೃಢೀಕರಿಸಿದ ಡೇಟಾಬೇಸ್ ಪಠ್ಯವನ್ನು ನೇರವಾಗಿ ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
    loadingExplanation: 'ಸ್ಪಷ್ಟ ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿಯನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...',
  },
};
