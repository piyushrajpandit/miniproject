# AushadhiMitra Safety Design

This document details how Rules **R1–R7** are enforced architecturally across the client, backend API, and data pipeline.

## Rule Enforcement Matrix

- **R1 — Grounded Database Only**: All clinical statements originate in the curated dataset (`data/build/aushadhimitra.db` / `src/data/curated_bundle.json`). Gemini acts strictly as a communication/simplification layer via `POST /api/explain` with `systemInstruction: "Use only the supplied text. Do not add, diagnose, or advise."`
- **R2 — No Fabricated Clinical Data**: Demo fixtures in `data/fixtures/` use clearly fictional medicines (`Testamol 500`, `Demovir 200`, etc.) marked `UNVERIFIED_SAMPLE`. Release builds (`BUILD_MODE=release` or `build_db.py --release`) serve only `PEER_CHECKED` or `EXPERT_REVIEWED` records; debug builds display a prominent red `UNVERIFIED SAMPLE DATA` banner.
- **R3 — Mandatory Provenance (`source_ids`)**: `data/validate_data.py` fails if any medicine or interaction lacks `source_ids` or references an unknown source. Every rendered section displays its `source_id`, and the **Source** modal lists full citation metadata.
- **R4 — Deterministic Output Validator + Template Fallback**: Every Gemini JSON response passes `server/validator.ts` before reaching the client:
  - Normalizes Kannada digits (`೦-೯`) to ASCII (`0-9`) and rejects any numeric token absent from the curated section or medicine strength.
  - Rejects foreign/hallucinated drug names not in the record's brand/molecule allowlist.
  - Rejects English and Kannada diagnostic or prescriptive phrases (`"stop taking"`, `"increase the dose"`, `"you have"`, `"I recommend"`, `"diagnos*"`, `"ನಿಲ್ಲಿಸಿ"`, `"ಡೋಸ್ ಹೆಚ್ಚಿಸಿ"`, `"ರೋಗನಿರ್ಣಯ"`).
  - Rejects unknown `source_id` values or missing sections (`purpose`, `timing`, `precautions`, `warning_signs`).
  - On any failure or 8-second timeout, both server and client fall back deterministically to verified template text (`mode: "template"`).
- **R5 — Strict On-Device Privacy**: Image preprocessing (Canvas grayscale/contrast) and OCR (`tesseract.js`) run strictly in the browser. Photos never leave the device. `POST /api/explain` accepts only `{ medicine_id, lang }`. Personal medicine lists live solely in on-device `localStorage` with zero accounts, PII, or analytics.
- **R6 — Explicit User Confirmation**: High-confidence matches (`score >= 0.90`, `margin >= 0.05`) ask *"Is this X?"*; moderate matches (`>= 0.60`) present a Top-3 picker; low scores (`< 0.60`) route to **Not in Database**. The app never auto-accepts a scanned strip.
- **R7 — Persistent & Spoken Disclaimer**: *"Informational aid only. Not a substitute for a doctor or pharmacist."* appears on every Result and Not-Found screen and is spoken on first launch.
