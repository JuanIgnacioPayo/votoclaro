import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BetaTrainingNotice from '../components/BetaTrainingNotice';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  ExternalLink,
  Landmark,
  RotateCcw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { CANDIDATE_STANCES } from '../data/compassData';
import { IDEOLOGY_MODEL } from '../data/ideologyModel.generated';
import { CANDIDATE_VOTES, KEY_LAWS, VOTE_BADGE } from '../data/legislativeVotes';
import { useAuth } from '../lib/AuthContext';
import { useData } from '../lib/DataContext';
import { db } from '../lib/firebase';
import { useIdeologyOverrides } from '../lib/useIdeologyOverrides';
import { usePageMeta } from '../lib/usePageMeta';
import ClaimFeedbackBar from '../components/ClaimFeedbackBar';

const COMPASS_STORAGE_KEY = 'vc_compass_answers_v1';

const TOPICS = [
  {
    id: 'estado',
    label: 'Rol del Estado',
    leftLabel: 'Estado fuerte / Obra pública',
    rightLabel: 'Estado mínimo / Desregulación',
    zones: ['Estado muy fuerte', 'Estado activo', 'Centro / Mixto', 'Estado austero', 'Estado mínimo'],
    zoneDescriptions: [
      'Propone un Estado grande que planifique la economía, controle sectores estratégicos y nacionalice empresas clave.',
      'Defiende un Estado presente que invierta en obra pública, ciencia y asistencia social, conviviendo con el sector privado.',
      'Combina equilibrio fiscal con intervención estatal puntual en infraestructura, educación o áreas estratégicas.',
      'Prioriza bajar el gasto público y los impuestos, con alianzas público-privadas y menos regulaciones.',
      'Busca achicar drásticamente el Estado, eliminar ministerios, desregular a fondo y privatizar empresas públicas.',
    ],
  },
  {
    id: 'industria',
    label: 'Industria vs. Apertura',
    leftLabel: 'Proteccionismo industrial',
    rightLabel: 'Apertura importadora',
    zones: ['Proteccionismo fuerte', 'Protección PyME', 'Equilibrio', 'Apertura gradual', 'Apertura amplia'],
    zoneDescriptions: [
      'Impulsa aranceles altos, sustitución de importaciones y administración estricta del comercio exterior para defender fábricas locales.',
      'Cuida el mercado interno y las PyMEs con incentivos y filtros a importaciones que compitan deslealmente.',
      'Busca balancear protección de sectores sensibles con integración comercial gradual al mundo.',
      'Promueve abrir mercados y bajar trabas progresivamente para ganar competitividad exportadora.',
      'Propone apertura comercial amplia y baja fuerte de aranceles para que bajen los precios al consumidor.',
    ],
  },
  {
    id: 'trabajo',
    label: 'Trabajo y salarios',
    leftLabel: 'Paritarias y sindicatos',
    rightLabel: 'Flexibilización laboral',
    zones: ['Fuerte protección', 'Paritarias activas', 'Mixto', 'Modernización', 'Flexibilización plena'],
    zoneDescriptions: [
      'Propone reducir la jornada laboral, prohibir despidos y ampliar el poder sindical y los pisos salariales.',
      'Defiende paritarias libres, indemnizaciones tradicionales y protección legal frente a despidos.',
      'Combina derechos laborales básicos con incentivos específicos para blanquear empleo en PyMEs.',
      'Impulsa modernizar convenios, bajar cargas patronales y reducir la litigiosidad laboral.',
      'Propone flexibilización profunda: reemplazar indemnizaciones por fondos de cese y limitar el peso sindical.',
    ],
  },
  {
    id: 'tarifas',
    label: 'Tarifas y subsidios',
    leftLabel: 'Tarifas reguladas / Subsidios',
    rightLabel: 'Precios de mercado',
    zones: ['Tarifas congeladas', 'Subsidios amplios', 'Tarifa social', 'Quita gradual', 'Sin subsidios'],
    zoneDescriptions: [
      'Propone servicios públicos bajo control estatal con tarifas pesificadas y atadas al salario.',
      'Mantiene subsidios amplios a luz, gas y transporte para cuidar el poder adquisitivo de las familias.',
      'Acompaña actualización de tarifas pero con tarifa social fuerte para hogares de ingresos bajos y medios.',
      'Reduce subsidios de manera escalonada para bajar el déficit fiscal sin un salto único brusco.',
      'Elimina subsidios para que las boletas reflejen el costo real de mercado sin intervención estatal.',
    ],
  },
  {
    id: 'educacion',
    label: 'Educación y salud',
    leftLabel: '100% pública y gratuita',
    rightLabel: 'Auditorías / Arancel / Vouchers',
    zones: ['Pública blindada', 'Más presupuesto', 'Gratuita c/ control', 'Ajuste y auditoría', 'Arancel / Vouchers'],
    zoneDescriptions: [
      'Defiende educación y salud 100% públicas, gratuitas y universales con presupuesto blindado por ley.',
      'Propone aumentar la inversión en universidades nacionales, CONICET y hospitales públicos gratuitos.',
      'Sostiene la gratuidad para residentes combinada con auditorías claras y control de gestión.',
      'Prioriza el techo fiscal, auditorías estrictas y límites al crecimiento del gasto universitario.',
      'Impulsa arancelar extranjeros no residentes, mayor competencia privada o esquemas tipo vouchers.',
    ],
  },
  {
    id: 'seguridad',
    label: 'Seguridad y justicia',
    leftLabel: 'Garantismo / Control civil',
    rightLabel: 'Mano dura / Orden',
    zones: ['Garantismo fuerte', 'Prevención social', 'Intermedio', 'Firmeza policial', 'Mano dura plena'],
    zoneDescriptions: [
      'Se opone a la mano dura, prioriza control ciudadano de fuerzas, derechos humanos y foco en causas sociales.',
      'Combina prevención social, reforma policial con control civil y persecución del lavado de dinero narco.',
      'Busca equilibrio entre presencia policial, justicia ágil y políticas de inclusión en barrios vulnerables.',
      'Prioriza firmeza policial, coordinación federal, tecnología e inteligencia criminal contra el delito.',
      'Impulsa mano dura: baja de imputabilidad, penas más duras, protocolos antipiquetes y respaldo total a fuerzas.',
    ],
  },
  {
    id: 'exterior',
    label: 'Política exterior',
    leftLabel: 'Mercosur / Sur / Soberanía',
    rightLabel: 'EE.UU. / Israel / Occidente',
    zones: ['Ruptura FMI / Sur', 'Multilateralismo', 'Pragmático', 'Pro-Occidente', 'Alineamiento pleno'],
    zoneDescriptions: [
      'Plantea independencia frente a EE.UU., ruptura con el FMI y unidad latinoamericana soberana.',
      'Prioriza Mercosur, América Latina y comercio abierto con todos los bloques, incluidos China y BRICS.',
      'Sostiene relaciones comerciales pragmáticas sin atarse ideológicamente a un solo bloque.',
      'Favorece inserción pro-mercado con Occidente, Unión Europea y acuerdos bilaterales.',
      'Impulsa alineamiento estratégico directo con Estados Unidos, Israel y Occidente, tomando distancia de BRICS.',
    ],
  },
  {
    id: 'deuda',
    label: 'Dólar y deuda',
    leftLabel: 'Control cambiario / Peso fuerte',
    rightLabel: 'Dolarización / Mercado libre',
    zones: ['Control estricto', 'Regulación cambiaria', 'BCRA independiente', 'Salida del cepo', 'Competencia / Dolarización'],
    zoneDescriptions: [
      'Propone investigar o desconocer la deuda con el FMI, nacionalizar la banca y controlar estrictamente divisas.',
      'Defiende moneda nacional, regulación cambiaria y acumulación de reservas vía exportaciones.',
      'Impulsa un Banco Central independiente, disciplina fiscal y tipo de cambio unificado sin shocks.',
      'Prioriza levantar el cepo, honrar deuda y volver a financiarse en los mercados internacionales.',
      'Propone emisión cero, competencia de monedas o dolarización y ajuste fiscal de shock.',
    ],
  },
  {
    id: 'soberania',
    label: 'Soberanía vs. Agenda global',
    leftLabel: 'Nacionalismo / Anti-Agenda 2030',
    rightLabel: 'Agenda 2030 / Multilateralismo',
    zones: ['Nacionalismo fuerte', 'Cautela soberana', 'Equilibrio', 'Multilateralismo', 'Agenda 2030 plena'],
    zoneDescriptions: [
      'Rechaza el globalismo, la Agenda 2030 y la dependencia comercial tanto de EE. UU. como de China.',
      'Rechaza la Agenda 2030 e imposiciones supranacionales, priorizando soberanía territorial o interés nacional.',
      'Mantiene relaciones pragmáticas con organismos internacionales sin adhesión rígida a agendas globales.',
      'Promueve cooperación activa con ONU, OCDE, BID/CAF y consensos ambientales internacionales.',
      'Adhiere de lleno a la Agenda 2030, el multilateralismo, créditos de bancos globales y alianzas con China/BRICS.',
    ],
  },
];

