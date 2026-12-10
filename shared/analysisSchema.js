/**
 * Matriz VotoClaro — Esquema oficial de análisis político basado en fuentes (NotebookLM).
 * Módulo puro compartido por el Frontend, el Importador del Estudio y los scripts CLI/MCP.
 */

export const ANALYSIS_SCHEMA_VERSION = '1.0';

/** 6 ejes temáticos estándar (Latam / Argentina) para comparar candidatos en igualdad de condiciones. */
export const STANDARD_AXES = [
  {
    id: 'economia',
    label: 'Economía',
    color: '#34d399',
    description: 'Inflación, impuestos, gasto público, moneda y producción.',
  },
  {
    id: 'seguridad',
    label: 'Seguridad',
    color: '#818cf8',
    description: 'Prevención del delito, fuerzas de seguridad y justicia penal.',
  },
  {
    id: 'educacion',
    label: 'Educación',
    color: '#38bdf8',
    description: 'Escuelas públicas y privadas, universidades, docentes y presupuesto educativo.',
  },
  {
    id: 'salud',
    label: 'Salud',
    color: '#fb7185',
    description: 'Sistema público, obras sociales, prepagas y acceso a medicamentos.',
  },
  {
    id: 'trabajo',
    label: 'Trabajo',
    color: '#fbbf24',
    description: 'Empleo, salarios, reforma laboral, sindicatos y jubilaciones.',
  },
  {
    id: 'institucionalidad',
    label: 'Institucionalidad',
    color: '#a78bfa',
    description: 'Transparencia, división de poderes, corrupción, reforma electoral y rol del Estado.',
  },
];

/** 6 categorías de atributos base opcionales (sólo nombres de categorías, sin datos de personas). */
export const DEFAULT_ATTRIBUTES = [
  { id: 'promesa', label: 'Promesa de campaña', color: '#f59e0b', description: 'Compromisos explícitos asumidos en público.' },
  { id: 'cambio-postura', label: 'Cambio de postura', color: '#f43f5e', description: 'Declaraciones que contradicen posiciones previas.' },
  { id: 'educacion', label: 'Educación', color: '#38bdf8', description: 'Posiciones sobre el sistema educativo.' },
  { id: 'seguridad', label: 'Seguridad', color: '#818cf8', description: 'Posiciones sobre seguridad ciudadana.' },
  { id: 'economia', label: 'Economía', color: '#34d399', description: 'Inflación, empleo, impuestos y gasto público.' },
  { id: 'transparencia', label: 'Transparencia', color: '#a78bfa', description: 'Acceso a la información y rendición de cuentas.' },
];

export const STANCE_CLARITY = ['Clara', 'Ambigua', 'En evolución', 'Sin datos'];
export const ARCHIVE_VERDICTS = ['Consistente', 'Matizó postura', 'Cambio de postura'];
export const PROMISE_SPECIFICITY = ['Medible', 'Intención'];
export const PROMISE_STATUSES = ['Vigente', 'En curso', 'Cumplida', 'Incumplida', 'Contradicha'];
export const CLIP_ANGLES = ['Definición clave', 'Archivo vs Presente', 'Promesa', 'Dato verificable'];

function slugifyId(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
}

