import type {
  ExplainResponse,
  ExplainSections,
  ExplainStatement,
  LanguageCode,
  MedicineRecord,
} from '../src/types';

const KANNADA_DIGIT_MAP: Record<string, string> = {
  '೦': '0',
  '೧': '1',
  '೨': '2',
  '೩': '3',
  '೪': '4',
  '೫': '5',
  '೬': '6',
  '೭': '7',
  '೮': '8',
  '೯': '9',
};

export function normalizeDigits(input: string): string {
  return (input || '').replace(/[೦-೯]/g, (ch) => KANNADA_DIGIT_MAP[ch] ?? ch);
}

export function extractNumbers(input: string): string[] {
  const normalized = normalizeDigits(input);
  const matches = normalized.match(/\d+(?:\.\d+)?/g);
  return matches ?? [];
}

const BANNED_EN_PATTERNS: RegExp[] = [
  /\bstop taking\b/i,
  /\bincrease\s+(?:the\s+)?dose\b/i,
  /\bdecrease\s+(?:the\s+)?dose\b/i,
  /\breduce\s+(?:the\s+)?dose\b/i,
  /\bdouble\s+(?:the\s+)?dose\b/i,
  /\byou have\b/i,
  /\bi recommend\b/i,
  /\bi advise\b/i,
  /\bi prescribe\b/i,
  /\bdiagnos\w*\b/i,
  /\byou are suffering from\b/i,
  /\bswitch to\b/i,
];

const BANNED_KN_PATTERNS: RegExp[] = [
  /ತೆಗೆದುಕೊಳ್ಳುವುದನ್ನು\s*ನಿಲ್ಲಿಸಿ/,
  /(?:^|\s)ನಿಲ್ಲಿಸಿ(?:\s|[.,!?]|$)/,
  /(?:ಪ್ರಮಾಣ|ಡೋಸ್)\s*ಹೆಚ್ಚಿಸಿ/,
  /(?:ಪ್ರಮಾಣ|ಡೋಸ್)\s*ಕಡಿಮೆ/,
  /ನಿಮಗೆ\s+.+\s+ಇದೆ/,
  /ನಾನು\s*ಶಿಫಾರಸು/,
  /ಶಿಫಾರಸು\s*ಮಾಡುತ್ತೇನೆ/,
  /ರೋಗನಿರ್ಣಯ/,
];

// Common pharmaceutical suffix detector to catch hallucinated drug names not in our curated list
const SUSPECT_DRUG_SUFFIX =
  /\b[a-z]{4,}(?:mol|vir|statin|prazole|pril|dipine|cillin|formin|mycin|floxacin|zole|profen|olol|sartan|pam|lam)\b/gi;

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

function getSourceSectionText(record: MedicineRecord, section: keyof ExplainSections, lang: LanguageCode): string {
  if (section === 'purpose') {
    return lang === 'kn' ? record.purpose_kn : record.purpose_en;
  }
  if (section === 'timing') {
    return lang === 'kn' ? record.timing_kn : record.timing_en;
  }
  if (section === 'precautions') {
    return (lang === 'kn' ? record.precautions_kn : record.precautions_en).join(' ');
  }
  return (lang === 'kn' ? record.warning_signs_kn : record.warning_signs_en).join(' ');
}

function collectAllowedDrugTokens(
  record: MedicineRecord,
  allMedicines: MedicineRecord[]
): { allowedNames: Set<string>; disallowedNames: Set<string> } {
  const allowedNames = new Set<string>();
  const addAllowed = (text: string) => {
    const clean = text.toLowerCase().trim();
    if (!clean) return;
    allowedNames.add(clean);
    for (const part of clean.split(/[\s\-/]+/)) {
      if (part.length >= 3) allowedNames.add(part);
    }
  };

  addAllowed(record.molecule);
  for (const b of record.brand_names) addAllowed(b);

  const disallowedNames = new Set<string>();
  for (const other of allMedicines) {
    if (other.id === record.id) continue;
    const otherMol = other.molecule.toLowerCase().trim();
    if (otherMol && !allowedNames.has(otherMol)) {
      disallowedNames.add(otherMol);
    }
    for (const ob of other.brand_names) {
      const cleanOb = ob.toLowerCase().trim();
      const firstWord = cleanOb.split(/[\s\-]+/)[0];
      if (cleanOb && !allowedNames.has(cleanOb)) disallowedNames.add(cleanOb);
      if (firstWord && firstWord.length >= 4 && !allowedNames.has(firstWord)) {
        disallowedNames.add(firstWord);
      }
    }
  }

  return { allowedNames, disallowedNames };
}