function readSavedCompass() {
  try {
    const raw = localStorage.getItem(COMPASS_STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' && Object.keys(obj).length > 0 ? obj : null;
  } catch {
    return null;
  }
}

function shortLeaderName(name) {
  const map = {
    'Cristina Fernández de Kirchner': 'Cristina Kirchner',
    'Nicolás del Caño': 'Nicolás del Caño',
    'Miguel Ángel Pichetto': 'Miguel Pichetto',
  };
  if (map[name]) return map[name];
  const parts = String(name || '').trim().split(/\s+/);
  return parts.length <= 2 ? name : `${parts[0]} ${parts[parts.length - 1]}`;
}

/** Mapea un valor (-2..+2) a índice de zona 0..4 (extremos reservados a |val| >= 1.55) */
function scoreToZone(val) {
  if (val <= -1.55) return 0;
  if (val <= -0.45) return 1;
  if (val < 0.45) return 2;
  if (val < 1.55) return 3;
  return 4;
}

const ZONE_BG = [
  'border-rose-400/20 bg-rose-500/[0.05]',
  'border-amber-400/20 bg-amber-400/[0.04]',
  'border-white/12 bg-white/[0.03]',
  'border-sky-400/20 bg-sky-400/[0.05]',
  'border-brand-400/25 bg-brand-400/[0.08]',
];

export default function IdeologyMapPage() {
  usePageMeta({
    title: 'Espectro por tema y votos reales en leyes clave | A Quién Voto',
    description:
      'Mirá de forma simple dónde se ubica cada uno de los 18 dirigentes argentinos tema por tema (sin mezclar ejes) y cómo votaron en las leyes clave del Congreso. Sin baits, sin fakes, sin mentiras ni manipulaciones.',
    path: '/mapa',
  });

  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { politiciansById } = useData();
  const overrides = useIdeologyOverrides();

  const [topicId, setTopicId] = useState(TOPICS[0].id);
  const [selectedId, setSelectedId] = useState('javier-milei');
  const [activeLawId, setActiveLawId] = useState(KEY_LAWS[0].id);
  const [curationMode, setCurationMode] = useState(false);
  const [savingId, setSavingId] = useState('');
  const [openZoneInfo, setOpenZoneInfo] = useState({});
  const [hoveredId, setHoveredId] = useState('');

  const toggleZoneInfo = (zIdx) => {
    const key = `${topicId}-${zIdx}`;
    setOpenZoneInfo((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const topic = TOPICS.find((t) => t.id === topicId) || TOPICS[0];
  const savedUserAnswers = useMemo(() => readSavedCompass(), []);
  const userTopicVal = typeof savedUserAnswers?.[topic.id] === 'number' ? savedUserAnswers[topic.id] : null;
  const userZone = userTopicVal !== null ? scoreToZone(userTopicVal) : null;

  // Lista completa de los 18 dirigentes con puntaje vigente (curación admin > modelo calibrado)
  const items = useMemo(() => {
    return Object.keys(CANDIDATE_STANCES).map((id) => {
      const modelEntry = IDEOLOGY_MODEL?.[id];
      const baseScore =
        typeof modelEntry?.scores?.[topic.id] === 'number'
          ? modelEntry.scores[topic.id]
          : CANDIDATE_STANCES[id]?.[topic.id] ?? 0;
      const ov = overrides?.[id];
      const isCurated = typeof ov?.[topic.id] === 'number';
      const score = isCurated ? ov[topic.id] : baseScore;
      const pol = politiciansById?.[id] || { id, name: id, role: '' };
      return {
        id,
        pol,
        score,
        baseScore,
        isCurated,
        zone: scoreToZone(score),
        sourcesCount: modelEntry?.sourcesCount || 0,
        confidence: modelEntry?.confidence || 'Media',
        breakdown: modelEntry?.breakdown?.[topic.id] || null,
      };
    });
  }, [topic.id, overrides, politiciansById]);

  const zonesBuckets = useMemo(() => {
    const buckets = [[], [], [], [], []];
    for (const it of items) {
      buckets[it.zone].push(it);
    }
    for (const b of buckets) {
      b.sort((a, b2) => a.score - b2.score);
    }
    return buckets;
  }, [items]);

  // Posiciones lineales (0..100%) con apilamiento vertical inteligente (filas) para que ninguna cara se pise
  const linearNodes = useMemo(() => {
    const sorted = [...items].sort((a, b) => a.score - b.score || a.id.localeCompare(b.id));
    const placed = [];
    const ROW_HEIGHT = 48;
    const MIN_X_GAP_PCT = 6.2;

    for (const it of sorted) {
      const pct = Math.max(4, Math.min(96, ((it.score + 2) / 4) * 92 + 4));
      let row = 0;
      while (
        placed.some((p) => p.row === row && Math.abs(p.pct - pct) < MIN_X_GAP_PCT) &&
        row < 4
      ) {
        row += 1;
      }
      placed.push({ ...it, pct, row, yOffset: row * ROW_HEIGHT });
    }
    const maxRow = placed.reduce((m, p) => Math.max(m, p.row), 0);
    return { placed, trackHeight: (maxRow + 1) * ROW_HEIGHT + 28 };
  }, [items]);

  const userPct = userTopicVal !== null ? Math.max(4, Math.min(96, ((userTopicVal + 2) / 4) * 92 + 4)) : null;

  const selectedItem = items.find((x) => x.id === selectedId) || items[0];

  const saveCuratedScore = async (polId, nextScore) => {
    if (!db || !isAdmin) return;
    const clamped = Math.max(-2, Math.min(2, Math.round(nextScore * 2) / 2));
    setSavingId(polId);
    try {
      await setDoc(
        doc(db, 'ideology_overrides', polId),
        {
          [topic.id]: clamped,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } finally {
      setSavingId('');
    }
  };

  const resetCuratedScore = async (polId, baseScore) => {
    if (!db || !isAdmin) return;
    setSavingId(polId);
    try {
      await setDoc(
        doc(db, 'ideology_overrides', polId),
        {
          [topic.id]: baseScore,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } finally {
      setSavingId('');
    }
  };

  const activeLaw = KEY_LAWS.find((l) => l.id === activeLawId) || KEY_LAWS[0];

  const lawGroups = useMemo(() => {
    const groups = { favor: [], contra: [], abstencion: [] };
    for (const [id, votes] of Object.entries(CANDIDATE_VOTES)) {
      const entry = votes?.[activeLaw.id];
      if (!entry) continue;
      const pol = politiciansById?.[id] || { id, name: id };
      const item = { id, pol, ...entry };
      if (entry.code === 'favor' || entry.code === 'apoyo') groups.favor.push(item);
      else if (entry.code === 'contra' || entry.code === 'rechazo') groups.contra.push(item);
      else groups.abstencion.push(item);
    }
    return groups;
  }, [activeLaw.id, politiciansById]);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pb-16 pt-5 sm:px-5 sm:pt-8 lg:px-6">
      {/* Navegación */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} /> Volver
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setCurationMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                curationMode
                  ? 'border-emerald-400 bg-emerald-400 text-ink-950'
                  : 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/20'
              }`}
            >
              <SlidersHorizontal size={13} />
              {curationMode ? 'Curación activa' : 'Curar posiciones (Admin)'}
            </button>
          )}
          <Link
            to="/brujula"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-xs font-bold text-brand-200 hover:bg-brand-400/20"
          >
            <Compass size={14} /> {savedUserAnswers ? 'Actualizar mi test' : 'Test: ¿A quién voto?'}
          </Link>
          <Link
            to="/comparar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 hover:border-white/25 hover:text-white"
          >
            <Scale size={14} /> Comparar
          </Link>
        </div>
      </div>

      {/* Header */}
      <header className="mb-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          Espectro simple por tema · 1 eje a la vez · Beta
        </span>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
          Dónde está cada dirigente, tema por tema
        </h1>
        <p className="mt-1.5 text-xs text-white/60 sm:text-sm">
          Sin mezclar ejes ni etiquetas confusas. Elegí un tema concreto para ver el espectro completo de los 18 dirigentes y sus votos reales.
        </p>
      </header>

      <BetaTrainingNotice featureName="El Espectro ideológico" />

      {/* Selector de tema (1D) */}
      <div className="mb-5 flex flex-wrap justify-center gap-1.5">
        {TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTopicId(t.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              t.id === topic.id
                ? 'bg-brand-400 text-ink-950'
                : 'border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Espectro 1D de 5 zonas */}
      <section className="card space-y-4 p-4 sm:p-5">
        {/* Título del gráfico activo + flechas notorias para cambiar de tema */}
        {(() => {
          const curIdx = TOPICS.findIndex((t) => t.id === topic.id);
          const prevTopic = curIdx > 0 ? TOPICS[curIdx - 1] : null;
          const nextTopic = curIdx + 1 < TOPICS.length ? TOPICS[curIdx + 1] : null;
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <button
                type="button"
                disabled={!prevTopic}
                onClick={() => prevTopic && setTopicId(prevTopic.id)}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs font-bold text-white/85 transition hover:border-brand-400/50 hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft size={15} />
                <span className="hidden sm:inline">{prevTopic ? prevTopic.label : 'Anterior'}</span>
              </button>

              <div className="text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                  Eje {curIdx + 1} de {TOPICS.length}
                </p>
                <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {topic.label}
                </h2>
                <p className="mt-1 text-xs font-medium text-white/60">
                  Cliqueá sobre el dirigente para saber por qué está ahí
                </p>
              </div>

              <button
                type="button"
                disabled={!nextTopic}
                onClick={() => nextTopic && setTopicId(nextTopic.id)}
                className="inline-flex items-center gap-1 rounded-xl bg-brand-400 px-3 py-1.5 text-xs font-extrabold text-ink-950 shadow transition hover:bg-brand-300 disabled:opacity-30"
              >
                <span className="hidden sm:inline">{nextTopic ? `Siguiente: ${nextTopic.label}` : 'Último'}</span>
                <span className="sm:hidden">Siguiente</span>
                <ChevronRight size={15} />
              </button>
            </div>
          );
        })()}

        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 text-xs font-bold">
          <span className="text-rose-300">← {topic.leftLabel}</span>
          <span className="text-brand-300">{topic.rightLabel} →</span>
        </div>

        {/* Gráfico lineal horizontal con degradado de colores + caras de los 18 dirigentes + hover */}
        <div className="relative rounded-2xl border border-white/[0.08] bg-black/35 px-3 pb-5 pt-7 sm:px-5">
          {/* Pista con caras posicionadas exactamente según su puntaje (-2..+2) */}
          <div className="relative w-full" style={{ height: `${linearNodes.trackHeight}px` }}>
            {/* Guías verticales suaves de las 5 zonas */}
            {[20, 40, 60, 80].map((x) => (
              <div
                key={x}
                className="pointer-events-none absolute bottom-0 top-0 w-px bg-white/[0.07]"
                style={{ left: `${x}%` }}
              />
            ))}

            {/* Caras circulares de los 18 dirigentes */}
            {linearNodes.placed.map((it) => {
              const isSel = it.id === selectedId;
              const isHov = it.id === hoveredId;
              const showTip = isHov || isSel;
              return (
                <div
                  key={it.id}
                  className="absolute -translate-x-1/2 transition-all duration-200"
                  style={{
                    left: `${it.pct}%`,
                    bottom: `${it.yOffset + 16}px`,
                    zIndex: isHov ? 40 : isSel ? 30 : 10 + it.row,
                  }}
                >
                  {/* Tooltip en hover (o seleccionado) */}
                  {showTip && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/15 bg-ink-950/95 px-2.5 py-1 text-center shadow-xl backdrop-blur-md">
                      <p className="text-[11px] font-extrabold text-white">{it.pol.name}</p>
                      <p className="text-[9px] font-semibold text-brand-300">
                        {topic.zones[it.zone]} ({it.score > 0 ? `+${it.score}` : it.score})
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedId(it.id)}
                    onMouseEnter={() => setHoveredId(it.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === it.id ? '' : prev))}
                    onFocus={() => setHoveredId(it.id)}
                    onBlur={() => setHoveredId((prev) => (prev === it.id ? '' : prev))}
                    aria-label={`${it.pol.name} — ${topic.zones[it.zone]}`}
                    className={`relative block h-10 w-10 overflow-hidden rounded-full border-2 shadow-lg transition duration-150 sm:h-11 sm:w-11 ${
                      isSel
                        ? 'scale-110 border-brand-400 ring-4 ring-brand-400/30'
                        : isHov
                          ? 'scale-110 border-white ring-2 ring-white/25'
                          : it.isCurated
                            ? 'border-emerald-400/80 hover:scale-110'
                            : 'border-white/35 hover:scale-110 hover:border-white'
                    }`}
                  >
                    <img
                      src={`/avatars/${it.id}.jpg?v=2`}
                      alt={it.pol.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                </div>
              );
            })}

            {/* Línea principal con degradado continuo de colores */}
            <div className="absolute inset-x-0 bottom-2 h-2.5 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 via-50% to-brand-400 shadow-[0_0_16px_rgba(56,189,248,0.25)]" />

            {/* Marcador "VOS" sobre la línea si el usuario hizo la Brújula */}
            {userPct !== null && (
              <div
                className="pointer-events-none absolute bottom-0 -translate-x-1/2 z-30 flex flex-col items-center"
                style={{ left: `${userPct}%` }}
              >
                <span className="mb-1 rounded-full bg-emerald-400 px-2 py-0.5 text-[9px] font-black text-ink-950 shadow-[0_0_12px_rgba(52,211,153,0.8)]">
                  VOS
                </span>
                <span className="h-4 w-4 rounded-full border-2 border-ink-950 bg-emerald-400 shadow" />
              </div>
            )}
          </div>

          {/* 5 etiquetas de zona debajo de la línea, cada una con flecha desplegable explicativa */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
            {topic.zones.map((zoneLabel, zIdx) => {
              const infoOpen = Boolean(openZoneInfo[`${topic.id}-${zIdx}`]);
              const zoneDesc = topic.zoneDescriptions?.[zIdx] || '';
              const isUserHere = userZone === zIdx;
              const dotColor = [
                'bg-rose-400',
                'bg-amber-400',
                'bg-white/60',
                'bg-sky-300',
                'bg-brand-400',
              ][zIdx];
              return (
                <div
                  key={zoneLabel}
                  className={`rounded-xl border px-2.5 py-2 transition ${ZONE_BG[zIdx]} ${
                    isUserHere ? 'ring-1 ring-emerald-400/70' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleZoneInfo(zIdx)}
                    aria-expanded={infoOpen}
                    title="Ver qué significa esta zona"
                    className="flex w-full items-center justify-between gap-1 text-left text-[10px] font-extrabold uppercase tracking-wide text-white/80 hover:text-white"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                      <span className="truncate">{zoneLabel}</span>
                    </span>
                    {zoneDesc &&
                      (infoOpen ? (
                        <ChevronUp size={13} className="shrink-0 text-brand-300" />
                      ) : (
                        <ChevronDown size={13} className="shrink-0 text-white/50" />
                      ))}
                  </button>
                  {infoOpen && zoneDesc && (
                    <p className="mt-1.5 border-t border-white/[0.08] pt-1.5 text-[11px] font-normal normal-case leading-snug text-white/75">
                      {zoneDesc}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {!savedUserAnswers && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-400/20 bg-brand-400/[0.06] px-3.5 py-2 text-[11px] text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={13} className="text-brand-300" />
              ¿Querés ver en qué zona caés vos en cada tema?
            </span>
            <Link to="/brujula" className="font-bold text-brand-300 hover:underline">
              Hacer el test para ver a quién voto (1 min) →
            </Link>
          </div>
        )}
      </section>

      {/* Panel auditable del dirigente seleccionado */}
      {selectedItem && (
        <section className="card mt-4 space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={`/avatars/${selectedItem.id}.jpg?v=2`}
                alt={selectedItem.pol.name}
                className="h-12 w-12 shrink-0 rounded-xl border border-brand-400/40 object-cover object-top"
              />
              <div>
                <h2 className="text-base font-extrabold text-white">{selectedItem.pol.name}</h2>
                <p className="text-xs text-white/55">
                  {selectedItem.pol.role || 'Dirigente'} · Zona en «{topic.label}»:{' '}
                  <strong className="text-brand-200">{topic.zones[selectedItem.zone]}</strong> ({selectedItem.score > 0 ? `+${selectedItem.score}` : selectedItem.score})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedItem.sourcesCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                  <ShieldCheck size={11} /> {selectedItem.sourcesCount} fuentes · Confianza {selectedItem.confidence}
                </span>
              )}
              <Link to={`/perfiles/${selectedItem.id}`} className="btn-primary py-1.5 text-xs">
                Ver ficha completa
              </Link>
            </div>
          </div>

          {/* Slider rápido de curación si es Admin */}
          {isAdmin && curationMode && (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/[0.07] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-emerald-200">
                  Curación rápida (Admin) · {selectedItem.pol.name} en «{topic.label}»
                </p>
                <button
                  type="button"
                  onClick={() => resetCuratedScore(selectedItem.id, selectedItem.baseScore)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/70 hover:text-white"
                >
                  <RotateCcw size={11} /> Volver al cálculo automático ({selectedItem.baseScore})
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-3">
                <span className="text-[10px] text-white/60">-2</span>
                <input
                  type="range"
                  min={-2}
                  max={2}
                  step={0.5}
                  value={selectedItem.score}
                  onChange={(e) => saveCuratedScore(selectedItem.id, Number(e.target.value))}
                  className="flex-1 accent-emerald-400"
                />
                <span className="text-[10px] text-white/60">+2</span>
                <span className="w-10 text-right font-mono font-bold text-emerald-200">
                  {selectedItem.score > 0 ? `+${selectedItem.score}` : selectedItem.score}
                </span>
              </div>
              <p className="mt-1.5 text-[10px] text-white/55">
                Se guarda al instante en Firestore y actualiza tanto este espectro como el diagnóstico del test.
              </p>
            </div>
          )}

          {selectedItem.breakdown?.excerpt && (
            <div className="rounded-xl border border-white/[0.08] bg-black/30 p-3.5 text-xs leading-relaxed text-white/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                ¿Por qué está en esta zona en «{topic.label}»?
              </p>
              <p className="mt-1">{selectedItem.breakdown.excerpt}</p>
              {selectedItem.breakdown.voteEvidence?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2">
                  {selectedItem.breakdown.voteEvidence.map((ve) => (
                    <span
                      key={ve.lawId}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/75"
                    >
                      {ve.lawTitle}: <strong>{ve.badge}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <ClaimFeedbackBar
            politicianId={selectedItem.id}
            politicianName={selectedItem.pol.name}
            kind={`espectro_${topic.id}`}
            claimTitle={`Ubicación en «${topic.label}» (${topic.zones[selectedItem.zone]})`}
            claimText={`${selectedItem.pol.name} figura en la zona "${topic.zones[selectedItem.zone]}" (${selectedItem.score}) en ${topic.label}.`}
          />
        </section>
      )}

      {/* Sección 2: Votos reales en leyes clave */}
      <section className="mt-10 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-brand-400" />
            <h2 className="text-base font-extrabold text-white sm:text-xl">
              Hechos y votos reales en leyes clave
            </h2>
          </div>
          <p className="text-xs text-white/55">
            Seleccioná una ley para ver quién votó o promulgó a favor y quién rechazó o vetó (diferenciando voto en banca/Ejecutivo de postura pública sin banca).
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {KEY_LAWS.map((law) => (
            <button
              key={law.id}
              type="button"
              onClick={() => setActiveLawId(law.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                law.id === activeLaw.id
                  ? 'bg-brand-400 text-ink-950'
                  : 'border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
              }`}
            >
              {law.title.split('(')[0].trim()} ({law.year})
            </button>
          ))}
        </div>

        <div className="card space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-white sm:text-base">{activeLaw.title}</h3>
              <p className="mt-1 text-xs text-white/65">{activeLaw.summary}</p>
            </div>
            <a
              href="https://votoclaro.com.ar"
              target="_blank"
              rel="noopener"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/10 px-3 py-1.5 text-[11px] font-extrabold text-brand-200 transition hover:bg-brand-400/20"
            >
              <Landmark size={13} /> Ver los 257 Diputados y 72 Senadores en votoclaro.com.ar <ExternalLink size={11} />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                A favor / Apoyó ({lawGroups.favor.length})
              </p>
              <ul className="mt-2.5 space-y-2">
                {lawGroups.favor.map((item) => {
                  const badge = VOTE_BADGE[item.code];
                  return (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      <img
                        src={`/avatars/${item.id}.jpg?v=2`}
                        alt=""
                        className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link to={`/perfiles/${item.id}`} className="font-bold text-white hover:text-brand-300">
                            {item.pol.name}
                          </Link>
                          <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-white/60">{item.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-3.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                En contra / Vetó / Rechazó ({lawGroups.contra.length})
              </p>
              <ul className="mt-2.5 space-y-2">
                {lawGroups.contra.map((item) => {
                  const badge = VOTE_BADGE[item.code];
                  return (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      <img
                        src={`/avatars/${item.id}.jpg?v=2`}
                        alt=""
                        className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link to={`/perfiles/${item.id}`} className="font-bold text-white hover:text-brand-300">
                            {item.pol.name}
                          </Link>
                          <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-white/60">{item.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {lawGroups.abstencion.length > 0 && (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-xs">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Abstención / Postura intermedia ({lawGroups.abstencion.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {lawGroups.abstencion.map((item) => (
                  <Link key={item.id} to={`/perfiles/${item.id}`} className="text-white/80 hover:text-brand-300">
                    <strong>{item.pol.name}:</strong> {item.note}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
