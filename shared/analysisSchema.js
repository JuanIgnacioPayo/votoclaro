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

/** Ejemplo ficticio completo para probar el importador NotebookLM en 1 clic. */
export const SAMPLE_NOTEBOOKLM_JSON = JSON.stringify(
  {
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    politician: {
      name: 'Diego Santamaría',
      party: 'Coalición Cívica del Sur',
      role: 'Candidato a Gobernador',
      district: 'Provincia Central',
      bio: 'Perfil ficticio generado de ejemplo. Ex ministro de Producción (2020-2023) y docente universitario.',
    },
    notebook: {
      notebookUrl: 'https://notebooklm.google.com/',
      sourcesCount: 11,
      sourcesSummary: '6 entrevistas televisivas, 3 debates y plataforma electoral 2026',
      analyzedAt: '2026-10-15',
    },
    executiveSummary:
      'En las fuentes analizadas prioriza la reducción de impuestos provinciales a pymes y la digitalización de compras estatales. Presenta posturas definidas en economía y seguridad, pero mantiene definiciones abiertas en salud pública.',
    trajectory: [
      '2016–2020: Diputado provincial (Comisión de Presupuesto)',
      '2020–2023: Ministro de Producción',
      '2024–actualidad: Candidato a Gobernador por Coalición Cívica del Sur',
    ],
    axes: [
      {
        axisId: 'economia',
        clarity: 'Clara',
        summary: 'Propone eliminar ingresos brutos a pymes industriales durante los primeros 24 meses de gestión.',
        quote: 'Ninguna pyme nueva va a pagar ingresos brutos en sus primeros dos años.',
        date: '2026-08-19',
        sourceName: 'Debate Provincial (demo)',
        sourceUrl: 'https://example.com/debate-central',
      },
      {
        axisId: 'seguridad',
        clarity: 'Clara',
        summary: 'Plantea unificar el mapa del delito con monitoreo vecinal y fiscalías barriales.',
        quote: 'Sin fiscalías en los barrios, las cámaras solas no resuelven la inseguridad.',
        date: '2026-09-04',
        sourceName: 'Entrevista Canal 9 (demo)',
        sourceUrl: 'https://example.com/canal9',
      },
      {
        axisId: 'educacion',
        clarity: 'En evolución',
        summary: 'Promueve evaluaciones censales obligatorias; recientemente sumó incentivos por presentismo docente.',
        quote: 'Queremos evaluar resultados todos los años y premiar el esfuerzo en el aula.',
        date: '2026-09-22',
        sourceName: 'Foro Educativo (demo)',
      },
      {
        axisId: 'salud',
        clarity: 'Ambigua',
        summary: 'Menciona modernizar guardias hospitalarias pero sin precisar presupuesto ni plazos.',
        quote: 'Vamos a ordenar la gestión hospitalaria para bajar los tiempos de espera.',
        date: '2026-07-11',
        sourceName: 'Radio Norte (demo)',
      },
      {
        axisId: 'trabajo',
        clarity: 'Clara',
        summary: 'Impulsa créditos blandos para primer empleo joven ligados a escuelas técnicas.',
        quote: 'Cada egresado técnico tiene que salir con una pasantía paga garantizada.',
        date: '2026-08-30',
        sourceName: 'Congreso Pyme (demo)',
      },
      {
        axisId: 'institucionalidad',
        clarity: 'Clara',
        summary: 'Propone licitaciones públicas en tiempo real y ficha limpia para cargos ejecutivos.',
        quote: 'Si un funcionario tiene condena en segunda instancia no puede firmar un solo cheque del Estado.',
        date: '2026-10-02',
        sourceName: 'Charla Abierta (demo)',
      },
    ],
    archiveComparisons: [
      {
        axisId: 'economia',
        topic: 'Subsidios al transporte provincial',
        verdict: 'Cambio de postura',
        note: 'En 2022 defendió sostener el subsidio a la oferta; en 2026 propuso migrarlo a la demanda vía tarjeta nominada.',
        before: {
          quote: 'Sin subsidio directo a las empresas, el boleto se vuelve impagable para el trabajador.',
          date: '2022-05-14',
          sourceName: 'Comisión de Transporte (demo)',
        },
        after: {
          quote: 'Hay que terminar con el subsidio a las empresas y depositarlo directo en la tarjeta del usuario.',
          date: '2026-08-19',
          sourceName: 'Debate Provincial (demo)',
        },
      },
    ],
    promises: [
      {
        axisId: 'economia',
        title: 'Exención de Ingresos Brutos por 24 meses a nuevas pymes',
        quote: 'Ninguna pyme nueva va a pagar ingresos brutos en sus primeros dos años.',
        specificity: 'Medible',
        status: 'Vigente',
        date: '2026-08-19',
        sourceName: 'Debate Provincial (demo)',
      },
      {
        axisId: 'institucionalidad',
        title: 'Portal abierto de licitaciones en tiempo real',
        quote: 'En los primeros 100 días todas las licitaciones van a publicarse abiertas en línea.',
        specificity: 'Medible',
        status: 'Vigente',
        date: '2026-10-02',
        sourceName: 'Charla Abierta (demo)',
      },
    ],
    discourseProfile: {
      proposalsPct: 54,
      critiquePct: 24,
      diagnosisPct: 22,
      topTopics: ['Economía', 'Institucionalidad', 'Seguridad'],
      toneSummary: 'Tono técnico y moderado, con énfasis en gestión provincial y propuestas impositivas.',
      evidenceStyle: 'Suele respaldar sus dichos con cifras presupuestarias y ejemplos de su gestión anterior.',
    },
    attributeIds: ['economia', 'promesa', 'cambio-postura', 'transparencia'],
    suggestedClips: [
      {
        quote: 'Ninguna pyme nueva va a pagar ingresos brutos en sus primeros dos años.',
        hook: 'Promete 0% Ingresos Brutos a nuevas pymes por 2 años',
        angle: 'Promesa',
        axisId: 'economia',
        attributeIds: ['economia', 'promesa'],
        date: '2026-08-19',
        sourceName: 'Debate Provincial (demo)',
        sourceUrl: 'https://example.com/debate-central',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        startTime: '00:12',
        endTime: '00:41',
      },
      {
        quote: 'Hay que terminar con el subsidio a las empresas y depositarlo directo en la tarjeta del usuario.',
        hook: 'Archivo vs Presente: su cambio sobre el subsidio al transporte',
        angle: 'Archivo vs Presente',
        axisId: 'economia',
        attributeIds: ['cambio-postura', 'economia'],
        date: '2026-08-19',
        sourceName: 'Debate Provincial (demo)',
        sourceUrl: 'https://example.com/debate-central',
        videoUrl: '',
        startTime: '14:20',
        endTime: '14:58',
      },
    ],
  },
  null,
  2,
);
