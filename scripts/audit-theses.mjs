/**
 * Auditoría matemática automática del Banco de 36 Tesis (Cobertura + Entropía + Peso UdeSA).
 * Garantiza que la Brújula Adaptativa solo priorice tesis con respaldo real y alto poder discriminador.
 */

import { THESES_BANK, THESES_MATRIX } from '../src/data/thesesBank.js';

const CANDIDATE_IDS = Object.keys(THESES_MATRIX);
const N = CANDIDATE_IDS.length;

function calcEntropy(favor, contra, matizado) {
  const total = favor + contra + matizado;
  if (total === 0) return 0;
  // Entropía de Shannon normalizada (0..1) sobre las 3 clases (o 2 principales)
  const probs = [favor / total, contra / total, matizado / total].filter((p) => p > 0);
  const raw = -probs.reduce((acc, p) => acc + p * Math.log2(p), 0);
  // Bonus si divide realmente entre +1 y -1 (no solo +1 y 0)
  const hasPolarSplit = favor > 0 && contra > 0 ? 1 : 0.35;
  return Math.min(1, (raw / Math.log2(3)) * hasPolarSplit);
}

const rows = THESES_BANK.map((t) => {
  let favor = 0;
  let contra = 0;
  let matizado = 0;
  for (const cid of CANDIDATE_IDS) {
    const entry = THESES_MATRIX[cid]?.[t.id];
    if (!entry) continue;
    if (entry[0] === 1) favor += 1;
    else if (entry[0] === -1) contra += 1;
    else if (entry[0] === 0) matizado += 1;
  }
  const covered = favor + contra + matizado;
  const coverage = covered / N;
  const entropy = calcEntropy(favor, contra, matizado);
  const quality = Math.round(coverage * entropy * (t.udesaWeight || 1) * 100);
  return { id: t.id, category: t.category, covered, favor, contra, matizado, coverage, entropy, quality };
}).sort((a, b) => b.quality - a.quality);

console.log(`\n[Audit Theses] ${THESES_BANK.length} tesis evaluadas sobre ${N} dirigentes:\n`);
console.log('TESIS                        | COB  | +1 | -1 |  0 | ENTR | CALIDAD');
console.log('-----------------------------|------|----|----|----|------|--------');
for (const r of rows) {
  console.log(
    `${r.id.padEnd(28)} | ${String(r.covered).padStart(2)}/${N} | ${String(r.favor).padStart(2)} | ${String(r.contra).padStart(2)} | ${String(r.matizado).padStart(2)} | ${r.entropy.toFixed(2)} | ${String(r.quality).padStart(3)}`,
  );
}

const highQuality = rows.filter((r) => r.covered >= 6 && r.favor > 0 && r.contra > 0);
console.log(`\nTesis activas con división real (+1 y -1) y >=6 dirigentes verificados: ${highQuality.length}/${rows.length}`);
