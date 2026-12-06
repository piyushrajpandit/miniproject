import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { explainMedicine, GeminiExplainGenerator } from './server/explainService';
import type { CuratedBundle, LanguageCode } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
const BUILD_MODE = (process.env.BUILD_MODE === 'release' ? 'release' : 'debug') as 'debug' | 'release';
const RELEASE_STATUSES = new Set(['PEER_CHECKED', 'EXPERT_REVIEWED']);

function loadBundle(): CuratedBundle {
  const bundlePath = path.resolve(import.meta.dirname, 'src', 'data', 'curated_bundle.json');
  const raw: CuratedBundle = JSON.parse(fs.readFileSync(bundlePath, 'utf-8'));
  if (BUILD_MODE === 'release') {
    const medicines = raw.medicines.filter((m) => RELEASE_STATUSES.has(m.review_status));
    const allowedMols = new Set(medicines.map((m) => m.molecule.toLowerCase()));
    const interactions = raw.interactions.filter(
      (i) =>
        RELEASE_STATUSES.has(i.review_status) &&
        allowedMols.has(i.molecule_a.toLowerCase()) &&
        allowedMols.has(i.molecule_b.toLowerCase())
    );
    const usedSids = new Set(
      [...medicines, ...interactions].flatMap((item) => item.source_ids)
    );
    const sources = raw.sources.filter((s) => usedSids.has(s.id));
    return { build_mode: 'release', medicines, interactions, sources };
  }
  return { ...raw, build_mode: 'debug' };
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const bundle = loadBundle();
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const generator =
    apiKey && apiKey !== 'MY_GEMINI_API_KEY' ? new GeminiExplainGenerator(apiKey) : null;

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      build_mode: bundle.build_mode,
      model_name: GEMINI_MODEL,
      llm_configured: Boolean(generator),
    });
  });

  app.get('/api/bundle', (_req, res) => {
    res.json(bundle);
  });

  // Privacy R5: Accepts ONLY { medicine_id, lang } — zero photos, zero PII
  app.post('/api/explain', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const medicineId = typeof body?.medicine_id === 'string' ? body.medicine_id.trim() : '';
    const langRaw = typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : 'en';
    const lang: LanguageCode = langRaw === 'kn' ? 'kn' : 'en';

    if (!medicineId) {
      res.status(400).json({ error: 'medicine_id is required' });
      return;
    }

    const record = bundle.medicines.find((m) => m.id === medicineId);
    if (!record) {
      res.status(404).json({ error: 'Medicine not found in active curated dataset' });
      return;
    }

    const result = await explainMedicine({
      record,
      lang,
      allMedicines: bundle.medicines,
      generator,
      modelName: GEMINI_MODEL,
      timeoutMs: 8000,
    });

    res.json(result);
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AushadhiMitra server listening on http://localhost:${PORT} (mode=${BUILD_MODE}, model=${GEMINI_MODEL})`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
