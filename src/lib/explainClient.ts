import type {
  ExplainResponse,
  LanguageCode,
  MedicineRecord,
} from '../types';

export function buildClientTemplateResponse(
  record: MedicineRecord,
  lang: LanguageCode,
  reason?: string
): ExplainResponse {
  const defaultSid = record.source_ids[0];
  const isKn = lang === 'kn';

  return {
    medicine_id: record.id,
    lang,
    sections: {
      purpose: [
        {
          text: isKn ? record.purpose_kn : record.purpose_en,
          source_id: defaultSid,
        },
      ],
      timing: [
        {
          text: isKn ? record.timing_kn : record.timing_en,
          source_id: defaultSid,
        },
      ],
      precautions: (isKn ? record.precautions_kn : record.precautions_en).map((text, idx) => ({
        text,
        source_id: record.source_ids[idx % record.source_ids.length],
      })),
      warning_signs: (isKn ? record.warning_signs_kn : record.warning_signs_en).map(
        (text, idx) => ({
          text,
          source_id: record.source_ids[idx % record.source_ids.length],
        })
      ),
    },
    source_ids: [...record.source_ids],
    mode: 'template',
    ...(reason ? { validation_reason: reason } : {}),
  };
}

/**
 * Calls POST /api/explain with ONLY { medicine_id, lang } and an 8-second timeout.
 * Falls back cleanly to on-device template text if unreachable or timed out (Rule G / R5).
 */
export async function fetchExplainWithFallback(
  record: MedicineRecord,
  lang: LanguageCode,
  timeoutMs = 8000
): Promise<ExplainResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ medicine_id: record.id, lang }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return buildClientTemplateResponse(record, lang, `HTTP ${res.status}`);
    }

    const data = (await res.json()) as ExplainResponse;
    if (!data?.sections?.purpose?.length) {
      return buildClientTemplateResponse(record, lang, 'Invalid server payload');
    }
    return data;
  } catch {
    return buildClientTemplateResponse(record, lang, 'Offline or 8s timeout fallback');
  } finally {
    window.clearTimeout(timer);
  }
}
