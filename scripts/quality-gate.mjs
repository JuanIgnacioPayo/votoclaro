/**
 * Quality Gate automático de A Quién Voto (aquienvoto.com.ar).
 * Verifica las reglas asentadas en docs/EDITORIAL_QUALITY_GATES.md antes de publicar:
 *   1) Cero meta-texto interno ("en el cuaderno", "dato oficial faltante", etc.) en expedientes públicos.
 *   2) Detección de posibles alertas de gestión nacional mal atribuidas a dirigentes opositores.
 *   3) Cero textos duplicados entre ejes de un mismo dirigente en compassEvidence.js.
 *   4) Cobertura y entropía mínima en el Banco de Tesis (thesesBank.js).
 *   5) Cero menciones públicas a "VotoClaro" en páginas/componentes visibles (marca = A Quién Voto).
 *
 * Uso: npm run qa
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPASS_EVIDENCE } from '../src/data/compassEvidence.js';
import { ACTIVE_THESES } from '../src/data/akinatorEngine.js';
import { SELF_PERCEPTION } from '../src/data/selfPerception.js';
import { ALL_CURATED_MYTHS } from '../src/data/candidateMyths.js';
import { GENERATED_CANDIDATE_MYTHS } from '../src/data/candidateMyths.generated.js';
import { JUDICIAL_PROFILES, JUDICIAL_STATUS } from '../src/data/judicialCases.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

// 1 & 2) Auditar public/seed/top9-candidates.json
const seedPath = path.join(ROOT, 'public', 'seed', 'top9-candidates.json');
const seedRaw = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const candidates = Array.isArray(seedRaw) ? seedRaw : seedRaw.politicians || seedRaw.candidates || [];

const FORBIDDEN_META_RE = /en el cuaderno|el cuaderno carece|dato oficial faltante|faltan series oficiales|no figuran series/i;
const NATIONAL_EXEC_IDS = new Set(['javier-milei', 'karina-milei', 'patricia-bullrich', 'victoria-villarruel']);
const SUSPICIOUS_NAT_ALERT_RE = /SIPA confirma|CEPA registra|deuda flotante subi[oó]|El Ejecutivo vet[oó]|Naci[oó]n demor[oó]|Pobreza INDEC alcanz[oó]|Pobreza infantil INDEC/i;

for (const pol of candidates) {
  for (const ax of pol.analysis?.axes || []) {
    for (const m of ax.keyMeasures || []) {
      const txt = String(m?.text || '');
      if (FORBIDDEN_META_RE.test(txt)) {
        errors.push(`[META-TEXTO] ${pol.id} (${ax.id}): "${txt.slice(0, 90)}"`);
      }
      if (m?.signal === 'alerta' && !NATIONAL_EXEC_IDS.has(pol.id) && SUSPICIOUS_NAT_ALERT_RE.test(txt)) {
        errors.push(`[ALERTA AJENA] ${pol.id} (${ax.id}): "${txt.slice(0, 90)}"`);
      }
    }
    for (const ev of ax.evidence || []) {
      const txt = String(ev || '');
      if (FORBIDDEN_META_RE.test(txt)) {
        errors.push(`[META-EVIDENCE] ${pol.id} (${ax.id}): "${txt.slice(0, 90)}"`);
      }
    }
  }
}

// 3) Cero duplicados entre ejes en COMPASS_EVIDENCE
for (const [polId, axesObj] of Object.entries(COMPASS_EVIDENCE)) {
  const seen = new Map();
  for (const [axisKey, entry] of Object.entries(axesObj || {})) {
    const st = String(entry?.stance || '').trim();
    if (!st) continue;
    if (seen.has(st)) {
      errors.push(`[DUPLICADO] ${polId}: eje "${axisKey}" repite texto de "${seen.get(st)}"`);
    } else {
      seen.set(st, axisKey);
    }
  }
}

// 4) Salud del banco de tesis activas
if (ACTIVE_THESES.length < 18) {
  warnings.push(`[TESIS] Solo ${ACTIVE_THESES.length} tesis activas (recomendado >= 18).`);
}

// 4b) Validar SELF_PERCEPTION: solo entradas con autodefinición explícita y sin meta-texto interno
for (const [polId, sp] of Object.entries(SELF_PERCEPTION)) {
  if (!sp?.hasSelfDefinition) {
    errors.push(`[AUTOPERCEPCION] ${polId}: no incluir entradas con hasSelfDefinition: false en SELF_PERCEPTION.`);
  }
  const combined = `${sp?.label || ''} ${sp?.quote || ''} ${sp?.trajectory || ''}`;
  if (FORBIDDEN_META_RE.test(combined) || /sin autodefinici[oó]n/i.test(combined)) {
    errors.push(`[AUTOPERCEPCION] ${polId}: contiene meta-texto o falta de autodefinición ("${combined.slice(0, 80)}").`);
  }
}

// 4b) Mitos y Realidades + Expediente Judicial: cero afirmaciones sin fuente y cero meta-texto
const allMythGroups = { ...ALL_CURATED_MYTHS, ...GENERATED_CANDIDATE_MYTHS };
for (const [polId, items] of Object.entries(allMythGroups)) {
  for (const item of items || []) {
    if (!item?.source || String(item.source).trim().length < 3) {
      errors.push(`[MITOS] ${polId}/${item?.id}: falta fuente verificable.`);
    }
    const text = `${item?.claim || ''} ${item?.explanation || ''} ${item?.source || ''}`;
    if (FORBIDDEN_META_RE.test(text)) {
      errors.push(`[MITOS] ${polId}/${item?.id}: contiene meta-texto interno prohibido.`);
    }
  }
}

const validJudicialStatuses = new Set(Object.keys(JUDICIAL_STATUS));
for (const profile of JUDICIAL_PROFILES) {
  for (const c of profile.cases || []) {
    if (!validJudicialStatuses.has(c.status)) {
      errors.push(`[JUSTICIA] ${profile.id}/${c.id}: estado judicial inválido "${c.status}".`);
    }
    if (!c.source || String(c.source).trim().length < 3) {
      errors.push(`[JUSTICIA] ${profile.id}/${c.id}: falta fuente judicial verificable.`);
    }
    const text = `${c.caseName || ''} ${c.summary || ''} ${c.source || ''}`;
    if (FORBIDDEN_META_RE.test(text)) {
      errors.push(`[JUSTICIA] ${profile.id}/${c.id}: contiene meta-texto interno prohibido.`);
    }
  }
}

// 5) Marca pública: no mostrar "VotoClaro" en componentes/páginas visibles al usuario
const publicUiDirs = [path.join(ROOT, 'src', 'pages'), path.join(ROOT, 'src', 'components')];
for (const dir of publicUiDirs) {
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.jsx') || file === 'StudioPage.jsx') continue;
    const full = path.join(dir, file);
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      // Ignorar comentarios, imports, rutas internas y enlaces explícitos al portal hermano votoclaro.com.ar
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('import ')) return;
      if (/votoclaro\.com\.ar/i.test(line)) return;
      if (/\bVotoClaro\b/.test(line)) {
        warnings.push(`[MARCA] ${path.relative(ROOT, full)}:${idx + 1} menciona "VotoClaro" (usar "A Quién Voto")`);
      }
    });
  }
}

console.log(`\n[Quality Gate] Revisados ${candidates.length} dirigentes, ${ACTIVE_THESES.length} tesis activas y UI pública.`);
if (warnings.length) {
  console.log(`\n⚠️  Advertencias (${warnings.length}):`);
  for (const w of warnings) console.log('  -', w);
}
if (errors.length) {
  console.error(`\n❌ Errores bloqueantes (${errors.length}):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log('✅ Quality Gate aprobado: 0 errores bloqueantes.\n');
