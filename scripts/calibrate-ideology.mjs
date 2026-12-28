/**
 * Motor auditable de calibración ideológica para VotoClaro (aquienvoto.com.ar).
 *
 * Combina DOS capas verificables sin errores de polaridad:
 *   1) Capa 1 — Votos y actos reales en leyes clave (`src/data/legislativeVotes.js`):
 *      ancla matemáticamente los ejes legislados (Estado, Industria, Trabajo, Tarifas, Educación).
 *   2) Capa 2 — Postura documentada del expediente (`CANDIDATE_STANCES`) respaldada por
 *      los extractos verbatim y cantidad real de fuentes de `public/seed/top9-candidates.json` (38–71 fuentes).
 *
 * Emite `src/data/ideologyModel.generated.js` con puntajes, nivel de confianza y evidencia
 * auditable ("¿Por qué está ubicado acá?") para el Mapa 2D (/mapa) y la Brújula (/brujula).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CANDIDATE_STANCES } from '../src/data/compassData.js';
import { COMPASS_EVIDENCE } from '../src/data/compassEvidence.js';
import { CANDIDATE_VOTES, KEY_LAWS, VOTE_BADGE } from '../src/data/legislativeVotes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LAW_BY_ID = Object.fromEntries(KEY_LAWS.map((l) => [l.id, l]));

function clamp(v, lo = -2, hi = 2) {
  return Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100;
}

/**
 * Convierte un voto binario en puntaje moderado (-1.25..+1.25).
 * SALVAGUARDA ANTI-EXTREMIZACIÓN: rechazar o apoyar una mega-ley (ej. Ley Bases o DNU 70)
 * es un voto binario (Sí/No) y por sí solo NUNCA debe empujar a un dirigente a la columna extrema
 * (±2.0, reservada para posturas estructurales extremas como nacionalización plena o Estado mínimo).
 */
function votePolarity(code, invert = false) {
  const base =
    code === 'favor' ? 1.25
      : code === 'apoyo' ? 1.0
        : code === 'contra' ? -1.25
          : code === 'rechazo' ? -1.0
            : 0;
  return invert ? -base : base;
}

const AXIS_CONFIG = {
  estado: {
    axisIds: ['economia', 'institucionalidad'],
    laws: [
      { id: 'ley-bases-2024', invert: false, weight: 1.0 },
      { id: 'dnu-70-2023', invert: false, weight: 1.0 },
    ],
    voteWeight: 0.45,
  },
  industria: {
    axisIds: ['economia', 'trabajo'],
    laws: [{ id: 'ley-bases-2024', invert: false, weight: 1.0 }],
    voteWeight: 0.3,
  },
  trabajo: {
    axisIds: ['trabajo', 'economia'],
    laws: [
      { id: 'ley-bases-2024', invert: false, weight: 1.0 },
      { id: 'ganancias-2024', invert: false, weight: 0.5 },
    ],
    voteWeight: 0.4,
  },
  tarifas: {
    axisIds: ['economia', 'salud'],
    laws: [
      { id: 'movilidad-jubilatoria-2024', invert: true, weight: 1.0 },
      { id: 'dnu-70-2023', invert: false, weight: 0.6 },
    ],
    voteWeight: 0.45,
  },
  educacion: {
    axisIds: ['educacion', 'salud'],
    laws: [{ id: 'financiamiento-universitario-2024', invert: true, weight: 1.0 }],
    voteWeight: 0.45,
  },
  seguridad: {
    axisIds: ['seguridad', 'institucionalidad'],
    laws: [],
    voteWeight: 0,
  },
  exterior: {
    axisIds: ['institucionalidad', 'economia'],
    laws: [],
    voteWeight: 0,
  },
  deuda: {
    axisIds: ['economia', 'institucionalidad'],
    laws: [{ id: 'ley-bases-2024', invert: false, weight: 0.6 }],
    voteWeight: 0.25,
  },
  soberania: {
    axisIds: ['institucionalidad', 'economia'],
    laws: [],
    voteWeight: 0,
  },
};

