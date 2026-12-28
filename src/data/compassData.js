/**
 * Datos neutrales y verificables para:
 * 1) Brújula «¿A quién voto?» (/brujula): 8 preguntas concretas sobre ejes clave de Argentina.
 * 2) Comparador cara a cara (/comparar/:slug): duelos de mayor búsqueda orgánica en Google Argentina.
 *
 * Escala de cada eje: -2 (intervención estatal fuerte / proteccionismo / rol público central)
 * a +2 (desregulación amplia / apertura comercial / reducción drástica del Estado).
 * Ninguna posición es "buena" ni "mala": solo refleja posturas públicas documentadas.
 */

export const COMPASS_QUESTIONS = [
  {
    id: 'estado',
    axis: 'Rol del Estado y gasto público',
    question: '¿Qué tamaño y rol debería tener el Estado nacional en la economía?',
    options: [
      { value: 2, label: 'Estado mínimo: achicar drásticamente gasto, ministerios y privatizar empresas públicas.' },
      { value: 1, label: 'Estado austero y equilibrado, con alianzas público-privadas y menos impuestos.' },
      { value: -1, label: 'Estado activo que invierta en obra pública, ciencia y sectores estratégicos.' },
      { value: -2, label: 'Estado fuerte que planifique la economía y nacionalice recursos estratégicos.' },
    ],
  },
  {
    id: 'industria',
    axis: 'Industria nacional vs. apertura importadora',
    question: '¿Cómo debería manejar Argentina las importaciones y la industria local?',
    options: [
      { value: 2, label: 'Apertura comercial amplia y baja de aranceles para que bajen los precios al consumidor.' },
      { value: 1, label: 'Integración gradual al mundo con incentivos exportadores y baja de costos impositivos.' },
      { value: -1, label: 'Proteger la industria nacional y las PyMEs con administración inteligente del comercio.' },
      { value: -2, label: 'Fuerte protección arancelaria, sustitución de importaciones y control del comercio exterior.' },
    ],
  },
  {
    id: 'trabajo',
    axis: 'Reforma laboral y sindicatos',
    question: '¿Qué cambios creés que necesita el régimen laboral argentino?',
    options: [
      { value: 2, label: 'Flexibilización profunda: reemplazar indemnizaciones, reducir cargas y limitar el poder sindical.' },
      { value: 1, label: 'Modernizar convenios para PyMEs y bajar costos laborales manteniendo derechos básicos.' },
      { value: -1, label: 'Fortalecer paritarias libres, empleo registrado y protección frente a despidos.' },
      { value: -2, label: 'Reducir la jornada laboral, prohibir despidos y ampliar derechos sindicales.' },
    ],
  },
  {
    id: 'tarifas',
    axis: 'Tarifas, subsidios y precios regulados',
    question: '¿Qué debería hacerse con las tarifas de luz, gas, agua y transporte?',
    options: [
      { value: 2, label: 'Eliminar subsidios y que las tarifas reflejen el costo real de mercado sin intervención.' },
      { value: 1, label: 'Quita gradual de subsidios con tarifa social focalizada solo en sectores vulnerables.' },
      { value: -1, label: 'Tarifas reguladas acordes al salario y subsidios para sostener el poder adquisitivo.' },
      { value: -2, label: 'Servicios públicos bajo control estatal con tarifas pesificadas y congeladas según ingresos.' },
    ],
  },
  {
    id: 'educacion',
    axis: 'Universidad pública y salud',
    question: '¿Cómo debería financiarse y organizarse la educación universitaria y la salud pública?',
    options: [
      { value: 2, label: 'Arancelar extranjeros, auditar a fondo y avanzar hacia esquemas de vouchers o competencia.' },
      { value: 1, label: 'Mantener la gratuidad para residentes pero con auditorías estrictas y límites presupuestarios.' },
      { value: -1, label: 'Aumentar el presupuesto de universidades y hospitales públicos garantizando acceso gratuito.' },
      { value: -2, label: 'Educación y salud 100% públicas, gratuitas y universales con presupuesto blindado por ley.' },
    ],
  },
  {
    id: 'seguridad',
    axis: 'Seguridad y justicia',
    question: '¿Qué enfoque priorizás para bajar la inseguridad y el narcotráfico?',
    options: [
      { value: 2, label: 'Mano dura: baja de imputabilidad, mayores penas, protocolos estrictos y respaldo total a fuerzas.' },
      { value: 1, label: 'Firmeza policial y coordinación federal con tecnología, inteligencia criminal y justicia rápida.' },
      { value: -1, label: 'Prevención social, reforma policial con control civil y persecución del lavado narco.' },
      { value: -2, label: 'Desmilitarización, control ciudadano de fuerzas y políticas sociales contra las causas del delito.' },
    ],
  },
  {
    id: 'exterior',
    axis: 'Política exterior y comercio',
    question: '¿Con qué bloque internacional debería alinearse prioritariamente Argentina?',
    options: [
      { value: 2, label: 'Alineamiento estratégico con Estados Unidos, Israel y Occidente; distancia de BRICS.' },
      { value: 1, label: 'Inserción pragmática pro-mercado con Occidente, UE y acuerdos bilaterales abiertos.' },
      { value: -1, label: 'Multilateralismo soberano: fortalecer Mercosur, América Latina y comerciar con todos (incluida China).' },
      { value: -2, label: 'Ruptura con el FMI, independencia frente a EE.UU. y unidad latinoamericana antiimperialista.' },
    ],
  },
  {
    id: 'deuda',
    axis: 'Deuda, dólar y política monetaria',
    question: '¿Qué camino preferís para estabilizar el dólar y la inflación?',
    options: [
      { value: 2, label: 'Competencia de monedas o dolarización, emisión cero y ajuste fiscal de shock.' },
      { value: 1, label: 'Banco Central independiente, disciplina fiscal y salida ordenada del cepo.' },
      { value: -1, label: 'Moneda nacional fuerte con acumulación de reservas vía exportaciones y regulación cambiaria.' },
      { value: -2, label: 'Desconocer o investigar la deuda con el FMI, nacionalizar la banca y controlar divisas.' },
    ],
  },
];

