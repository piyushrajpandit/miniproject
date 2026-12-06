import type { MedicineRecord } from '../types';

export interface MatcherConfig {
  singleConfirmThreshold: number;
  singleConfirmMargin: number;
  minCandidateThreshold: number;
  boilerplateTokens: string[];
}

export const DEFAULT_MATCHER_CONFIG: MatcherConfig = {
  singleConfirmThreshold: 0.9,
  singleConfirmMargin: 0.05,
  minCandidateThreshold: 0.6,
  boilerplateTokens: [
    'tablets', 'tablet', 'tab', 'tabs', 'capsules', 'capsule', 'cap', 'caps',
    'syrup', 'suspension', 'oral', 'solution', 'drops', 'ip', 'bp', 'usp',
    'ltd', 'limited', 'pvt', 'private', 'pharma', 'pharmaceuticals',
    'laboratories', 'labs', 'india', 'healthcare', 'mfg', 'exp', 'batch',
    'mrp', 'incl', 'taxes', 'rx', 'only', 'schedule', 'warning', 'store',
    'cool', 'dry', 'place', 'keep', 'reach', 'children', 'each', 'film',
    'coated', 'uncoated', 'contains', 'eq', 'equivalent', 'strip',
  ],
};

export type MatchOutcome = 'single_confirm' | 'top3' | 'not_found';

export interface MatchResultItem {
  medicine: MedicineRecord;
  score: number;
  matchedBrand: string;
  matchedToken: string;
}

export interface MatchResult {
  outcome: MatchOutcome;
  candidatesExtracted: string[];
  matches: MatchResultItem[];
}

const DOSE_PATTERN = /^\d+(?:[./]\d+)?(?:mg|mcg|ug|g|gm|ml|iu|%)?$/i;
const PURE_NUMBER_OR_DATE = /^[\d/.\-:]+$/;

export function normalizeText(text: string): string {
  const decomposed = (text || '').normalize('NFKD');
  const stripped = decomposed.replace(/[\u0300-\u036f]/g, '');
  const lowered = stripped.toLowerCase();
  const cleaned = lowered.replace(/[^a-z0-9\s\-]/g, ' ');
  return cleaned.replace(/\s+/g, ' ').trim();
}

export function extractCandidates(
  ocrText: string,
  boilerplateSet?: Set<string>
): string[] {
  const bp = boilerplateSet ?? new Set(DEFAULT_MATCHER_CONFIG.boilerplateTokens);
  const norm = normalizeText(ocrText);
  if (!norm) return [];

  const rawTokens = norm.split(' ');
  const keptWords: string[] = [];
  for (const tok of rawTokens) {
    const t = tok.replace(/^-+|-+$/g, '');
    if (!t || t.length < 3) continue;
    if (DOSE_PATTERN.test(t) || PURE_NUMBER_OR_DATE.test(t)) continue;
    if (bp.has(t)) continue;
    keptWords.push(t);
  }

  const keptSet = new Set(keptWords);
  const candidates: string[] = [];
  const seen = new Set<string>();

  const addCand = (val: string) => {
    const v = val.trim();
    if (v && v.length >= 3 && !seen.has(v)) {
      seen.add(v);
      candidates.push(v);
    }
  };

  for (const w of keptWords) {
    addCand(w);
    if (w.includes('-')) {
      addCand(w.replace(/-/g, ' '));
    }
  }

  for (let i = 0; i < rawTokens.length - 1; i++) {
    const w1 = rawTokens[i].replace(/^-+|-+$/g, '');
    const w2 = rawTokens[i + 1].replace(/^-+|-+$/g, '');
    if (keptSet.has(w1) && (keptSet.has(w2) || /^\d{1,4}$/.test(w2))) {
      addCand(`${w1} ${w2}`);
    }
  }

  return candidates;
}

