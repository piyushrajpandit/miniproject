#!/usr/bin/env python3
"""
Validates curated CSV/JSON files for AushadhiMitra.
Fails fast on:
1. Missing source_ids
2. Unknown source_id
3. Empty required field
4. Duplicate brand name across different molecules
5. Interaction referencing unknown molecule (or identical molecules)
6. Invalid review_status or severity
"""
import argparse
import csv
import json
import sys
from pathlib import Path
from typing import Any

VALID_REVIEW_STATUSES = {
    "UNVERIFIED_SAMPLE",
    "DRAFT",
    "PEER_CHECKED",
    "EXPERT_REVIEWED",
}
VALID_SEVERITIES = {"major", "moderate"}


def _split_pipe(val: str) -> list[str]:
    return [item.strip() for item in (val or "").split("|") if item.strip()]


def load_csv_dataset(data_dir: Path) -> dict[str, list[dict[str, Any]]]:
    sources_path = data_dir / "sources.csv"
    meds_path = data_dir / "medicines.csv"
    ints_path = data_dir / "interactions.csv"

    with sources_path.open("r", encoding="utf-8-sig", newline="") as f:
        sources = [dict(row) for row in csv.DictReader(f)]

    medicines: list[dict[str, Any]] = []
    with meds_path.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            medicines.append(
                {
                    "id": (row.get("id") or "").strip(),
                    "brand_names": _split_pipe(row.get("brand_names") or ""),
                    "molecule": (row.get("molecule") or "").strip(),
                    "strength": (row.get("strength") or "").strip(),
                    "form": (row.get("form") or "").strip(),
                    "purpose_en": (row.get("purpose_en") or "").strip(),
                    "purpose_kn": (row.get("purpose_kn") or "").strip(),
                    "timing_en": (row.get("timing_en") or "").strip(),
                    "timing_kn": (row.get("timing_kn") or "").strip(),
                    "precautions_en": _split_pipe(row.get("precautions_en") or ""),
                    "precautions_kn": _split_pipe(row.get("precautions_kn") or ""),
                    "warning_signs_en": _split_pipe(row.get("warning_signs_en") or ""),
                    "warning_signs_kn": _split_pipe(row.get("warning_signs_kn") or ""),
                    "source_ids": _split_pipe(row.get("source_ids") or ""),
                    "review_status": (row.get("review_status") or "").strip(),
                    "reviewed_by": (row.get("reviewed_by") or "").strip(),
                    "reviewed_at": (row.get("reviewed_at") or "").strip(),
                }
            )

    interactions: list[dict[str, Any]] = []
    with ints_path.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            interactions.append(
                {
                    "id": (row.get("id") or "").strip(),
                    "molecule_a": (row.get("molecule_a") or "").strip(),
                    "molecule_b": (row.get("molecule_b") or "").strip(),
                    "severity": (row.get("severity") or "").strip(),
                    "plain_advice_en": (row.get("plain_advice_en") or "").strip(),
                    "plain_advice_kn": (row.get("plain_advice_kn") or "").strip(),
                    "source_ids": _split_pipe(row.get("source_ids") or ""),
                    "review_status": (row.get("review_status") or "").strip(),
                }
            )

    return {
        "sources": sources,
        "medicines": medicines,
        "interactions": interactions,
    }


