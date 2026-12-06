export type ReviewStatus =
  | 'UNVERIFIED_SAMPLE'
  | 'DRAFT'
  | 'PEER_CHECKED'
  | 'EXPERT_REVIEWED';

export type LanguageCode = 'en' | 'kn';

export interface SourceRecord {
  id: string;
  title: string;
  publisher: string;
  url: string;
  accessed_on: string;
  section: string;
}

export interface MedicineRecord {
  id: string;
  brand_names: string[];
  molecule: string;
  strength: string;
  form: string;
  purpose_en: string;
  purpose_kn: string;
  timing_en: string;
  timing_kn: string;
  precautions_en: string[];
  precautions_kn: string[];
  warning_signs_en: string[];
  warning_signs_kn: string[];
  source_ids: string[];
  review_status: ReviewStatus;
  reviewed_by: string;
  reviewed_at: string;
}

export interface InteractionRecord {
  id: string;
  molecule_a: string;
  molecule_b: string;
  severity: 'major' | 'moderate';
  plain_advice_en: string;
  plain_advice_kn: string;
  source_ids: string[];
  review_status: ReviewStatus;
}

export interface CuratedBundle {
  build_mode: 'debug' | 'release';
  sources: SourceRecord[];
  medicines: MedicineRecord[];
  interactions: InteractionRecord[];
}

export interface ExplainStatement {
  text: string;
  source_id: string;
}

export interface ExplainSections {
  purpose: ExplainStatement[];
  timing: ExplainStatement[];
  precautions: ExplainStatement[];
  warning_signs: ExplainStatement[];
}

export interface ExplainResponse {
  medicine_id: string;
  lang: LanguageCode;
  sections: ExplainSections;
  source_ids: string[];
  mode: 'llm' | 'template';
  validation_reason?: string;
}

export interface DetectedInteraction {
  interaction: InteractionRecord;
  medicineA: MedicineRecord;
  medicineB: MedicineRecord;
}
