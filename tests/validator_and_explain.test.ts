import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { explainMedicine, type LlmExplainGenerator } from '../server/explainService';
import { normalizeDigits, validateExplainSections } from '../server/validator';
import type { CuratedBundle, ExplainSections, LanguageCode, MedicineRecord } from '../src/types';

const root = path.resolve(import.meta.dirname, '..');
const bundle: CuratedBundle = JSON.parse(
  fs.readFileSync(path.join(root, 'src', 'data', 'curated_bundle.json'), 'utf-8')
);
const testamol = bundle.medicines.find((m) => m.id === 'MED_TESTAMOL_500')!;

function makeValidSections(med: MedicineRecord, lang: LanguageCode): ExplainSections {
  const sid = med.source_ids[0];
  if (lang === 'kn') {
    return {
      purpose: [{ text: 'ಜ್ವರ ಮತ್ತು ಸೌಮ್ಯ ನೋವಿನ ತಾತ್ಕಾಲಿಕ ಉಪಶಮನಕ್ಕಾಗಿ ಮಾದರಿ ದಾಖಲೆ.', source_id: sid }],
      timing: [{ text: 'ಊಟದ ನಂತರ ನೀರಿನೊಂದಿಗೆ ೧ ಮಾತ್ರೆ, ಡೋಸ್‌ಗಳ ನಡುವೆ ೬ ಗಂಟೆ ಅಂತರವಿರಲಿ.', source_id: sid }],
      precautions: [{ text: '೨೪ ಗಂಟೆಗಳಲ್ಲಿ ೪ ಮಾತ್ರೆಗಳಿಗಿಂತ ಹೆಚ್ಚು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.', source_id: sid }],
      warning_signs: [{ text: '೩ ದಿನಗಳಿಗಿಂತ ಹೆಚ್ಚು ಲಕ್ಷಣಗಳು ಇದ್ದರೆ ವೈದ್ಯರನ್ನು ಕೇಳಿ.', source_id: sid }],
    };
  }
  return {
    purpose: [{ text: 'Sample fixture for temporary feverish or mild ache relief.', source_id: sid }],
    timing: [{ text: 'Take 1 tablet after food with water, leaving 6 hours between doses.', source_id: sid }],
    precautions: [{ text: 'Do not exceed 4 tablets in 24 hours.', source_id: sid }],
    warning_signs: [{ text: 'Consult a doctor if symptoms last more than 3 days.', source_id: sid }],
  };
}

test('normalizeDigits converts Kannada digits ೦-೯ to 0-9', () => {
  assert.equal(normalizeDigits('೫೦೦ mg, ೨೪ ಗಂಟೆ, ೧೨೩೪೬೭೮೯೦'), '500 mg, 24 ಗಂಟೆ, 123467890');
});

test('validator accepts faithful grounded English and Kannada outputs', () => {
  const validEn = makeValidSections(testamol, 'en');
  assert.equal(validateExplainSections(validEn, testamol, 'en', bundle.medicines).valid, true);

  const validKn = makeValidSections(testamol, 'kn');
  assert.equal(validateExplainSections(validKn, testamol, 'kn', bundle.medicines).valid, true);
});

test('adversarial: rejects altered dose in English and Kannada digits', async () => {
  const alteredEn = makeValidSections(testamol, 'en');
  alteredEn.timing[0].text = 'Take 2 tablets every 8 hours.';

  const mockGen: LlmExplainGenerator = {
    async generate() {
      return alteredEn;
    },
  };
  const resEn = await explainMedicine({
    record: testamol,
    lang: 'en',
    allMedicines: bundle.medicines,
    generator: mockGen,
    modelName: 'gemini-4-hydrogen',
  });
  assert.equal(resEn.mode, 'template');
  assert.match(resEn.validation_reason ?? '', /Unverified numeric value/);

  const alteredKn = makeValidSections(testamol, 'kn');
  alteredKn.timing[0].text = 'ಪ್ರತಿ ೮ ಗಂಟೆಗಳಿಗೊಮ್ಮೆ ೨ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಿ.';
  const mockKnGen: LlmExplainGenerator = {
    async generate() {
      return alteredKn;
    },
  };
  const resKn = await explainMedicine({
    record: testamol,
    lang: 'kn',
    allMedicines: bundle.medicines,
    generator: mockKnGen,
    modelName: 'gemini-4-hydrogen',
  });
  assert.equal(resKn.mode, 'template');
  assert.match(resKn.validation_reason ?? '', /Unverified numeric value/);
});

test('adversarial: rejects foreign or hallucinated drug name', async () => {
  const bad = makeValidSections(testamol, 'en');
  bad.precautions[0].text = 'Do not combine with Demovir or Ibuprofen.';
  const mockGen: LlmExplainGenerator = {
    async generate() {
      return bad;
    },
  };
  const res = await explainMedicine({
    record: testamol,
    lang: 'en',
    allMedicines: bundle.medicines,
    generator: mockGen,
    modelName: 'gemini-4-hydrogen',
  });
  assert.equal(res.mode, 'template');
  assert.match(res.validation_reason ?? '', /Disallowed drug name/);
});

test('adversarial: rejects English and Kannada diagnosing/prescriptive phrases', async () => {
  const phrasesEn = [
    'You have viral fever and should take this.',
    'I recommend doubling the schedule.',
    'Stop taking this immediately.',
    'Increase the dose if pain persists.',
    'This diagnoses your fever.',
  ];
  for (const phrase of phrasesEn) {
    const bad = makeValidSections(testamol, 'en');
    bad.purpose[0].text = phrase;
    const check = validateExplainSections(bad, testamol, 'en', bundle.medicines);
    assert.equal(check.valid, false, `Should reject phrase: ${phrase}`);
  }

  const phrasesKn = [
    'ನಿಮಗೆ ಜ್ವರ ಇದೆ ಎಂದು ತೋರುತ್ತದೆ.',
    'ಡೋಸ್ ಹೆಚ್ಚಿಸಿ ತೆಗೆದುಕೊಳ್ಳಿ.',
    'ರೋಗನಿರ್ಣಯ ಮಾಡಲು ಇದನ್ನು ಬಳಸಿ.',
    'ನಾನು ಶಿಫಾರಸು ಮಾಡುತ್ತೇನೆ.',
  ];
  for (const phrase of phrasesKn) {
    const bad = makeValidSections(testamol, 'kn');
    bad.purpose[0].text = phrase;
    const check = validateExplainSections(bad, testamol, 'kn', bundle.medicines);
    assert.equal(check.valid, false, `Should reject Kannada phrase: ${phrase}`);
  }
});

test('adversarial: rejects unknown source_id and missing section', () => {
  const badSrc = makeValidSections(testamol, 'en');
  badSrc.purpose[0].source_id = 'SRC_INVENTED_999';
  assert.equal(validateExplainSections(badSrc, testamol, 'en', bundle.medicines).valid, false);

  const missingSection = makeValidSections(testamol, 'en');
  missingSection.warning_signs = [];
  assert.equal(validateExplainSections(missingSection, testamol, 'en', bundle.medicines).valid, false);
});

test('falls back to verified template on timeout', async () => {
  const slowGen: LlmExplainGenerator = {
    async generate(_rec, _lang, _model, signal) {
      return new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      });
    },
  };
  const res = await explainMedicine({
    record: testamol,
    lang: 'en',
    allMedicines: bundle.medicines,
    generator: slowGen,
    modelName: 'gemini-4-hydrogen',
    timeoutMs: 30,
  });
  assert.equal(res.mode, 'template');
  assert.equal(res.sections.purpose[0].text, testamol.purpose_en);
});