/**
 * Vectores verificados de postura pública para los 18 dirigentes analizados en A Quién Voto.
 * Cada valor (-2..+2) corresponde a las 8 preguntas de COMPASS_QUESTIONS.
 */
export const CANDIDATE_STANCES = {
  'javier-milei': {
    estado: 2, industria: 2, trabajo: 2, tarifas: 2, educacion: 2, seguridad: 2, exterior: 2, deuda: 2,
  },
  'karina-milei': {
    estado: 2, industria: 2, trabajo: 2, tarifas: 2, educacion: 2, seguridad: 2, exterior: 2, deuda: 2,
  },
  'patricia-bullrich': {
    estado: 2, industria: 1.5, trabajo: 2, tarifas: 2, educacion: 1.5, seguridad: 2, exterior: 2, deuda: 1.5,
  },
  'mauricio-macri': {
    estado: 1.5, industria: 1.5, trabajo: 1.5, tarifas: 1.5, educacion: 1, seguridad: 1.5, exterior: 1.5, deuda: 1.5,
  },
  'jorge-macri': {
    estado: 1.2, industria: 1.2, trabajo: 1.3, tarifas: 1.3, educacion: 0.8, seguridad: 1.6, exterior: 1.3, deuda: 1.2,
  },
  'victoria-villarruel': {
    estado: 1.2, industria: 0.5, trabajo: 1.2, tarifas: 1.2, educacion: 0.8, seguridad: 2, exterior: 1.2, deuda: 1.2,
  },
  'miguel-angel-pichetto': {
    estado: 0.7, industria: -0.7, trabajo: 1, tarifas: 0.8, educacion: 0.3, seguridad: 1.5, exterior: 1, deuda: 0.8,
  },
  'martin-llaryora': {
    estado: 0.5, industria: -0.2, trabajo: 0.7, tarifas: 0.5, educacion: -0.3, seguridad: 1, exterior: 0.8, deuda: 0.6,
  },
  'maximiliano-pullaro': {
    estado: 0.5, industria: 0.3, trabajo: 0.7, tarifas: 0.6, educacion: -0.3, seguridad: 1.8, exterior: 0.8, deuda: 0.7,
  },
  'martin-lousteau': {
    estado: -0.6, industria: -0.5, trabajo: 0.4, tarifas: -0.7, educacion: -1.5, seguridad: -0.2, exterior: 0.9, deuda: 0.6,
  },
  'sergio-massa': {
    estado: -0.4, industria: -0.6, trabajo: -0.5, tarifas: -0.3, educacion: -1, seguridad: 0.8, exterior: -0.2, deuda: -0.2,
  },
  'guillermo-moreno': {
    estado: -0.7, industria: -2, trabajo: -1.1, tarifas: -1.2, educacion: -1, seguridad: 0.8, exterior: -1.2, deuda: -1.1,
  },
  'cesar-biondini': {
    estado: -0.8, industria: -1.6, trabajo: -0.8, tarifas: -1, educacion: -0.5, seguridad: 2, exterior: -1.5, deuda: -1.3,
  },
  'cristina-fernandez-de-kirchner': {
    estado: -1.5, industria: -1.5, trabajo: -1.5, tarifas: -1.5, educacion: -1.6, seguridad: -0.7, exterior: -1.3, deuda: -1.3,
  },
  'axel-kicillof': {
    estado: -1.6, industria: -1.6, trabajo: -1.6, tarifas: -1.6, educacion: -1.8, seguridad: -0.8, exterior: -1.4, deuda: -1.5,
  },
  'juan-grabois': {
    estado: -1.8, industria: -1.6, trabajo: -1.8, tarifas: -1.8, educacion: -1.9, seguridad: -1.3, exterior: -1.7, deuda: -1.8,
  },
  'myriam-bregman': {
    estado: -2, industria: -1.5, trabajo: -2, tarifas: -2, educacion: -2, seguridad: -2, exterior: -2, deuda: -2,
  },
  'nicolas-del-cano': {
    estado: -2, industria: -1.5, trabajo: -2, tarifas: -2, educacion: -2, seguridad: -2, exterior: -2, deuda: -2,
  },
};