export function validateExplainSections(
  candidate: unknown,
  record: MedicineRecord,
  lang: LanguageCode,
  allMedicines: MedicineRecord[]
): ValidationResult {
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, reason: 'Output is not a JSON object' };
  }

  const sections = candidate as Partial<ExplainSections>;
  const requiredKeys: Array<keyof ExplainSections> = [
    'purpose',
    'timing',
    'precautions',
    'warning_signs',
  ];

  const allowedSourceIds = new Set(record.source_ids);
  const { allowedNames, disallowedNames } = collectAllowedDrugTokens(record, allMedicines);

  for (const key of requiredKeys) {
    const items = sections[key];
    if (!Array.isArray(items) || items.length === 0) {
      return { valid: false, reason: `Missing or empty required section '${key}'` };
    }

    const sourceText = getSourceSectionText(record, key, lang);
    const sourceNumbers = new Set([
      ...extractNumbers(sourceText),
      ...extractNumbers(record.strength),
    ]);

    for (const item of items) {
      if (!item || typeof item !== 'object') {
        return { valid: false, reason: `Invalid statement entry in '${key}'` };
      }
      const stmt = item as Partial<ExplainStatement>;
      const text = typeof stmt.text === 'string' ? stmt.text.trim() : '';
      const sourceId = typeof stmt.source_id === 'string' ? stmt.source_id.trim() : '';

      if (!text) {
        return { valid: false, reason: `Empty statement text in '${key}'` };
      }
      if (!sourceId || !allowedSourceIds.has(sourceId)) {
        return {
          valid: false,
          reason: `Unknown or unauthorized source_id '${sourceId}' in '${key}'`,
        };
      }

      // 1. Check all numbers (including normalized Kannada digits) exist in source section or record strength
      const outputNums = extractNumbers(text);
      for (const num of outputNums) {
        if (!sourceNumbers.has(num)) {
          return {
            valid: false,
            reason: `Unverified numeric value '${num}' in '${key}' not present in source`,
          };
        }
      }

      // 2. Check banned phrases in English and Kannada
      for (const pattern of BANNED_EN_PATTERNS) {
        if (pattern.test(text)) {
          return { valid: false, reason: `Banned clinical/diagnostic phrase in '${key}'` };
        }
      }
      for (const pattern of BANNED_KN_PATTERNS) {
        if (pattern.test(text)) {
          return { valid: false, reason: `Banned Kannada clinical/diagnostic phrase in '${key}'` };
        }
      }

      // 3. Check disallowed drug names from database or suspect drug suffixes not in allowed names
      const lowerText = text.toLowerCase();
      for (const badDrug of disallowedNames) {
        const escaped = badDrug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\b${escaped}\\b`, 'i').test(lowerText)) {
          return {
            valid: false,
            reason: `Disallowed drug name '${badDrug}' referenced in '${key}'`,
          };
        }
      }

      const suffixMatches = text.match(SUSPECT_DRUG_SUFFIX) ?? [];
      for (const token of suffixMatches) {
        const normTok = token.toLowerCase();
        if (!allowedNames.has(normTok)) {
          return {
            valid: false,
            reason: `Unapproved drug-like term '${token}' in '${key}'`,
          };
        }
      }
    }
  }

  return { valid: true };
}

export function buildTemplateResponse(
  record: MedicineRecord,
  lang: LanguageCode,
  validationReason?: string
): ExplainResponse {
  const defaultSource = record.source_ids[0];
  const isKn = lang === 'kn';

  const sections: ExplainSections = {
    purpose: [
      {
        text: isKn ? record.purpose_kn : record.purpose_en,
        source_id: defaultSource,
      },
    ],
    timing: [
      {
        text: isKn ? record.timing_kn : record.timing_en,
        source_id: defaultSource,
      },
    ],
    precautions: (isKn ? record.precautions_kn : record.precautions_en).map((text, idx) => ({
      text,
      source_id: record.source_ids[idx % record.source_ids.length],
    })),
    warning_signs: (isKn ? record.warning_signs_kn : record.warning_signs_en).map((text, idx) => ({
      text,
      source_id: record.source_ids[idx % record.source_ids.length],
    })),
  };

  return {
    medicine_id: record.id,
    lang,
    sections,
    source_ids: [...record.source_ids],
    mode: 'template',
    ...(validationReason ? { validation_reason: validationReason } : {}),
  };
}
