"""
Reference Python fuzzy matcher for AushadhiMitra.
Mirrors src/lib/matcher.ts and passes shared/test_vectors/matcher_vectors.json.
"""
import re
import unicodedata
from typing import Any

DEFAULT_CONFIG = {
    "singleConfirmThreshold": 0.90,
    "singleConfirmMargin": 0.05,
    "minCandidateThreshold": 0.60,
    "boilerplateTokens": [
        "tablets", "tablet", "tab", "tabs", "capsules", "capsule", "cap", "caps",
        "syrup", "suspension", "oral", "solution", "drops", "ip", "bp", "usp",
        "ltd", "limited", "pvt", "private", "pharma", "pharmaceuticals",
        "laboratories", "labs", "india", "healthcare", "mfg", "exp", "batch",
        "mrp", "incl", "taxes", "rx", "only", "schedule", "warning", "store",
        "cool", "dry", "place", "keep", "reach", "children", "each", "film",
        "coated", "uncoated", "contains", "eq", "equivalent", "strip",
    ],
}

DOSE_PATTERN = re.compile(r"^\d+(?:[./]\d+)?(?:mg|mcg|ug|g|gm|ml|iu|%)?$", re.IGNORECASE)
PURE_NUMBER_OR_DATE = re.compile(r"^[\d/.\-:]+$")


def normalize_text(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    lowered = stripped.lower()
    cleaned = re.sub(r"[^a-z0-9\s\-]", " ", lowered)
    return re.sub(r"\s+", " ", cleaned).strip()


def extract_candidates(ocr_text: str, boilerplate: set[str] | None = None) -> list[str]:
    bp = boilerplate if boilerplate is not None else set(DEFAULT_CONFIG["boilerplateTokens"])
    norm = normalize_text(ocr_text)
    if not norm:
        return []

    raw_tokens = norm.split(" ")
    kept_words: list[str] = []
    for tok in raw_tokens:
        t = tok.strip("-")
        if not t or len(t) < 3:
            continue
        if DOSE_PATTERN.match(t) or PURE_NUMBER_OR_DATE.match(t):
            continue
        if t in bp:
            continue
        kept_words.append(t)

    candidates: list[str] = []
    seen: set[str] = set()

    def add_cand(val: str) -> None:
        v = val.strip()
        if v and len(v) >= 3 and v not in seen:
            seen.add(v)
            candidates.append(v)

    for w in kept_words:
        add_cand(w)
        if "-" in w:
            add_cand(w.replace("-", " "))

    # Also build adjacent bigrams to catch "Testamol 500" or two-word brand names
    for i in range(len(raw_tokens) - 1):
        w1 = raw_tokens[i].strip("-")
        w2 = raw_tokens[i + 1].strip("-")
        if w1 in kept_words and (w2 in kept_words or re.match(r"^\d{1,4}$", w2)):
            add_cand(f"{w1} {w2}")

    return candidates


def jaro_winkler(s1: str, s2: str) -> float:
    if s1 == s2:
        return 1.0
    len1, len2 = len(s1), len(s2)
    if len1 == 0 or len2 == 0:
        return 0.0

    match_dist = max(len1, len2) // 2 - 1
    if match_dist < 0:
        match_dist = 0

    s1_matches = [False] * len1
    s2_matches = [False] * len2
    matches = 0
    for i in range(len1):
        start = max(0, i - match_dist)
        end = min(i + match_dist + 1, len2)
        for j in range(start, end):
            if not s2_matches[j] and s1[i] == s2[j]:
                s1_matches[i] = True
                s2_matches[j] = True
                matches += 1
                break

    if matches == 0:
        return 0.0

    transpositions = 0
    k = 0
    for i in range(len1):
        if s1_matches[i]:
            while not s2_matches[k]:
                k += 1
            if s1[i] != s2[k]:
                transpositions += 1
            k += 1

    jaro = (
        matches / len1 + matches / len2 + (matches - transpositions / 2.0) / matches
    ) / 3.0

    prefix = 0
    for i in range(min(4, len1, len2)):
        if s1[i] == s2[i]:
            prefix += 1
        else:
            break

    return jaro + prefix * 0.1 * (1.0 - jaro)


def levenshtein_ratio(s1: str, s2: str) -> float:
    if s1 == s2:
        return 1.0
    len1, len2 = len(s1), len(s2)
    if len1 == 0 or len2 == 0:
        return 0.0
    prev = list(range(len2 + 1))
    for i, c1 in enumerate(s1, start=1):
        curr = [i]
        for j, c2 in enumerate(s2, start=1):
            cost = 0 if c1 == c2 else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    dist = prev[len2]
    return 1.0 - dist / max(len1, len2)


def similarity_score(a: str, b: str) -> float:
    na = normalize_text(a).replace("-", " ")
    nb = normalize_text(b).replace("-", " ")
    if not na or not nb:
        return 0.0
    jw = jaro_winkler(na, nb)
    lev = levenshtein_ratio(na, nb)
    return 0.55 * jw + 0.45 * lev


def match_ocr_text(
    ocr_text: str,
    medicines: list[dict[str, Any]],
    config: dict[str, Any] | None = None,
) -> dict[str, Any]:
    cfg = {**DEFAULT_CONFIG, **(config or {})}
    boilerplate = set(cfg["boilerplateTokens"])
    candidates = extract_candidates(ocr_text, boilerplate)

    if not candidates:
        return {"outcome": "not_found", "candidatesExtracted": [], "matches": []}

    scored: list[dict[str, Any]] = []
    for med in medicines:
        best_score = 0.0
        best_brand = med["brand_names"][0] if med.get("brand_names") else med["molecule"]
        best_token = ""

        # Compare extracted candidates against each brand name (and primary word of brand)
        for brand in med.get("brand_names", []):
            norm_brand = normalize_text(brand).replace("-", " ")
            brand_primary = re.sub(r"\s+\d+$", "", norm_brand).strip()
            for cand in candidates:
                s_full = similarity_score(cand, norm_brand)
                s_prim = similarity_score(cand, brand_primary) * 0.96 if brand_primary != norm_brand else 0.0
                score = max(s_full, s_prim)
                if score > best_score:
                    best_score = score
                    best_brand = brand
                    best_token = cand

        # Small tie-breaker boost if molecule name also appears cleanly in OCR text
        mol_norm = normalize_text(med.get("molecule", ""))
        if mol_norm and any(similarity_score(c, mol_norm) >= 0.88 for c in candidates):
            best_score = min(1.0, best_score + 0.04)

        if best_score >= cfg["minCandidateThreshold"]:
            scored.append(
                {
                    "medicine": med,
                    "score": round(best_score, 4),
                    "matchedBrand": best_brand,
                    "matchedToken": best_token,
                }
            )

    scored.sort(key=lambda x: x["score"], reverse=True)
    top3 = scored[:3]

    if not top3:
        return {"outcome": "not_found", "candidatesExtracted": candidates, "matches": []}

    top1_score = top3[0]["score"]
    top2_score = top3[1]["score"] if len(top3) > 1 else 0.0
    margin = top1_score - top2_score

    if top1_score >= cfg["singleConfirmThreshold"] and margin >= cfg["singleConfirmMargin"]:
        outcome = "single_confirm"
    else:
        outcome = "top3"

    return {
        "outcome": outcome,
        "candidatesExtracted": candidates,
        "matches": top3,
    }
