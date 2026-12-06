import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { matchOcrText } from '../src/lib/matcher';
import type { CuratedBundle } from '../src/types';

const root = path.resolve(import.meta.dirname, '..');
const bundle: CuratedBundle = JSON.parse(
  fs.readFileSync(path.join(root, 'src', 'data', 'curated_bundle.json'), 'utf-8')
);
const vectors = JSON.parse(
  fs.readFileSync(path.join(root, 'shared', 'test_vectors', 'matcher_vectors.json'), 'utf-8')
);

test('TypeScript matcher passes all shared test vectors', () => {
  for (const tc of vectors.cases) {
    const res = matchOcrText(tc.ocrText, bundle.medicines, vectors.config);
    assert.equal(
      res.outcome,
      tc.expectedOutcome,
      `Vector "${tc.name}": expected ${tc.expectedOutcome}, got ${res.outcome} (${JSON.stringify(res.matches.map((m) => [m.medicine.id, m.score]))})`
    );
    if ('expectedTopId' in tc) {
      const topId = res.matches[0]?.medicine.id ?? null;
      assert.equal(topId, tc.expectedTopId, `Vector "${tc.name}" topId mismatch`);
    }
    if ('expectedTopIdsContain' in tc) {
      const ids = res.matches.map((m) => m.medicine.id);
      for (const expectedId of tc.expectedTopIdsContain) {
        assert.ok(ids.includes(expectedId), `Vector "${tc.name}" expected ${expectedId} in ${ids.join(',')}`);
      }
    }
  }
});
