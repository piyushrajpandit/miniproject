import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  findInteractionsForMedicines,
  findNewInteractionsForCandidate,
} from '../src/lib/interactions';
import type { CuratedBundle } from '../src/types';

const root = path.resolve(import.meta.dirname, '..');
const bundle: CuratedBundle = JSON.parse(
  fs.readFileSync(path.join(root, 'src', 'data', 'curated_bundle.json'), 'utf-8')
);

const testamol = bundle.medicines.find((m) => m.id === 'MED_TESTAMOL_500')!;
const demovir = bundle.medicines.find((m) => m.id === 'MED_DEMOVIR_200')!;
const samplepro = bundle.medicines.find((m) => m.id === 'MED_SAMPLEPRO_10')!;
const fictizol = bundle.medicines.find((m) => m.id === 'MED_FICTIZOL_40')!;

test('detects unordered major interaction pair (Fictimol + Pseudovir)', () => {
  const forward = findInteractionsForMedicines([testamol, demovir], bundle.interactions);
  const reverse = findInteractionsForMedicines([demovir, testamol], bundle.interactions);
  assert.equal(forward.length, 1);
  assert.equal(reverse.length, 1);
  assert.equal(forward[0].interaction.severity, 'major');
  assert.equal(forward[0].interaction.id, 'INT_FIXTURE_01');
});

test('sorts major interactions before moderate interactions', () => {
  const alerts = findInteractionsForMedicines(
    [samplepro, fictizol, testamol, demovir],
    bundle.interactions
  );
  assert.equal(alerts.length, 2);
  assert.equal(alerts[0].interaction.severity, 'major');
  assert.equal(alerts[1].interaction.severity, 'moderate');
});

test('returns empty when non-interacting medicines are saved', () => {
  const alerts = findInteractionsForMedicines([testamol, samplepro], bundle.interactions);
  assert.equal(alerts.length, 0);
});

test('findNewInteractionsForCandidate only returns interactions involving candidate', () => {
  const alerts = findNewInteractionsForCandidate(
    demovir,
    [testamol, samplepro, fictizol],
    bundle.interactions
  );
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].interaction.id, 'INT_FIXTURE_01');
});
