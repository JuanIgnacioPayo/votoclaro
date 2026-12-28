import { THESES_BANK, THESES_MATRIX, THESIS_BY_ID } from './thesesBank.js';

export const CANDIDATE_IDS = Object.keys(THESES_MATRIX);

function calcThesisStats(thesis) {
  let favor = 0;
  let contra = 0;
  let matizado = 0;
  for (const cid of CANDIDATE_IDS) {
    const entry = THESES_MATRIX[cid]?.[thesis.id];
    if (!entry) continue;
    if (entry[0] === 1) favor += 1;
    else if (entry[0] === -1) contra += 1;
    else if (entry[0] === 0) matizado += 1;
  }
  const covered = favor + contra + matizado;
  const coverage = covered / CANDIDATE_IDS.length;
  const probs = [favor, contra, matizado].filter((x) => x > 0).map((x) => x / covered);
  const rawEntropy = covered > 0 ? -probs.reduce((acc, p) => acc + p * Math.log2(p), 0) / Math.log2(3) : 0;
  const hasPolarSplit = favor > 0 && contra > 0;
  const entropy = hasPolarSplit ? rawEntropy : rawEntropy * 0.35;
  const quality = coverage * entropy * (thesis.udesaWeight || 1);
  return { covered, favor, contra, matizado, coverage, entropy, hasPolarSplit, quality };
}

/**
 * Tesis activas que superan el filtro objetivo de cobertura + división real (+1 y -1).
 */
export const ACTIVE_THESES = THESES_BANK.map((t) => ({
  ...t,
  stats: calcThesisStats(t),
}))
  .filter((t) => t.stats.covered >= 5 && t.stats.hasPolarSplit)
  .sort((a, b) => b.stats.quality - a.stats.quality);

export const ANSWER_OPTIONS = [
  { value: 1, key: '1', label: 'Sí, totalmente', short: 'A favor', tone: 'emerald' },
  { value: 0.5, key: '2', label: 'Más bien sí', short: 'Más bien sí', tone: 'teal' },
  { value: 0, key: '3', label: 'Me da igual / No sé', short: 'Neutro', tone: 'neutral', isSkip: true },
  { value: -0.5, key: '4', label: 'Más bien no', short: 'Más bien no', tone: 'amber' },
  { value: -1, key: '5', label: 'No, para nada', short: 'En contra', tone: 'rose' },
];

export function formatPosLabel(pos) {
  if (pos === 1) return 'A favor';
  if (pos === -1) return 'En contra';
  if (pos === 0) return 'Matizado';
  return 'Sin datos';
}

export function formatUserAnswerLabel(val) {
  if (val >= 0.9) return 'Sí, totalmente';
  if (val > 0) return 'Más bien sí';
  if (val <= -0.9) return 'No, para nada';
  if (val < 0) return 'Más bien no';
  return 'Neutro';
}

/**
 * Calcula el ranking de los 18 dirigentes usando exclusivamente tesis con evidencia
 * verificada (pos !== null), con suavizado bayesiano por cobertura para que un dirigente
 * con apenas 1 o 2 tesis documentadas nunca le gane a uno con 10+ coincidencias verificadas.
 */
