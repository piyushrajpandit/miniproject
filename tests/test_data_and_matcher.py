import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "data"))
sys.path.insert(0, str(ROOT / "shared"))

from validate_data import load_csv_dataset, validate_dataset  # noqa: E402
from matcher import match_ocr_text  # noqa: E402


class TestDataValidator(unittest.TestCase):
    def setUp(self) -> None:
        self.base = load_csv_dataset(ROOT / "data" / "fixtures")

    def test_valid_fixtures_pass(self) -> None:
        self.assertEqual(validate_dataset(self.base), [])

    def test_missing_source_ids_fails(self) -> None:
        ds = copy.deepcopy(self.base)
        ds["medicines"][0]["source_ids"] = []
        errs = validate_dataset(ds)
        self.assertTrue(any("source_ids" in e for e in errs))

    def test_unknown_source_id_fails(self) -> None:
        ds = copy.deepcopy(self.base)
        ds["medicines"][0]["source_ids"] = ["SRC_DOES_NOT_EXIST"]
        errs = validate_dataset(ds)
        self.assertTrue(any("unknown source_id" in e for e in errs))

    def test_empty_required_field_fails(self) -> None:
        ds = copy.deepcopy(self.base)
        ds["medicines"][0]["purpose_kn"] = ""
        errs = validate_dataset(ds)
        self.assertTrue(any("purpose_kn" in e for e in errs))

    def test_duplicate_brand_across_molecules_fails(self) -> None:
        ds = copy.deepcopy(self.base)
        ds["medicines"][1]["brand_names"].append("Testamol 500")
        errs = validate_dataset(ds)
        self.assertTrue(any("duplicate brand" in e for e in errs))

    def test_interaction_unknown_molecule_fails(self) -> None:
        ds = copy.deepcopy(self.base)
        ds["interactions"][0]["molecule_b"] = "UnknownMoleculeXYZ"
        errs = validate_dataset(ds)
        self.assertTrue(any("unknown molecule_b" in e for e in errs))


class TestSharedMatcherVectors(unittest.TestCase):
    def test_vectors(self) -> None:
        bundle = json.loads((ROOT / "src" / "data" / "curated_bundle.json").read_text(encoding="utf-8"))
        vectors = json.loads((ROOT / "shared" / "test_vectors" / "matcher_vectors.json").read_text(encoding="utf-8"))
        cfg = vectors["config"]
        meds = bundle["medicines"]

        for case in vectors["cases"]:
            with self.subTest(case=case["name"]):
                res = match_ocr_text(case["ocrText"], meds, cfg)
                self.assertEqual(res["outcome"], case["expectedOutcome"], msg=f"Got matches={res['matches']}")
                if "expectedTopId" in case:
                    top_id = res["matches"][0]["medicine"]["id"] if res["matches"] else None
                    self.assertEqual(top_id, case["expectedTopId"])
                if "expectedTopIdsContain" in case:
                    ids = [m["medicine"]["id"] for m in res["matches"]]
                    for expected_id in case["expectedTopIdsContain"]:
                        self.assertIn(expected_id, ids)


if __name__ == "__main__":
    unittest.main()