function clampPct(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function pickEnum(val, allowed, fallback) {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim();
  const exact = allowed.find((a) => a.toLowerCase() === clean.toLowerCase());
  return exact ?? fallback;
}

function normalizeDate(val) {
  const s = String(val ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  if (/^\d{4}$/.test(s)) return `${s}-01-01`;
  return '';
}

function safeStr(val, max = 500) {
  return String(val ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function extractJsonBlock(raw = '') {
  const text = String(raw ?? '').trim();
  if (!text) return '';
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first !== -1 && last > first) return text.slice(first, last + 1);
  return text;
}

/**
 * Construye el Prompt Maestro para pegar en NotebookLM (o enviar vía MCP `notebook_query`).
 * Garantiza neutralidad editorial, citas textuales literales y salida JSON estricta.
 */
export function buildNotebookLMPrompt({
  name = '[Nombre del candidato/a]',
  party = '',
  role = '',
  district = '',
  notebookUrl = '',
  axes = STANDARD_AXES,
  attributes = [],
} = {}) {
  const axisList = axes.map((a) => `- "${a.id}" (${a.label}: ${a.description})`).join('\n');
  const attrList = attributes.length
    ? attributes.map((a) => `"${a.id}" (${a.label})`).join(', ')
    : '"promesa", "cambio-postura", "economia", "seguridad", "educacion", "transparencia"';

  return `Actuá como un analista editorial neutral de VotoClaro. Analizá ÚNICAMENTE las fuentes cargadas en este cuaderno sobre ${name}${role ? ` (${role}` : ''}${party ? `${role ? ', ' : ' ('}${party}` : ''}${district ? `, ${district}` : ''}${role || party ? ')' : ''}.

REGLAS ESTRICTAS:
1. Basate EXCLUSIVAMENTE en las fuentes cargadas. No inventes fechas, cargos ni citas. Si un tema no aparece en las fuentes, indicá clarity: "Sin datos" y dejá el resumen vacío.
2. Mantené tono estrictamente neutral, descriptivo y verificable (sin adjetivos partidarios ni juicios de valor).
3. Toda afirmación importante debe respaldarse con una CITA TEXTUAL LITERAL extraída de las fuentes, su fecha aproximada (YYYY-MM-DD) y el nombre de la fuente.
4. Si una fuente es un video o transcripción con marcas de tiempo, incluí startTime y endTime en formato "mm:ss" para recortar clips verticales de 15 a 55 segundos (YouTube Shorts).
5. Devolvé ÚNICAMENTE un bloque JSON válido (sin texto introductorio ni comentarios fuera del JSON) con esta estructura exacta:

Ejes temáticos obligatorios (incluir los 6):
${axisList}

Atributos sugeridos del catálogo (usá estos IDs cuando correspondan o proponé IDs en minúsculas con guiones):
${attrList}

\`\`\`json
{
  "schemaVersion": "${ANALYSIS_SCHEMA_VERSION}",
  "politician": {
    "name": "${name}",
    "party": "${party}",
    "role": "${role}",
    "district": "${district}",
    "bio": "Resumen biográfico factual en 1-2 oraciones basado en las fuentes."
  },
  "notebook": {
    "notebookUrl": "${notebookUrl}",
    "sourcesCount": 0,
    "sourcesSummary": "Ej.: 8 entrevistas de TV, 4 discursos parlamentarios y plataforma electoral 2025",
    "analyzedAt": "${new Date().toISOString().slice(0, 10)}"
  },
  "executiveSummary": "Síntesis neutral en 2-3 oraciones de los ejes centrales que prioriza en las fuentes analizadas.",
  "trajectory": [
    "2019–2023: Cargo o hito verificable según las fuentes"
  ],
  "axes": [
    {
      "axisId": "economia",
      "clarity": "Clara | Ambigua | En evolución | Sin datos",
      "summary": "Postura declarada en 1-2 oraciones.",
      "quote": "Cita textual literal más representativa sobre este eje.",
      "date": "YYYY-MM-DD",
      "sourceName": "Nombre del programa, discurso o documento",
      "sourceUrl": "https://... (si está disponible en la fuente, si no vacío)"
    }
  ],
  "archiveComparisons": [
    {
      "axisId": "economia",
      "topic": "Tema concreto contrastado (ej. Impuestos / Tasas)",
      "verdict": "Consistente | Matizó postura | Cambio de postura",
      "note": "Explicación neutral en 1 oración de la diferencia o continuidad entre ambas declaraciones.",
      "before": {
        "quote": "Cita textual literal anterior.",
        "date": "YYYY-MM-DD",
        "sourceName": "Fuente A",
        "sourceUrl": "",
        "videoUrl": "",
        "startTime": "00:00",
        "endTime": "00:35"
      },
      "after": {
        "quote": "Cita textual literal posterior.",
        "date": "YYYY-MM-DD",
        "sourceName": "Fuente B",
        "sourceUrl": "",
        "videoUrl": "",
        "startTime": "00:00",
        "endTime": "00:35"
      }
    }
  ],
  "promises": [
    {
      "axisId": "educacion",
      "title": "Resumen corto del compromiso (máx. 80 caracteres)",
      "quote": "Cita textual literal donde asume el compromiso.",
      "specificity": "Medible | Intención",
      "status": "Vigente | En curso | Cumplida | Incumplida | Contradicha",
      "date": "YYYY-MM-DD",
      "sourceName": "Fuente",
      "sourceUrl": ""
    }
  ],
  "discourseProfile": {
    "proposalsPct": 45,
    "critiquePct": 35,
    "diagnosisPct": 20,
    "topTopics": ["Economía", "Educación", "Seguridad"],
    "toneSummary": "Descripción neutral del estilo discursivo observado en las fuentes.",
    "evidenceStyle": "Tipo de respaldo predominante (ej.: cita datos estadísticos, leyes previas o consignas generales)."
  },
  "attributeIds": ["promesa", "economia"],
  "suggestedClips": [
    {
      "quote": "Cita literal exacta del fragmento recortable.",
      "hook": "Gancho corto de 1 línea para título de YouTube Short (sin clickbait partidario).",
      "angle": "Definición clave | Archivo vs Presente | Promesa | Dato verificable",
      "axisId": "economia",
      "attributeIds": ["economia", "promesa"],
      "date": "YYYY-MM-DD",
      "sourceName": "Nombre del video o entrevista",
      "sourceUrl": "https://...",
      "videoUrl": "https://... (URL de YouTube o MP4 si existe; dejar vacío si aún falta recortar)",
      "startTime": "01:12",
      "endTime": "01:48"
    }
  ]
}
\`\`\``;
}

/**
 * Valida y normaliza la respuesta JSON de NotebookLM.
 * Devuelve { ok, data, errors, warnings, stats }.
 */
export function parseAndValidateAnalysis(rawInput) {
  const errors = [];
  const warnings = [];
  let parsed = rawInput;

  if (typeof rawInput === 'string') {
    const cleaned = extractJsonBlock(rawInput);
    if (!cleaned) {
      return { ok: false, data: null, errors: ['Pegá el JSON devuelto por NotebookLM.'], warnings, stats: null };
    }
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      return {
        ok: false,
        data: null,
        errors: [`El texto no es un JSON válido: ${e.message}`],
        warnings,
        stats: null,
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, data: null, errors: ['La raíz del JSON debe ser un objeto.'], warnings, stats: null };
  }

  const pol = parsed.politician ?? {};
  const name = safeStr(pol.name, 120);
  if (name.length < 2) errors.push('Falta "politician.name" (nombre completo de la figura política).');

  // Normaliza los 6 ejes estándar + cualquier eje extra que traiga el análisis
  const incomingAxes = Array.isArray(parsed.axes) ? parsed.axes : [];
  const incomingMap = new Map();
  for (const ax of incomingAxes) {
    if (!ax || typeof ax !== 'object') continue;
    const id = slugifyId(ax.axisId || ax.id || ax.label);
    if (!id) continue;
    incomingMap.set(id, ax);
  }

  const axes = STANDARD_AXES.map((std) => {
    const src = incomingMap.get(std.id);
    if (!src) {
      return {
        axisId: std.id,
        label: std.label,
        clarity: 'Sin datos',
        summary: '',
        quote: '',
        date: '',
        sourceName: '',
        sourceUrl: '',
        statementId: null,
      };
    }
    incomingMap.delete(std.id);
    return {
      axisId: std.id,
      label: std.label,
      clarity: pickEnum(src.clarity, STANCE_CLARITY, src.summary ? 'Clara' : 'Sin datos'),
      summary: safeStr(src.summary, 420),
      quote: safeStr(src.quote, 600),
      date: normalizeDate(src.date),
      sourceName: safeStr(src.sourceName, 140),
      sourceUrl: safeStr(src.sourceUrl, 400),
      statementId: src.statementId ?? null,
    };
  });

  // Ejes adicionales personalizados si NotebookLM incluyó alguno extra
  for (const [id, src] of incomingMap.entries()) {
    axes.push({
      axisId: id,
      label: safeStr(src.label || id, 60),
      clarity: pickEnum(src.clarity, STANCE_CLARITY, 'Clara'),
      summary: safeStr(src.summary, 420),
      quote: safeStr(src.quote, 600),
      date: normalizeDate(src.date),
      sourceName: safeStr(src.sourceName, 140),
      sourceUrl: safeStr(src.sourceUrl, 400),
      statementId: src.statementId ?? null,
    });
  }

  const normalizeMoment = (m = {}) => ({
    quote: safeStr(m?.quote, 600),
    date: normalizeDate(m?.date),
    sourceName: safeStr(m?.sourceName, 140),
    sourceUrl: safeStr(m?.sourceUrl, 400),
    videoUrl: safeStr(m?.videoUrl, 400),
    startTime: safeStr(m?.startTime, 16),
    endTime: safeStr(m?.endTime, 16),
    statementId: m?.statementId ?? null,
  });

  const archiveComparisons = (Array.isArray(parsed.archiveComparisons) ? parsed.archiveComparisons : [])
    .filter((c) => c && (c.before?.quote || c.after?.quote))
    .slice(0, 20)
    .map((c, idx) => ({
      id: safeStr(c.id, 40) || `cmp-${idx + 1}`,
      axisId: slugifyId(c.axisId) || 'institucionalidad',
      topic: safeStr(c.topic, 120) || 'Declaración contrastada',
      verdict: pickEnum(c.verdict, ARCHIVE_VERDICTS, 'Cambio de postura'),
      note: safeStr(c.note, 360),
      before: normalizeMoment(c.before),
      after: normalizeMoment(c.after),
    }));

  const promises = (Array.isArray(parsed.promises) ? parsed.promises : [])
    .filter((p) => p && (p.quote || p.title))
    .slice(0, 30)
    .map((p, idx) => ({
      id: safeStr(p.id, 40) || `prom-${idx + 1}`,
      axisId: slugifyId(p.axisId) || 'economia',
      title: safeStr(p.title, 110) || safeStr(p.quote, 80),
      quote: safeStr(p.quote, 600),
      specificity: pickEnum(p.specificity, PROMISE_SPECIFICITY, 'Intención'),
      status: pickEnum(p.status, PROMISE_STATUSES, 'Vigente'),
      date: normalizeDate(p.date),
      sourceName: safeStr(p.sourceName, 140),
      sourceUrl: safeStr(p.sourceUrl, 400),
      statementId: p.statementId ?? null,
    }));

  const dp = parsed.discourseProfile ?? {};
  let proposalsPct = clampPct(dp.proposalsPct);
  let critiquePct = clampPct(dp.critiquePct);
  let diagnosisPct = clampPct(dp.diagnosisPct);
  const pctSum = proposalsPct + critiquePct + diagnosisPct;
  if (pctSum > 0 && pctSum !== 100) {
    proposalsPct = Math.round((proposalsPct / pctSum) * 100);
    critiquePct = Math.round((critiquePct / pctSum) * 100);
    diagnosisPct = Math.max(0, 100 - proposalsPct - critiquePct);
  }

  const discourseProfile = {
    proposalsPct,
    critiquePct,
    diagnosisPct,
    topTopics: (Array.isArray(dp.topTopics) ? dp.topTopics : []).map((t) => safeStr(t, 50)).filter(Boolean).slice(0, 8),
    toneSummary: safeStr(dp.toneSummary, 400),
    evidenceStyle: safeStr(dp.evidenceStyle, 300),
  };

  const suggestedClips = (Array.isArray(parsed.suggestedClips) ? parsed.suggestedClips : [])
    .filter((c) => c && c.quote)
    .slice(0, 30)
    .map((c, idx) => ({
      id: safeStr(c.id, 40) || `clip-${idx + 1}`,
      quote: safeStr(c.quote, 1000),
      hook: safeStr(c.hook, 95),
      angle: pickEnum(c.angle, CLIP_ANGLES, 'Definición clave'),
      axisId: slugifyId(c.axisId) || 'economia',
      attributeIds: Array.from(new Set((Array.isArray(c.attributeIds) ? c.attributeIds : []).map(slugifyId).filter(Boolean))),
      date: normalizeDate(c.date),
      sourceName: safeStr(c.sourceName, 140),
      sourceUrl: safeStr(c.sourceUrl, 400),
      videoUrl: safeStr(c.videoUrl, 400),
      startTime: safeStr(c.startTime, 16),
      endTime: safeStr(c.endTime, 16),
    }));

  const attributeIds = Array.from(
    new Set([
      ...(Array.isArray(parsed.attributeIds) ? parsed.attributeIds : []).map(slugifyId),
      ...suggestedClips.flatMap((c) => c.attributeIds),
    ].filter(Boolean)),
  );

  const nb = parsed.notebook ?? {};
  const notebook = {
    notebookId: safeStr(nb.notebookId, 120),
    notebookUrl: safeStr(nb.notebookUrl, 400),
    sourcesCount: Math.max(0, Math.min(500, Number(nb.sourcesCount) || 0)),
    sourcesSummary: safeStr(nb.sourcesSummary, 240),
    analyzedAt: normalizeDate(nb.analyzedAt) || new Date().toISOString().slice(0, 10),
  };

  const definedAxes = axes.filter((a) => a.clarity !== 'Sin datos' && (a.summary || a.quote)).length;
  const clipsWithVideo = suggestedClips.filter((c) => /^https?:\/\/.+/i.test(c.videoUrl)).length;

  if (definedAxes === 0) warnings.push('Ningún eje temático tiene postura cargada (todos están en "Sin datos").');
  if (suggestedClips.length > 0 && clipsWithVideo === 0) {
    warnings.push('Los clips sugeridos aún no tienen videoUrl: quedarán guardados como guiones pendientes de recorte en el perfil.');
  }

  const data = {
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    politician: {
      name,
      party: safeStr(pol.party, 100),
      role: safeStr(pol.role, 100),
      district: safeStr(pol.district, 100),
      photoUrl: safeStr(pol.photoUrl, 400),
      bio: safeStr(pol.bio, 500),
      attributeIds,
    },
    analysis: {
      schemaVersion: ANALYSIS_SCHEMA_VERSION,
      notebook,
      executiveSummary: safeStr(parsed.executiveSummary, 600),
      trajectory: (Array.isArray(parsed.trajectory) ? parsed.trajectory : []).map((t) => safeStr(t, 160)).filter(Boolean).slice(0, 10),
      axes,
      archiveComparisons,
      promises,
      discourseProfile,
      suggestedClips,
    },
  };

  return {
    ok: errors.length === 0,
    data,
    errors,
    warnings,
    stats: {
      definedAxes,
      totalAxes: axes.length,
      archiveCount: archiveComparisons.length,
      promisesCount: promises.length,
      clipsCount: suggestedClips.length,
      clipsWithVideo,
      sourcesCount: notebook.sourcesCount,
    },
  };
}

/** Plantilla JSON vacía (sin datos inventados) lista para completar manualmente o con NotebookLM. */
export function buildEmptyNotebookLMTemplate({
  name = '',
  party = '',
  role = '',
  district = '',
  notebookUrl = '',
} = {}) {
  return JSON.stringify(
    {
      schemaVersion: ANALYSIS_SCHEMA_VERSION,
      politician: {
        name,
        party,
        role,
        district,
        bio: '',
      },
      notebook: {
        notebookUrl,
        sourcesCount: 0,
        sourcesSummary: '',
        analyzedAt: new Date().toISOString().slice(0, 10),
      },
      executiveSummary: '',
      trajectory: [],
      axes: STANDARD_AXES.map((a) => ({
        axisId: a.id,
        clarity: 'Sin datos',
        summary: '',
        quote: '',
        date: '',
        sourceName: '',
        sourceUrl: '',
      })),
      archiveComparisons: [],
      promises: [],
      discourseProfile: {
        proposalsPct: 0,
        critiquePct: 0,
        diagnosisPct: 0,
        topTopics: [],
        toneSummary: '',
        evidenceStyle: '',
      },
      attributeIds: [],
      suggestedClips: [],
    },
    null,
    2,
  );
}