const AXIS_KEYWORDS = {
  estado: ['estado', 'gasto', 'presupuesto', 'obra publica', 'privatiz', 'superavit', 'fiscal', 'deficit', 'ministerio'],
  industria: ['industria', 'pyme', 'produccion', 'retencion', 'exporta', 'importa', 'arancel', 'manufactura', 'comercio', 'campo', 'agro'],
  trabajo: ['trabajo', 'laboral', 'salario', 'paritaria', 'sindicat', 'indemniz', 'empleo', 'despido', 'cgt', 'docente'],
  tarifas: ['tarifa', 'subsidio', 'jubilac', 'transporte', 'energia', 'luz', 'gas', 'salud', 'hospital', 'medicamento', 'poder adquisitivo'],
  educacion: ['universidad', 'educacion', 'escuela', 'docente', 'ciencia', 'conicet', 'arancel', 'voucher', 'presupuesto educativo'],
  seguridad: ['seguridad', 'policia', 'narco', 'delito', 'carcel', 'imputabilidad', 'protocolo', 'justicia', 'fuerzas', 'derechos humanos'],
  exterior: ['exterior', 'estados unidos', 'china', 'brics', 'mercosur', 'israel', 'fmi', 'occidente', 'malvinas', 'soberania', 'internacional'],
  deuda: ['deuda', 'dolar', 'cepo', 'fmi', 'reserva', 'emision', 'banco central', 'inflacion', 'moneda', 'carry'],
  soberania: ['agenda 2030', 'globalismo', 'soberania', 'china', 'brics', 'onu', 'multilateral', 'bid', 'caf', 'nacionalismo'],
};