export function scoreCandidatesFromTheses(answers = {}, weights = {}) {
  const answeredIds = Object.keys(answers).filter(
    (id) => typeof answers[id] === 'number' && answers[id] !== 0,
  );
  if (answeredIds.length === 0) return [];

  const results = CANDIDATE_IDS.map((cid) => {
    const matrix = THESES_MATRIX[cid] || {};
    let weightedScore = 0;
    let totalDocWeight = 0;
    let matchedCount = 0;
    let conflictCount = 0;
    let documentedCount = 0;
    const matchedTheses = [];
    const conflictTheses = [];

    for (const tid of answeredIds) {
      const userVal = answers[tid];
      const thesis = THESIS_BY_ID[tid];
      const userW = weights[tid] === 2 ? 2 : 1;
      const w = userW * (thesis?.udesaWeight || 1);
      const entry = matrix[tid];

      if (!entry || entry[0] === null || typeof entry[0] !== 'number') {
        continue;
      }

      const [candPos, evidence] = entry;
      documentedCount += 1;
      totalDocWeight += w;

      let s = 0.5;
      const sameSide = userVal * candPos > 0;
      const oppositeSide = userVal * candPos < 0;

      if (sameSide) {
        // Coincidencia direccional real (0.75 a 1.0)
        const intensity = (Math.abs(userVal) + Math.abs(candPos)) / 2; // 0.75..1.0
        s = 0.75 + 0.25 * intensity;
        matchedCount += 1;
        matchedTheses.push({
          id: tid,
          short: thesis?.short || tid,
          statement: thesis?.statement || tid,
          category: thesis?.category || '',
          emoji: thesis?.emoji || '•',
          candPos,
          evidence,
          userVal,
          weight: userW,
        });
      } else if (oppositeSide) {
        // Choque frontal: 0.0 si el usuario marcó postura fuerte (±1), 0.15 si marcó suave (±0.5)
        s = Math.abs(userVal) >= 0.9 ? 0.0 : 0.15;
        conflictCount += 1;
        conflictTheses.push({
          id: tid,
          short: thesis?.short || tid,
          statement: thesis?.statement || tid,
          category: thesis?.category || '',
          emoji: thesis?.emoji || '•',
          candPos,
          evidence,
          userVal,
          weight: userW,
        });
      } else {
        // Candidato en postura matizada (0)
        s = Math.abs(userVal) >= 0.9 ? 0.45 : 0.62;
      }

      weightedScore += s * w;
    }

    // Suavizado bayesiano por evidencia: exige al menos ~4-5 tesis verificadas para puntuar alto
    const priorScore = 0.36;
    const minEvidenceThreshold = Math.min(6, Math.max(4, Math.ceil(answeredIds.length * 0.5)));
    const evidenceConfidence = documentedCount / (documentedCount + minEvidenceThreshold * 0.75);
    const rawRatio = totalDocWeight > 0 ? weightedScore / totalDocWeight : priorScore;
    const blended = rawRatio * evidenceConfidence + priorScore * (1 - evidenceConfidence);

    // Bonus leve si tiene muchas coincidencias limpias y pocos choques
    const pct = Math.round(Math.max(0, Math.min(99, blended * 100)));

    matchedTheses.sort((a, b) => b.weight - a.weight || Math.abs(b.userVal) - Math.abs(a.userVal));
    conflictTheses.sort((a, b) => b.weight - a.weight || Math.abs(b.userVal) - Math.abs(a.userVal));

    return {
      id: cid,
      pct,
      matchedCount,
      conflictCount,
      documentedCount,
      answeredTotal: answeredIds.length,
      matchedTheses,
      conflictTheses,
    };
  });

  return results.sort(
    (a, b) =>
      b.pct - a.pct ||
      b.matchedCount - a.matchedCount ||
      a.conflictCount - b.conflictCount ||
      b.documentedCount - a.documentedCount,
  );
}

/**
 * Motor Adaptativo estilo Akinator / Smartvote:
 * - Rondas 1–3: máxima entropía global + variedad temática para ubicar el bloque del votante.
 * - Rondas 4+: elige la tesis no respondida que MEJOR DESEMPATA a los Top 4 candidatos punteros.
 */
export function pickNextAdaptiveThesis(answers = {}, skippedIds = [], ranking = [], historyIds = []) {
  const used = new Set([...Object.keys(answers), ...skippedIds, ...historyIds]);
  const pool = ACTIVE_THESES.filter((t) => !used.has(t.id));
  if (pool.length === 0) return null;

  const answeredCount = Object.keys(answers).filter((k) => answers[k] !== 0).length;
  const lastId = historyIds[historyIds.length - 1];
  const lastCategory = lastId ? THESIS_BY_ID[lastId]?.category : null;

  // Primeras 3 rondas: máxima calidad global, evitando repetir categoría consecutiva
  if (answeredCount < 3 || ranking.length < 4) {
    const varied = pool.filter((t) => t.category !== lastCategory);
    const chosen = (varied.length > 0 ? varied : pool)[0];
    return {
      thesis: chosen,
      mode: 'explore',
      duelIds: [],
    };
  }

  // Rondas 4+: Information Gain sobre el Top 4 actual (desempate inteligente estilo Akinator)
  const top4 = ranking.slice(0, 4).map((r) => r.id);
  const top2 = ranking.slice(0, 2).map((r) => r.id);

  let best = pool[0];
  let bestScore = -1;
  let bestDuelIds = [];

  for (const t of pool) {
    const vals = [];
    for (const cid of top4) {
      const entry = THESES_MATRIX[cid]?.[t.id];
      if (entry && typeof entry[0] === 'number') vals.push({ cid, pos: entry[0] });
    }
    if (vals.length < 2) continue;

    // Varianza entre los punteros (si todos opinan igual, varianza = 0 -> no desempata)
    const mean = vals.reduce((acc, v) => acc + v.pos, 0) / vals.length;
    const variance = vals.reduce((acc, v) => acc + (v.pos - mean) ** 2, 0) / vals.length;

    // Bonus grande si separa frontalmente al #1 y al #2
    const p1 = THESES_MATRIX[top2[0]]?.[t.id]?.[0];
    const p2 = THESES_MATRIX[top2[1]]?.[t.id]?.[0];
    const splitsTop2 =
      typeof p1 === 'number' && typeof p2 === 'number' && Math.abs(p1 - p2) >= 1 ? 1.55 : 1.0;

    // Cobertura dentro del Top 4 + diversidad de categoría
    const top4Coverage = vals.length / 4;
    const categoryBonus = t.category !== lastCategory ? 1.15 : 0.8;

    const infoGain =
      (variance + 0.08) * top4Coverage * splitsTop2 * categoryBonus * (t.udesaWeight || 1) +
      t.stats.quality * 0.25;

    if (infoGain > bestScore) {
      bestScore = infoGain;
      best = t;
      bestDuelIds = splitsTop2 > 1 ? top2 : [];
    }
  }

  return {
    thesis: best,
    mode: bestDuelIds.length === 2 ? 'duel' : 'refine',
    duelIds: bestDuelIds,
  };
}

