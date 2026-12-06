import { GoogleGenAI, Type } from '@google/genai';
import type {
  ExplainResponse,
  ExplainSections,
  LanguageCode,
  MedicineRecord,
} from '../src/types';
import { buildTemplateResponse, validateExplainSections } from './validator';

export interface LlmExplainGenerator {
  generate(
    record: MedicineRecord,
    lang: LanguageCode,
    modelName: string,
    signal: AbortSignal
  ): Promise<ExplainSections>;
}

const SYSTEM_INSTRUCTION =
  'Use only the supplied text. Do not add, diagnose, or advise. ' +
  'Simplify and communicate clearly in the requested target language while keeping all numbers, doses, units, and source_ids strictly faithful to the supplied record.';

const EXPLAIN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: ['purpose', 'timing', 'precautions', 'warning_signs'],
  properties: {
    purpose: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['text', 'source_id'],
        properties: {
          text: { type: Type.STRING },
          source_id: { type: Type.STRING },
        },
      },
    },
    timing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['text', 'source_id'],
        properties: {
          text: { type: Type.STRING },
          source_id: { type: Type.STRING },
        },
      },
    },
    precautions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['text', 'source_id'],
        properties: {
          text: { type: Type.STRING },
          source_id: { type: Type.STRING },
        },
      },
    },
    warning_signs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['text', 'source_id'],
        properties: {
          text: { type: Type.STRING },
          source_id: { type: Type.STRING },
        },
      },
    },
  },
};

export function isGemini4Series(modelName: string): boolean {
  return /^gemini-4/i.test(modelName.trim());
}

export class GeminiExplainGenerator implements LlmExplainGenerator {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  async generate(
    record: MedicineRecord,
    lang: LanguageCode,
    modelName: string,
    signal: AbortSignal
  ): Promise<ExplainSections> {
    const targetLanguageName = lang === 'kn' ? 'Kannada' : 'English';
    const suppliedRecord = {
      id: record.id,
      brand_names: record.brand_names,
      molecule: record.molecule,
      strength: record.strength,
      form: record.form,
      purpose: lang === 'kn' ? record.purpose_kn : record.purpose_en,
      timing: lang === 'kn' ? record.timing_kn : record.timing_en,
      precautions: lang === 'kn' ? record.precautions_kn : record.precautions_en,
      warning_signs: lang === 'kn' ? record.warning_signs_kn : record.warning_signs_en,
      allowed_source_ids: record.source_ids,
    };

    const prompt =
      `Target Language: ${targetLanguageName} (${lang}).\n` +
      `Rewrite the supplied fields in warm, simple, elderly-friendly ${targetLanguageName} using ONLY the facts below.\n` +
      `Every item must include a valid source_id from allowed_source_ids.\n` +
      `Supplied Record:\n${JSON.stringify(suppliedRecord, null, 2)}`;

    const config: Record<string, unknown> = {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: EXPLAIN_RESPONSE_SCHEMA,
      seed: 42,
    };

    // Gemini 4 models reject temperature; earlier families accept temperature: 0
    if (!isGemini4Series(modelName)) {
      config.temperature = 0;
    }

    const requestPromise = this.ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config,
    });

    const abortPromise = new Promise<never>((_, reject) => {
      if (signal.aborted) {
        reject(new Error('Gemini request aborted/timed out'));
        return;
      }
      signal.addEventListener(
        'abort',
        () => reject(new Error('Gemini request aborted/timed out')),
        { once: true }
      );
    });

    const response = await Promise.race([requestPromise, abortPromise]);
    const raw = (response.text ?? '').trim();
    if (!raw) {
      throw new Error('Empty response from Gemini');
    }
    return JSON.parse(raw) as ExplainSections;
  }
}

export async function explainMedicine(opts: {
  record: MedicineRecord;
  lang: LanguageCode;
  allMedicines: MedicineRecord[];
  generator: LlmExplainGenerator | null;
  modelName: string;
  timeoutMs?: number;
}): Promise<ExplainResponse> {
  const { record, lang, allMedicines, generator, modelName, timeoutMs = 8000 } = opts;

  if (!generator) {
    return buildTemplateResponse(record, lang, 'No Gemini API key configured; using verified template');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const sections = await generator.generate(record, lang, modelName, controller.signal);
    const check = validateExplainSections(sections, record, lang, allMedicines);
    if (!check.valid) {
      return buildTemplateResponse(record, lang, check.reason);
    }

    const usedSourceIds = Array.from(
      new Set([
        ...sections.purpose.map((s) => s.source_id),
        ...sections.timing.map((s) => s.source_id),
        ...sections.precautions.map((s) => s.source_id),
        ...sections.warning_signs.map((s) => s.source_id),
      ])
    );

    return {
      medicine_id: record.id,
      lang,
      sections,
      source_ids: usedSourceIds,
      mode: 'llm',
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Gemini generation failed';
    return buildTemplateResponse(record, lang, reason);
  } finally {
    clearTimeout(timer);
  }
}