def validate_dataset(dataset: dict[str, list[dict[str, Any]]]) -> list[str]:
    errors: list[str] = []
    sources = dataset.get("sources", [])
    medicines = dataset.get("medicines", [])
    interactions = dataset.get("interactions", [])

    source_ids_seen: set[str] = set()
    for idx, src in enumerate(sources):
        sid = (src.get("id") or "").strip()
        if not sid:
            errors.append(f"Source row {idx + 1}: empty id")
            continue
        if sid in source_ids_seen:
            errors.append(f"Source '{sid}': duplicate source id")
        source_ids_seen.add(sid)
        for req in ("title", "publisher", "url", "accessed_on", "section"):
            if not (src.get(req) or "").strip():
                errors.append(f"Source '{sid}': empty required field '{req}'")

    med_ids_seen: set[str] = set()
    brand_to_molecule: dict[str, str] = {}
    known_molecules: set[str] = set()

    required_med_strings = (
        "id",
        "molecule",
        "strength",
        "form",
        "purpose_en",
        "purpose_kn",
        "timing_en",
        "timing_kn",
        "review_status",
    )
    required_med_lists = (
        "brand_names",
        "precautions_en",
        "precautions_kn",
        "warning_signs_en",
        "warning_signs_kn",
        "source_ids",
    )

    for idx, med in enumerate(medicines):
        mid = (med.get("id") or "").strip() or f"row_{idx + 1}"
        if mid in med_ids_seen:
            errors.append(f"Medicine '{mid}': duplicate medicine id")
        med_ids_seen.add(mid)

        for field in required_med_strings:
            if not (med.get(field) or "").strip():
                errors.append(f"Medicine '{mid}': empty required field '{field}'")

        for field in required_med_lists:
            items = med.get(field) or []
            if not isinstance(items, list) or len(items) == 0 or any(not str(x).strip() for x in items):
                errors.append(f"Medicine '{mid}': missing or empty required list '{field}'")

        status = (med.get("review_status") or "").strip()
        if status and status not in VALID_REVIEW_STATUSES:
            errors.append(f"Medicine '{mid}': invalid review_status '{status}'")

        for sid in med.get("source_ids") or []:
            if sid not in source_ids_seen:
                errors.append(f"Medicine '{mid}': unknown source_id '{sid}'")

        molecule = (med.get("molecule") or "").strip()
        if molecule:
            known_molecules.add(molecule.lower())
            for brand in med.get("brand_names") or []:
                norm_brand = brand.strip().lower()
                if not norm_brand:
                    continue
                prev_mol = brand_to_molecule.get(norm_brand)
                if prev_mol and prev_mol.lower() != molecule.lower():
                    errors.append(
                        f"Medicine '{mid}': duplicate brand '{brand}' across molecules ('{prev_mol}' vs '{molecule}')"
                    )
                brand_to_molecule[norm_brand] = molecule

    int_ids_seen: set[str] = set()
    for idx, inter in enumerate(interactions):
        iid = (inter.get("id") or "").strip() or f"row_{idx + 1}"
        if iid in int_ids_seen:
            errors.append(f"Interaction '{iid}': duplicate interaction id")
        int_ids_seen.add(iid)

        for field in ("id", "molecule_a", "molecule_b", "severity", "plain_advice_en", "plain_advice_kn", "review_status"):
            if not (inter.get(field) or "").strip():
                errors.append(f"Interaction '{iid}': empty required field '{field}'")

        if not (inter.get("source_ids") or []):
            errors.append(f"Interaction '{iid}': missing source_ids")
        for sid in inter.get("source_ids") or []:
            if sid not in source_ids_seen:
                errors.append(f"Interaction '{iid}': unknown source_id '{sid}'")

        sev = (inter.get("severity") or "").strip()
        if sev and sev not in VALID_SEVERITIES:
            errors.append(f"Interaction '{iid}': invalid severity '{sev}'")

        status = (inter.get("review_status") or "").strip()
        if status and status not in VALID_REVIEW_STATUSES:
            errors.append(f"Interaction '{iid}': invalid review_status '{status}'")

        mol_a = (inter.get("molecule_a") or "").strip()
        mol_b = (inter.get("molecule_b") or "").strip()
        if mol_a and mol_a.lower() not in known_molecules:
            errors.append(f"Interaction '{iid}': unknown molecule_a '{mol_a}'")
        if mol_b and mol_b.lower() not in known_molecules:
            errors.append(f"Interaction '{iid}': unknown molecule_b '{mol_b}'")
        if mol_a and mol_b and mol_a.lower() == mol_b.lower():
            errors.append(f"Interaction '{iid}': molecule_a and molecule_b must be distinct")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate AushadhiMitra curated data files.")
    parser.add_argument("--data-dir", default=str(Path(__file__).resolve().parent / "fixtures"))
    parser.add_argument("--json-file", default=None, help="Optional prebuilt JSON bundle to validate")
    args = parser.parse_args()

    if args.json_file:
        dataset = json.loads(Path(args.json_file).read_text(encoding="utf-8"))
    else:
        dataset = load_csv_dataset(Path(args.data_dir))

    errors = validate_dataset(dataset)
    if errors:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f" - {err}", file=sys.stderr)
        return 1

    print(
        f"VALIDATION PASSED: {len(dataset['medicines'])} medicines, "
        f"{len(dataset['interactions'])} interactions, {len(dataset['sources'])} sources."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