export function jaroWinkler(s1: string, s2: string): number {
  if (s1 === s2) return 1.0;
  const len1 = s1.length;
  const len2 = s2.length;
  if (len1 === 0 || len2 === 0) return 0.0;

  const matchDist = Math.max(0, Math.floor(Math.max(len1, len2) / 2) - 1);
  const s1Matches = new Array<boolean>(len1).fill(false);
  const s2Matches = new Array<boolean>(len2).fill(false);
  let matches = 0;

  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchDist);
    const end = Math.min(i + matchDist + 1, len2);
    for (let j = start; j < end; j++) {
      if (!s2Matches[j] && s1[i] === s2[j]) {
        s1Matches[i] = true;
        s2Matches[j] = true;
        matches++;
        break;
      }
    }
  }

  if (matches === 0) return 0.0;

  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < len1; i++) {
    if (s1Matches[i]) {
      while (!s2Matches[k]) k++;
      if (s1[i] !== s2[k]) transpositions++;
      k++;
    }
  }

  const jaro =
    (matches / len1 + matches / len2 + (matches - transpositions / 2) / matches) / 3;

  let prefix = 0;
  const limit = Math.min(4, len1, len2);
  for (let i = 0; i < limit; i++) {
    if (s1[i] === s2[i]) prefix++;
    else break;
  }

  return jaro + prefix * 0.1 * (1.0 - jaro);
}

export function levenshteinRatio(s1: string, s2: string): number {
  if (s1 === s2) return 1.0;
  const len1 = s1.length;
  const len2 = s2.length;
  if (len1 === 0 || len2 === 0) return 0.0;

  let prev = Array.from({ length: len2 + 1 }, (_, i) => i);
  for (let i = 1; i <= len1; i++) {
    const curr = [i];
    const c1 = s1[i - 1];
    for (let j = 1; j <= len2; j++) {
      const c2 = s2[j - 1];
      const cost = c1 === c2 ? 0 : 1;
      curr.push(Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost));
    }
    prev = curr;
  }
  const dist = prev[len2];
  return 1.0 - dist / Math.max(len1, len2);
}

export function similarityScore(a: string, b: string): number {
  const na = normalizeText(a).replace(/-/g, ' ');
  const nb = normalizeText(b).replace(/-/g, ' ');
  if (!na || !nb) return 0.0;
  return 0.55 * jaroWinkler(na, nb) + 0.45 * levenshteinRatio(na, nb);
}

export function matchOcrText(
  ocrText: string,
  medicines: MedicineRecord[],
  config?: Partial<MatcherConfig>
): MatchResult {
  const cfg: MatcherConfig = { ...DEFAULT_MATCHER_CONFIG, ...config };
  const boilerplateSet = new Set(cfg.boilerplateTokens);
  const candidates = extractCandidates(ocrText, boilerplateSet);

  if (candidates.length === 0) {
    return { outcome: 'not_found', candidatesExtracted: [], matches: [] };
  }

  const scored: MatchResultItem[] = [];
  for (const med of medicines) {
    let bestScore = 0;
    let bestBrand = med.brand_names[0] || med.molecule;
    let bestToken = '';

    for (const brand of med.brand_names) {
      const normBrand = normalizeText(brand).replace(/-/g, ' ');
      const brandPrimary = normBrand.replace(/\s+\d+$/, '').trim();
      for (const cand of candidates) {
        const sFull = similarityScore(cand, normBrand);
        const sPrim =
          brandPrimary !== normBrand ? similarityScore(cand, brandPrimary) * 0.96 : 0;
        const score = Math.max(sFull, sPrim);
        if (score > bestScore) {
          bestScore = score;
          bestBrand = brand;
          bestToken = cand;
        }
      }
    }

    const molNorm = normalizeText(med.molecule);
    if (molNorm && candidates.some((c) => similarityScore(c, molNorm) >= 0.88)) {
      bestScore = Math.min(1.0, bestScore + 0.04);
    }

    if (bestScore >= cfg.minCandidateThreshold) {
      scored.push({
        medicine: med,
        score: Math.round(bestScore * 10000) / 10000,
        matchedBrand: bestBrand,
        matchedToken: bestToken,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top3 = scored.slice(0, 3);

  if (top3.length === 0) {
    return { outcome: 'not_found', candidatesExtracted: candidates, matches: [] };
  }

  const top1Score = top3[0].score;
  const top2Score = top3.length > 1 ? top3[1].score : 0;
  const margin = top1Score - top2Score;

  const outcome: MatchOutcome =
    top1Score >= cfg.singleConfirmThreshold && margin >= cfg.singleConfirmMargin
      ? 'single_confirm'
      : 'top3';

  return {
    outcome,
    candidatesExtracted: candidates,
    matches: top3,
  };
}
