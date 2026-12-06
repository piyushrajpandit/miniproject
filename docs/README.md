# AushadhiMitra

Voice-based multilingual (English & Kannada) medicine information assistant designed for elderly accessibility, strict clinical grounding, and on-device privacy.

## Architecture Overview

- **On-Device Client (`src/`)**: React + Tailwind CSS mobile-first web app with HTML5 Canvas preprocessing, `tesseract.js` on-device OCR, deterministic fuzzy brand matching (`src/lib/matcher.ts`), Web Speech API `TtsService` (`en-IN` / `kn-IN`), `localStorage` My Medicine List, and deterministic unordered molecule-pair interaction checking.
- **Backend API (`server.ts`, `server/`)**: Express + Vite server exposing `POST /api/explain` (`{ medicine_id, lang }` only), configurable `GEMINI_MODEL` via `@google/genai`, strict output validator (`server/validator.ts`), 8-second timeout, and automatic verified template fallback.
- **Data Pipeline (`data/`)**: Schema, CSV entry templates, fictional fixtures (`Testamol 500`, `Demovir`), `validate_data.py`, and `build_db.py` (producing SQLite DB + JSON bundle).
- **Evaluation & Usability (`eval/`, `docs/`)**: Accuracy, interaction recall/false-alert evaluation, faithfulness audit CSV generator, and elder usability test kit.

## Quick Start

1. Configure environment variables (optional for offline/template mode; required for live Gemini simplification):
   ```bash
   cp .env.example .env
   # Set GEMINI_API_KEY and optional GEMINI_MODEL (default: gemini-4-hydrogen)
   ```
2. Validate fixtures and build the curated database:
   ```bash
   python3 data/validate_data.py
   python3 data/build_db.py
   ```
   For production/release filtering (`PEER_CHECKED` or `EXPERT_REVIEWED` only):
   ```bash
   python3 data/build_db.py --release
   ```
3. Run the development server on port 3000:
   ```bash
   npm run dev
   ```
4. Run all automated tests (Python validator & shared matcher + TypeScript matcher, adversarial explain validator, and interaction tests):
   ```bash
   npm test
   ```
5. Run evaluation metrics & export the faithfulness audit checklist:
   ```bash
   python3 eval/run_eval.py
   ```
