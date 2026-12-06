import type {
  DetectedInteraction,
  InteractionRecord,
  MedicineRecord,
} from '../types';

function pairKey(molA: string, molB: string): string {
  const a = molA.trim().toLowerCase();
  const b = molB.trim().toLowerCase();
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/**
 * Deterministic unordered molecule-pair lookup across a list of saved medicines.
 * Zero LLM calls (Rule H).
 */
export function findInteractionsForMedicines(
  savedMedicines: MedicineRecord[],
  curatedInteractions: InteractionRecord[]
): DetectedInteraction[] {
  if (savedMedicines.length < 2) return [];

  const interactionMap = new Map<string, InteractionRecord>();
  for (const inter of curatedInteractions) {
    interactionMap.set(pairKey(inter.molecule_a, inter.molecule_b), inter);
  }

  const detected: DetectedInteraction[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < savedMedicines.length; i++) {
    for (let j = i + 1; j < savedMedicines.length; j++) {
      const medA = savedMedicines[i];
      const medB = savedMedicines[j];
      if (medA.molecule.toLowerCase() === medB.molecule.toLowerCase()) continue;

      const key = pairKey(medA.molecule, medB.molecule);
      if (seenPairs.has(key)) continue;

      const match = interactionMap.get(key);
      if (match) {
        seenPairs.add(key);
        detected.push({
          interaction: match,
          medicineA: medA,
          medicineB: medB,
        });
      }
    }
  }

  // Major severity first, then moderate
  detected.sort((a, b) => {
    if (a.interaction.severity === b.interaction.severity) return 0;
    return a.interaction.severity === 'major' ? -1 : 1;
  });

  return detected;
}

export function findNewInteractionsForCandidate(
  candidate: MedicineRecord,
  existingList: MedicineRecord[],
  curatedInteractions: InteractionRecord[]
): DetectedInteraction[] {
  const combined = existingList.some((m) => m.id === candidate.id)
    ? existingList
    : [...existingList, candidate];
  return findInteractionsForMedicines(combined, curatedInteractions).filter(
    (d) => d.medicineA.id === candidate.id || d.medicineB.id === candidate.id
  );
}
