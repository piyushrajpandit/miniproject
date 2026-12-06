# AushadhiMitra Curated Data Guide

This directory contains the schema, CSV entry templates, fictional demo fixtures, and build/validation scripts for AushadhiMitra.

## Important Clinical Integrity Rules

- **Never fabricate clinical content or sources.** All demo records in `fixtures/` use clearly fictional medicines (`Testamol 500`, `Demovir`, etc.) and carry `review_status = UNVERIFIED_SAMPLE`.
- **Release vs. Debug:** Release builds (`--release`) serve **only** `PEER_CHECKED` or `EXPERT_REVIEWED` records. Debug builds include `UNVERIFIED_SAMPLE` / `DRAFT` records and trigger a red warning banner in the UI.
- **Pipe Delimiter (`|`):** Multi-value CSV fields (`brand_names`, `precautions_en`, `precautions_kn`, `warning_signs_en`, `warning_signs_kn`, `source_ids`) use `|` as the separator.

## Workflow for the Clinical Curation Team

1. Copy the files from `templates/` into a working folder (e.g. `data/verified/`) and populate all 300 medicines, 60 interaction pairs, and verified `sources.csv` entries.
2. Validate the dataset before building:
   ```bash
   python3 data/validate_data.py --data-dir data/verified
   ```
3. Build the SQLite database and app JSON bundle:
   ```bash
   python3 data/build_db.py --data-dir data/verified --release
   ```