/**
 * Calcula la "Certeza del Oráculo" estilo Akinator (0%..99%).
 */
export function computeOracleConfidence(ranking = [], answeredCount = 0) {
  if (answeredCount === 0 || ranking.length < 2) return 0;
  const top1 = ranking[0];
  const top2 = ranking[1];
  const gap = Math.max(0, top1.pct - top2.pct);
  const baseProgress = Math.min(68, answeredCount * 6.2);
  const separationBonus = Math.min(26, gap * 1.9);
  const matchBonus = Math.min(10, top1.matchedCount * 1.2);
  return Math.round(Math.min(99, baseProgress + separationBonus + matchBonus));
}

/**
 * Arquetipo ciudadano derivado de las respuestas reales a las tesis.
 */
export function computeAkinatorArchetype(answers = {}) {
  const val = (id) => (typeof answers[id] === 'number' ? answers[id] : 0);
  const marketScore =
    val('privatizar_estatales') +
    val('quitar_subsidios') +
    val('apertura_importaciones') +
    val('reforma_indemnizaciones') +
    val('levantar_cepo') +
    val('mantener_rigi');
  const nationalistScore =
    val('aranceles_china') -
    val('brics_china') -
    val('agenda_2030') -
    val('apertura_importaciones') +
    val('ley_tierras_extranjeros');
  const orderScore =
    val('bajar_imputabilidad') + val('protocolo_antipiquetes') + val('ffaa_narcotrafico');
  const leftScore =
    val('desconocer_fmi') - val('privatizar_estatales') - val('deficit_cero_sin_obra') - orderScore * 0.5;

  if (marketScore >= 2.5) {
    return {
      emoji: '⚡',
      title: 'Liberal de Shock y Mercado',
      tagline: 'Desregulación, privatizaciones y apertura económica.',
      desc: 'Priorizás achicar el Estado, liberar precios y mercados, y reducir al mínimo la intervención pública.',
    };
  }
  if (nationalistScore >= 1.5 && marketScore <= 0.5) {
    return {
      emoji: '🏭',
      title: 'Nacionalista Industrialista',
      tagline: 'Producción local, trabajo registrado y soberanía frente a bloques externos.',
      desc: 'Combinás defensa fuerte de la industria y el empleo nacional con cautela ante agendas globales o importaciones masivas.',
    };
  }
  if (leftScore >= 2.2) {
    return {
      emoji: '✊',
      title: 'Progresista / Izquierda Social',
      tagline: 'Estado garante, universidad pública blindada y ruptura con el ajuste.',
      desc: 'Ponés el acento en los derechos laborales, la inversión pública, la protección social y el rechazo al FMI.',
    };
  }
  if (marketScore >= 0.8) {
    return {
      emoji: '🧭',
      title: 'Pragmático Pro-Mercado',
      tagline: 'Equilibrio fiscal, reglas claras y reformas graduales.',
      desc: 'Buscás orden macroeconómico e iniciativa privada, pero con límites institucionales y gradualismo.',
    };
  }
  if (marketScore <= -1.2) {
    return {
      emoji: '🏛️',
      title: 'Desarrollista de Estado Activo',
      tagline: 'Obra pública, mercado interno y defensa de salarios.',
      desc: 'Creés que el Estado debe traccionar el desarrollo, proteger el poder adquisitivo y sostener universidades y jubilaciones.',
    };
  }
  return {
    emoji: '🧩',
    title: 'Votante Independiente',
    tagline: 'Rompés la grieta: elegís medidas concretas, no etiquetas.',
    desc: 'Combinás posturas de distintos espacios según cada problema concreto sin casarte con ningún bloque.',
  };
}