function normText(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getExcerpt(pol, axisKey, axisIds) {
  const axes = pol?.analysis?.axes || [];
  // 1) Respetar el orden de prioridad de axisIds (NO el orden del array del candidato)
  const orderedAxes = [];
  for (const id of axisIds) {
    const found = axes.find((a) => a.id === id);
    if (found) orderedAxes.push(found);
  }
  const kws = AXIS_KEYWORDS[axisKey] || [];

  // 2) Reunir oraciones candidatas (medidas clave + oraciones del eje prioritario + otros ejes)
  const candidates = [];
  for (let i = 0; i < orderedAxes.length; i += 1) {
    const ax = orderedAxes[i];
    const priorityBonus = i === 0 ? 3 : 1;
    for (const m of ax.keyMeasures || []) {
      if (m?.text) candidates.push({ text: String(m.text).trim(), bonus: priorityBonus + 1 });
    }
    const raw = String(ax.summary || ax.stance || '').replace(/\s+/g, ' ').trim();
    if (raw) {
      // Dividir por oraciones para elegir la más específica del sub-tema
      const sentences = raw.split(/(?<=[.!?])\s+/).filter((s) => s.length >= 35);
      for (const s of sentences) {
        candidates.push({ text: s.trim(), bonus: priorityBonus });
      }
      candidates.push({ text: raw, bonus: priorityBonus - 0.5 });
    }
  }

  let bestText = '';
  let bestScore = -1;
  for (const c of candidates) {
    const n = normText(c.text);
    const hits = kws.reduce((acc, w) => acc + (n.includes(w) ? 1 : 0), 0);
    const score = hits * 4 + c.bonus;
    if (score > bestScore) {
      bestScore = score;
      bestText = c.text;
    }
  }

  const fallback = orderedAxes[0]?.summary || orderedAxes[0]?.stance || pol?.analysis?.executiveSummary || '';
  const clean = String(bestText || fallback).replace(/\s+/g, ' ').trim();
  return clean.length > 220 ? `${clean.slice(0, 219).trimEnd()}…` : clean;
}

const NO_EVIDENCE_RE = /no registran|no registra|tampoco existen pronunciamientos|no existen pronunciamientos|no contiene un programa|no presenta definiciones|no presenta propuestas|sin definiciones|sin programa|sin propuestas|no hay registros|sin postura|no se registran|no cuenta con|escasas definiciones|sin un programa/i;

function evaluateAxisEvidence(pol, axisIds, voteEvidence) {
  const axes = pol?.analysis?.axes || [];
  const primary = axes.find((a) => a.id === axisIds[0]);
  const hasRollCallVote = voteEvidence.some(
    (v) =>
      (v.code === 'favor' || v.code === 'contra') &&
      /vot[oó]|desempat|dictamen|proyecto|senado|diputad/i.test(String(v.note || '')),
  );
  if (!primary) return { hasEvidence: hasRollCallVote, clarity: 'Sin datos', quote: '' };
  const firstKm = primary.keyMeasures?.[0]?.text || '';
  const txt = `${primary.summary || ''} ${primary.stance || ''} ${firstKm}`;
  const isWeak = !primary.clarity || primary.clarity === 'Sin datos' || NO_EVIDENCE_RE.test(txt);
  const hasEvidence = !isWeak || hasRollCallVote;
  const quote = String(primary.quote || '').trim().slice(0, 220);
  return { hasEvidence, clarity: primary.clarity || 'Sin datos', quote };
}

function main() {
  const seedPath = path.join(ROOT, 'public', 'seed', 'top9-candidates.json');
  const raw = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const list = (Array.isArray(raw) ? raw : raw.politicians || raw.candidates || []).sort(
    (a, b) => Number(a.displayOrder ?? 99) - Number(b.displayOrder ?? 99),
  );

  const model = {};

  for (const pol of list) {
    const an = pol.analysis || {};
    const nb = an.notebook || {};
    const axes = an.axes || [];
    const sourcesCount =
      Number(nb.sourcesCount || nb.sourceCount || 0) ||
      axes.reduce((acc, a) => acc + Number(a.sourceCount || a.sourcesCount || 0), 0);
    const confidence = sourcesCount >= 45 ? 'Alta' : 'Media';
    const votes = CANDIDATE_VOTES[pol.id] || {};
    const dossierVec = CANDIDATE_STANCES[pol.id] || {};

    const scores = {};
    const breakdown = {};

    for (const [axisKey, cfg] of Object.entries(AXIS_CONFIG)) {
      let voteWeightedSum = 0;
      let voteWeightTotal = 0;
      const voteEvidence = [];

      for (const lawCfg of cfg.laws) {
        const entry = votes[lawCfg.id];
        if (!entry) continue;
        const p = votePolarity(entry.code, lawCfg.invert);
        voteWeightedSum += p * lawCfg.weight;
        voteWeightTotal += lawCfg.weight;
        const law = LAW_BY_ID[lawCfg.id];
        voteEvidence.push({
          lawId: lawCfg.id,
          lawTitle: law ? law.title.split('(')[0].trim() : lawCfg.id,
          code: entry.code,
          badge: VOTE_BADGE[entry.code]?.label || entry.code,
          note: entry.note,
        });
      }

      const voteScore = voteWeightTotal > 0 ? clamp(voteWeightedSum / voteWeightTotal) : null;
      const dossierScore = typeof dossierVec[axisKey] === 'number' ? dossierVec[axisKey] : 0;

      let finalScore =
        voteScore !== null && cfg.voteWeight > 0
          ? clamp(voteScore * cfg.voteWeight + dossierScore * (1 - cfg.voteWeight))
          : clamp(dossierScore);

      // Salvaguarda de coherencia: si el expediente no es extremo (|dossierScore| <= 1.3),
      // un voto binario nunca puede empujar al dirigente a una columna extrema (|score| >= 1.55).
      if (Math.abs(dossierScore) <= 1.3) {
        finalScore = clamp(finalScore, -1.45, 1.45);
      }

      const ev = evaluateAxisEvidence(pol, cfg.axisIds, voteEvidence);
      const curated = COMPASS_EVIDENCE[pol.id]?.[axisKey];
      const hasEvidence = typeof curated?.hasEvidence === 'boolean' ? curated.hasEvidence : ev.hasEvidence;
      const excerpt = curated?.stance || getExcerpt(pol, axisKey, cfg.axisIds);
      const quote = curated?.quote ?? ev.quote;

      scores[axisKey] = finalScore;
      breakdown[axisKey] = {
        score: finalScore,
        voteScore,
        dossierScore,
        hasEvidence,
        clarity: hasEvidence ? (ev.clarity === 'Sin datos' ? 'Verificada' : ev.clarity) : 'Sin definiciones',
        quote,
        voteEvidence,
        excerpt,
      };
    }

    model[pol.id] = {
      id: pol.id,
      sourcesCount,
      confidence,
      scores,
      breakdown,
    };
  }

  const outPath = path.join(ROOT, 'src', 'data', 'ideologyModel.generated.js');
  const header = `// ARCHIVO GENERADO AUTOMÁTICAMENTE por scripts/calibrate-ideology.mjs\n// Combina votos reales (legislativeVotes.js) + expedientes verificados (public/seed/top9-candidates.json).\n\n`;
  fs.writeFileSync(outPath, `${header}export const IDEOLOGY_MODEL = ${JSON.stringify(model, null, 2)};\n`, 'utf8');

  console.log(`[Calibrate] Generado src/data/ideologyModel.generated.js para ${list.length} dirigentes:\n`);
  console.log('DIRIGENTE                        | SRC | CONF  | EST  | IND  | TRAB | TAR  | EDUC | SEG  | EXT  | DEU');
  console.log('---------------------------------|-----|-------|------|------|------|------|------|------|------|-----');
  for (const pol of list) {
    const m = model[pol.id];
    const s = m.scores;
    const fmt = (n) => (n >= 0 ? `+${n.toFixed(1)}` : n.toFixed(1)).padStart(4);
    console.log(
      `${pol.id.padEnd(32)} | ${String(m.sourcesCount).padStart(3)} | ${m.confidence.padEnd(5)} | ${fmt(s.estado)} | ${fmt(s.industria)} | ${fmt(s.trabajo)} | ${fmt(s.tarifas)} | ${fmt(s.educacion)} | ${fmt(s.seguridad)} | ${fmt(s.exterior)} | ${fmt(s.deuda)}`,
    );
  }
}

main();
