import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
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
  },
  {
    id: 'industria',
    label: 'Industria vs. Apertura',
    leftLabel: 'Proteccionismo industrial',
    rightLabel: 'Apertura importadora',
    zones: ['Proteccionismo fuerte', 'Protección PyME', 'Equilibrio', 'Apertura gradual', 'Apertura amplia'],
  },
  {
    id: 'trabajo',
    label: 'Trabajo y salarios',
    leftLabel: 'Paritarias y sindicatos',
    rightLabel: 'Flexibilización laboral',
    zones: ['Fuerte protección', 'Paritarias activas', 'Mixto', 'Modernización', 'Flexibilización plena'],
  },
  {
    id: 'tarifas',
    label: 'Tarifas y subsidios',
    leftLabel: 'Tarifas reguladas / Subsidios',
    rightLabel: 'Precios de mercado',
    zones: ['Tarifas congeladas', 'Subsidios amplios', 'Tarifa social', 'Quita gradual', 'Sin subsidios'],
  },
  {
    id: 'educacion',
    label: 'Educación y salud',
    leftLabel: '100% pública y gratuita',
    rightLabel: 'Auditorías / Arancel / Vouchers',
    zones: ['Pública blindada', 'Más presupuesto', 'Gratuita c/ control', 'Ajuste y auditoría', 'Arancel / Vouchers'],
  },
  {
    id: 'seguridad',
    label: 'Seguridad y justicia',
    leftLabel: 'Garantismo / Control civil',
    rightLabel: 'Mano dura / Orden',
    zones: ['Garantismo fuerte', 'Prevención social', 'Intermedio', 'Firmeza policial', 'Mano dura plena'],
  },
  {
    id: 'exterior',
    label: 'Política exterior',
    leftLabel: 'Mercosur / Sur / Soberanía',
    rightLabel: 'EE.UU. / Israel / Occidente',
    zones: ['Ruptura FMI / Sur', 'Multilateralismo', 'Pragmático', 'Pro-Occidente', 'Alineamiento pleno'],
  },
  {
    id: 'deuda',
    label: 'Dólar y deuda',
    leftLabel: 'Control cambiario / Peso fuerte',
    rightLabel: 'Dolarización / Mercado libre',
    zones: ['Control estricto', 'Regulación cambiaria', 'BCRA independiente', 'Salida del cepo', 'Competencia / Dolarización'],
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

/** Mapea un valor (-2..+2) a índice de zona 0..4 */
function scoreToZone(val) {
  if (val <= -1.25) return 0;
  if (val <= -0.35) return 1;
  if (val < 0.35) return 2;
  if (val < 1.25) return 3;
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
    title: 'Espectro por tema y votos reales en leyes clave | VotoClaro',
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
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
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
            <Compass size={14} /> {savedUserAnswers ? 'Actualizar mi Brújula' : 'Hacer Brújula'}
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
      <header className="mb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
          Espectro simple por tema · 1 eje a la vez
        </span>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
          Dónde está cada dirigente, tema por tema
        </h1>
        <p className="mt-1.5 text-xs text-white/60 sm:text-sm">
          Sin mezclar ejes ni etiquetas confusas. Elegí un tema concreto para ver el espectro completo de los 18 dirigentes y sus votos reales.
        </p>
      </header>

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
          <span className="text-rose-200">← {topic.leftLabel}</span>
          <span className="text-brand-200">{topic.rightLabel} →</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-5">
          {topic.zones.map((zoneLabel, zIdx) => {
            const bucket = zonesBuckets[zIdx];
            const isUserHere = userZone === zIdx;
            return (
              <div
                key={zoneLabel}
                className={`flex flex-col gap-2 rounded-2xl border p-3 ${ZONE_BG[zIdx]} ${
                  isUserHere ? 'ring-2 ring-emerald-400/70' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1 border-b border-white/[0.06] pb-1.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-white/70">
                    {zoneLabel}
                  </p>
                  {isUserHere && (
                    <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 text-[9px] font-black text-ink-950">
                      VOS
                    </span>
                  )}
                </div>

                {bucket.length === 0 ? (
                  <p className="py-2 text-center text-[11px] text-white/30">Sin dirigentes en esta zona</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 md:flex-col">
                    {bucket.map((it) => {
                      const isSel = it.id === selectedId;
                      const shortName = shortLeaderName(it.pol.name);
                      return (
                        <div
                          key={it.id}
                          className={`flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 transition ${
                            isSel
                              ? 'border-brand-400 bg-brand-400/20 text-white'
                              : 'border-white/10 bg-black/35 text-white/85 hover:border-white/25'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(it.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            <img
                              src={`/avatars/${it.id}.jpg?v=2`}
                              alt={it.pol.name}
                              className="h-7 w-7 shrink-0 rounded-full object-cover object-top"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold leading-tight">{shortName}</p>
                              {it.isCurated && (
                                <p className="text-[9px] font-semibold text-emerald-300">Curado</p>
                              )}
                            </div>
                          </button>

                          {isAdmin && curationMode && (
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                disabled={savingId === it.id || it.score <= -2}
                                onClick={() => saveCuratedScore(it.id, it.score - 0.5)}
                                title="Mover hacia la izquierda (-0.5)"
                                className="grid h-6 w-6 place-items-center rounded-md border border-white/15 bg-white/10 text-white hover:bg-brand-400 hover:text-ink-950 disabled:opacity-30"
                              >
                                <ChevronLeft size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={savingId === it.id || it.score >= 2}
                                onClick={() => saveCuratedScore(it.id, it.score + 0.5)}
                                title="Mover hacia la derecha (+0.5)"
                                className="grid h-6 w-6 place-items-center rounded-md border border-white/15 bg-white/10 text-white hover:bg-brand-400 hover:text-ink-950 disabled:opacity-30"
                              >
                                <ChevronRight size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!savedUserAnswers && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-400/20 bg-brand-400/[0.06] px-3.5 py-2 text-[11px] text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={13} className="text-brand-300" />
              ¿Querés ver en qué zona caés vos en cada tema?
            </span>
            <Link to="/brujula" className="font-bold text-brand-300 hover:underline">
              Hacer la Brújula (1 min) →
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
                Se guarda al instante en Firestore y actualiza tanto este espectro como el diagnóstico de la Brújula.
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
          <div>
            <h3 className="text-sm font-extrabold text-white sm:text-base">{activeLaw.title}</h3>
            <p className="mt-1 text-xs text-white/65">{activeLaw.summary}</p>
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