import { IDEOLOGY_MODEL } from './ideologyModel.generated.js';

/**
 * Calcula afinidad (0..100%) entre las respuestas del usuario y todos los candidatos
 * usando el modelo calibrado (votos reales en leyes clave + expedientes de 38–71 fuentes)
 * y aplicando cualquier curación editorial en vivo (`overrides` desde Firestore).
 *
 * Incluye corrección anti-"efecto imán del centro": combina proximidad (Manhattan)
 * con alineación direccional para que un candidato tibio en 0 nunca gane gratis
 * frente a candidatos que sí comparten las convicciones firmes del votante.
 */
export function computeCompassMatches(answers, overrides = {}, weights = {}) {
  const answeredKeys = Object.keys(answers).filter((k) => typeof answers[k] === 'number');
  if (answeredKeys.length === 0) return [];

  const maxDiffPerQ = 4; // de -2 a +2
  const results = Object.keys(CANDIDATE_STANCES).map((id) => {
    const modelEntry = IDEOLOGY_MODEL?.[id];
    const baseVec = modelEntry?.scores || CANDIDATE_STANCES[id] || {};
    const ov = overrides?.[id] || {};
    let scoreSum = 0;
    let totalWeight = 0;
    let agreedCount = 0;
    let documentedCount = 0;
    const perAxis = [];

    for (const qId of answeredKeys) {
      const w = typeof weights[qId] === 'number' && weights[qId] > 0 ? weights[qId] : 1;
      const userVal = answers[qId];
      const hasOverride = typeof ov[qId] === 'number';
      const bd = modelEntry?.breakdown?.[qId];
      const hasEvidence = hasOverride || (bd ? bd.hasEvidence !== false : true);
      const candVal = hasOverride ? ov[qId] : typeof baseVec[qId] === 'number' ? baseVec[qId] : 0;
      const diff = Math.abs(userVal - candVal);

      // Si el dirigente NO tiene postura ni votos propios documentados en este tema,
      // NUNCA suma coincidencia (evita que gane alguien sin definiciones reales en el tema).
      if (!hasEvidence) {
        scoreSum += 0.35 * w;
        totalWeight += w;
        perAxis.push({ qId, diff: 3.5, userVal, candVal, sameSide: false, hasEvidence: false });
        continue;
      }

      documentedCount += 1;

      // 1) Proximidad base (0..1)
      let axisScore = 1 - diff / maxDiffPerQ;

      // 2) Corrección anti-imán del centro y penalización de choques frontales
      const sameSide = userVal * candVal > 0.05 || (Math.abs(userVal) < 0.35 && Math.abs(candVal) < 0.35);
      if (sameSide) {
        agreedCount += 1;
        if (Math.abs(userVal) >= 0.8 && Math.abs(candVal) >= 0.8) {
          axisScore += 0.14;
        }
      } else if (Math.abs(userVal) >= 1.0 && Math.abs(candVal) < 0.35) {
        axisScore -= 0.16;
      } else if (userVal * candVal < -0.1) {
        // Penalización más marcada en choques frontales (ej. Estado activo vs Estado mínimo)
        axisScore -= 0.18;
      }

      axisScore = Math.max(0, Math.min(1, axisScore));
      scoreSum += axisScore * w;
      totalWeight += w;
      perAxis.push({ qId, diff, userVal, candVal, sameSide, hasEvidence: true });
    }

    const pct = Math.round(Math.max(0, Math.min(100, (scoreSum / totalWeight) * 100)));
    perAxis.sort((a, b) => (a.hasEvidence === b.hasEvidence ? a.diff - b.diff : a.hasEvidence ? -1 : 1));
    return {
      id,
      pct,
      agreedCount,
      documentedCount,
      answeredTotal: answeredKeys.length,
      sourcesCount: modelEntry?.sourcesCount || 0,
      confidence: modelEntry?.confidence || 'Media',
      closestAxes: perAxis.filter((x) => x.hasEvidence && x.sameSide).slice(0, 3).map((x) => x.qId),
      furthestAxis: perAxis.length > 1 ? perAxis[perAxis.length - 1].qId : null,
      furthestDiff: perAxis.length > 1 ? perAxis[perAxis.length - 1].diff : 0,
    };
  });

  return results.sort((a, b) => b.pct - a.pct || b.agreedCount - a.agreedCount);
}

/**
 * 15 comparativas cara a cara más buscadas en Google Argentina (prerrenderizadas en SEO/AEO).
 */
export const TOP_COMPARISONS = [
  ['javier-milei', 'axel-kicillof'],
  ['javier-milei', 'cristina-fernandez-de-kirchner'],
  ['javier-milei', 'mauricio-macri'],
  ['javier-milei', 'guillermo-moreno'],
  ['javier-milei', 'victoria-villarruel'],
  ['javier-milei', 'juan-grabois'],
  ['javier-milei', 'myriam-bregman'],
  ['cristina-fernandez-de-kirchner', 'mauricio-macri'],
  ['axel-kicillof', 'mauricio-macri'],
  ['axel-kicillof', 'cristina-fernandez-de-kirchner'],
  ['patricia-bullrich', 'victoria-villarruel'],
  ['guillermo-moreno', 'axel-kicillof'],
  ['juan-grabois', 'myriam-bregman'],
  ['sergio-massa', 'javier-milei'],
  ['martin-llaryora', 'maximiliano-pullaro'],
];
