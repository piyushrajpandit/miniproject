#!/usr/bin/env python3
"""
Builds the curated SQLite database and JSON bundle from validated CSV files.
Release builds include only PEER_CHECKED or EXPERT_REVIEWED records.
Debug builds include all records and tag build_mode="debug".
"""
import argparse
import json
import sqlite3
import sys
from pathlib import Path

from validate_data import load_csv_dataset, validate_dataset

RELEASE_STATUSES = {"PEER_CHECKED", "EXPERT_REVIEWED"}


def build_sqlite(dataset: dict, out_db: Path, release_only: bool) -> dict:
    medicines = [
        m for m in dataset["medicines"]
        if (not release_only or m["review_status"] in RELEASE_STATUSES)
    ]
    med_molecules = {m["molecule"].lower() for m in medicines}
    interactions = [
        i for i in dataset["interactions"]
        if (
            (not release_only or i["review_status"] in RELEASE_STATUSES)
            and i["molecule_a"].lower() in med_molecules
            and i["molecule_b"].lower() in med_molecules
        )
    ]
    used_sids = {
        sid
        for record in (*medicines, *interactions)
        for sid in record["source_ids"]
    }
    sources = [s for s in dataset["sources"] if s["id"] in used_sids]

    out_db.parent.mkdir(parents=True, exist_ok=True)
    if out_db.exists():
        out_db.unlink()

    conn = sqlite3.connect(str(out_db))
    try:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE sources (
              id TEXT PRIMARY KEY,
              title TEXT NOT NULL,
              publisher TEXT NOT NULL,
              url TEXT NOT NULL,
              accessed_on TEXT NOT NULL,
              section TEXT NOT NULL
            );
            CREATE TABLE medicines (
              id TEXT PRIMARY KEY,
              brand_names_json TEXT NOT NULL,
              molecule TEXT NOT NULL,
              strength TEXT NOT NULL,
              form TEXT NOT NULL,
              purpose_en TEXT NOT NULL,
              purpose_kn TEXT NOT NULL,
              timing_en TEXT NOT NULL,
              timing_kn TEXT NOT NULL,
              precautions_en_json TEXT NOT NULL,
              precautions_kn_json TEXT NOT NULL,
              warning_signs_en_json TEXT NOT NULL,
              warning_signs_kn_json TEXT NOT NULL,
              source_ids_json TEXT NOT NULL,
              review_status TEXT NOT NULL,
              reviewed_by TEXT NOT NULL,
              reviewed_at TEXT NOT NULL
            );
            CREATE TABLE interactions (
              id TEXT PRIMARY KEY,
              molecule_a TEXT NOT NULL,
              molecule_b TEXT NOT NULL,
              severity TEXT NOT NULL,
              plain_advice_en TEXT NOT NULL,
              plain_advice_kn TEXT NOT NULL,
              source_ids_json TEXT NOT NULL,
              review_status TEXT NOT NULL
            );
            """
        )

        for s in sources:
            cur.execute(
                "INSERT INTO sources VALUES (?, ?, ?, ?, ?, ?)",
                (s["id"], s["title"], s["publisher"], s["url"], s["accessed_on"], s["section"]),
            )
        for m in medicines:
            cur.execute(
                "INSERT INTO medicines VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    m["id"],
                    json.dumps(m["brand_names"], ensure_ascii=False),
                    m["molecule"],
                    m["strength"],
                    m["form"],
                    m["purpose_en"],
                    m["purpose_kn"],
                    m["timing_en"],
                    m["timing_kn"],
                    json.dumps(m["precautions_en"], ensure_ascii=False),
                    json.dumps(m["precautions_kn"], ensure_ascii=False),
                    json.dumps(m["warning_signs_en"], ensure_ascii=False),
                    json.dumps(m["warning_signs_kn"], ensure_ascii=False),
                    json.dumps(m["source_ids"], ensure_ascii=False),
                    m["review_status"],
                    m["reviewed_by"],
                    m["reviewed_at"],
                ),
            )
        for i in interactions:
            cur.execute(
                "INSERT INTO interactions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    i["id"],
                    i["molecule_a"],
                    i["molecule_b"],
                    i["severity"],
                    i["plain_advice_en"],
                    i["plain_advice_kn"],
                    json.dumps(i["source_ids"], ensure_ascii=False),
                    i["review_status"],
                ),
            )
        conn.commit()
    finally:
        conn.close()

    return {
        "build_mode": "release" if release_only else "debug",
        "sources": sources,
        "medicines": medicines,
        "interactions": interactions,
    }


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Build SQLite DB and JSON bundle for AushadhiMitra.")
    parser.add_argument("--data-dir", default=str(root / "data" / "fixtures"))
    parser.add_argument("--out-db", default=str(root / "data" / "build" / "aushadhimitra.db"))
    parser.add_argument("--out-json", default=str(root / "src" / "data" / "curated_bundle.json"))
    parser.add_argument("--release", action="store_true", help="Serve PEER_CHECKED or EXPERT_REVIEWED only")
    args = parser.parse_args()

    dataset = load_csv_dataset(Path(args.data_dir))
    errors = validate_dataset(dataset)
    if errors:
        print("Cannot build DB: validation errors detected:", file=sys.stderr)
        for err in errors:
            print(f" - {err}", file=sys.stderr)
        return 1

    bundle = build_sqlite(dataset, Path(args.out_db), release_only=args.release)
    out_json = Path(args.out_json)
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(bundle, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(
        f"BUILT ({bundle['build_mode']}): {len(bundle['medicines'])} medicines, "
        f"{len(bundle['interactions'])} interactions -> {args.out_db} & {args.out_json}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
