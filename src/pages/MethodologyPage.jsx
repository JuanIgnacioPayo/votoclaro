import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Film,
  Headphones,
  History,
  Layers,
  Lock,
  PlaySquare,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import Logo from '../components/Logo';
import { usePageMeta } from '../lib/usePageMeta';
import {
  ARCHIVE_VERDICTS,
  PROMISE_STATUSES,
  STANDARD_AXES,
  STANCE_CLARITY,
} from '../../shared/analysisSchema';

const PIPELINE_STEPS = [
  {
    id: 'fuentes',
    number: '01',
    shortTitle: 'Fuentes públicas',
    title: '1. Recolección de fuentes públicas verificables',
    tagline: 'Solo material real que cualquiera puede comprobar.',
    icon: Video,
    accent: 'from-sky-400 to-cyan-400',
    badgeCls: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
    ringCls: 'border-sky-400/60 bg-sky-400/10 shadow-[0_0_28px_rgba(56,189,248,0.18)]',
    inputs: ['Entrevistas completas en YouTube', 'Debates y discursos públicos', 'Plataformas electorales y proyectos'],
    whatHappens:
      'Buscamos material directo donde el dirigente habla con sus propias palabras (sin recortes de terceros ni opiniones de panelistas). Cada fuente conserva su fecha, medio y enlace original.',
    outputs: ['Lista curada de fuentes con URL y fecha', 'Transcripciones y marcas de tiempo (mm:ss)'],
    guardrail: 'No usamos rumores, capturas sin origen ni publicaciones anónimas de redes.',
  },
  {
    id: 'cuaderno',
    number: '02',
    shortTitle: 'Cuaderno cerrado',
    title: '2. Aislamiento en cuaderno de fuentes (NotebookLM)',
    tagline: 'La IA solo puede leer ese expediente, nada más.',
    icon: BookOpen,
    accent: 'from-violet-400 to-indigo-400',
    badgeCls: 'border-violet-400/35 bg-violet-400/15 text-violet-200',
    ringCls: 'border-violet-400/60 bg-violet-400/10 shadow-[0_0_28px_rgba(167,139,250,0.18)]',
    inputs: ['Todas las fuentes recolectadas del candidato'],
    whatHappens:
      'Cargamos el material en un cuaderno cerrado (NotebookLM). Así, cada respuesta que se extrae queda anclada a citas textuales exactas del archivo y no a "conocimiento genérico" de internet.',
    outputs: ['Base documental unificada por candidato', 'Citas literales vinculadas a su fuente exacta'],
    guardrail: 'Si un tema no aparece en las fuentes cargadas, la regla obligatoria es responder "Sin datos".',
  },
  {
    id: 'matriz',
    number: '03',
    shortTitle: 'Matriz A Quién Voto',
    title: '3. Extracción con la Matriz Neutral (4 capas)',
    tagline: 'Las mismas preguntas y el mismo estándar para todos.',
    icon: Layers,
    accent: 'from-emerald-400 to-teal-400',
    badgeCls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
    ringCls: 'border-emerald-400/60 bg-emerald-400/10 shadow-[0_0_28px_rgba(52,211,153,0.18)]',
    inputs: ['Cuaderno cerrado + Prompt Maestro neutral de A Quién Voto'],
    whatHappens:
      'Aplicamos exactamente la misma plantilla estructurada a todos los candidatos: sus posturas en 6 ejes clave, comparaciones de Archivo vs Presente, compromisos asumidos y perfil del discurso.',
    outputs: ['Ficha estructurada en 4 capas (JSON estricto)', 'Contexto obligatorio por cada cita (anti-recorte engañoso)'],
    guardrail:
      'Blindaje anti-fuera-de-contexto: cada cita documenta ante qué pregunta lo dijo y qué matices o condiciones aclaró. Jamás se toma una ironía o hipótesis como propuesta literal.',
  },
  {
    id: 'validacion',
    number: '04',
    shortTitle: 'Control y citas',
    title: '4. Validación técnica y trazabilidad',
    tagline: 'Cada dato pasa filtros automáticos antes de publicarse.',
    icon: ShieldCheck,
    accent: 'from-amber-400 to-orange-400',
    badgeCls: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
    ringCls: 'border-amber-400/60 bg-amber-400/10 shadow-[0_0_28px_rgba(251,191,36,0.18)]',
    inputs: ['Salida estructurada de la Matriz A Quién Voto'],
    whatHappens:
      'Un validador automático verifica que las fechas, URLs, categorías y citas cumplan el esquema oficial. Todo se guarda en la base pública con vínculo directo a la entrevista o documento de respaldo.',
    outputs: ['Perfil verificable en Firestore', 'Citas trazables con botón "Ver fuente"'],
    guardrail: 'Ninguna URL inválida o campo fuera de esquema puede entrar a la base pública.',
  },
  {
    id: 'formatos',
    number: '05',
    shortTitle: 'Video, Podcast y Web',
    title: '5. Publicación multiformato para cada público',
    tagline: 'La misma información rigurosa, explicada fácil.',
    icon: Sparkles,
    accent: 'from-rose-400 to-pink-400',
    badgeCls: 'border-rose-400/35 bg-rose-400/15 text-rose-200',
    ringCls: 'border-rose-400/60 bg-rose-400/10 shadow-[0_0_28px_rgba(251,113,133,0.18)]',
    inputs: ['Expediente verificado + fotos libres de archivo'],
    whatHappens:
      'A partir de la ficha verificada generamos piezas claras para cada preferencia: Shorts verticales 9:16 con citas subrayadas y estética de archivo, podcasts/resúmenes en audio y la ficha interactiva en la web.',
    outputs: ['Shorts 9:16 en YouTube y en la web', 'Podcasts / resúmenes de audio', 'Vidriera filtrable por tema y candidato'],
    guardrail: 'Todos los formatos apuntan de vuelta a la ficha completa para que puedas chequear la fuente.',
  },
];

const CLARITY_EXPLAIN = {
  Clara: {
    cls: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200',
    desc: 'Expresó una postura definida y concreta sobre el tema.',
  },
  Ambigua: {
    cls: 'border-amber-400/35 bg-amber-400/10 text-amber-200',
    desc: 'Habló del tema pero sin precisar medidas o posición clara.',
  },
  'En evolución': {
    cls: 'border-sky-400/35 bg-sky-400/10 text-sky-200',
    desc: 'Fue matizando o ajustando su posición a lo largo del tiempo.',
  },
  'Sin datos': {
    cls: 'border-white/15 bg-white/5 text-white/60',
    desc: 'No hay declaraciones suficientes en las fuentes analizadas.',
  },
};

const OUTPUT_FORMATS = [
  {
    title: 'Shorts verticales 9:16',
    icon: Film,
    color: 'text-sky-300 bg-sky-400/15',
    desc: 'Piezas de 45–60 segundos con estética documental de archivo, locución clara, citas textuales subrayadas, fotos de licencia libre y la fuente visible en pantalla.',
    idealFor: 'Ideal para informarse rápido desde el celular.',
  },
  {
    title: 'Podcasts y resúmenes de audio',
    icon: Headphones,
    color: 'text-violet-300 bg-violet-400/15',
    desc: 'Episodios generados a partir del mismo cuaderno cerrado de fuentes para repasar posturas, trayectoria y contradicciones mientras viajás o trabajás.',
    idealFor: 'Ideal para profundizar sin mirar la pantalla.',
  },
  {
    title: 'Ficha interactiva y comparador',
    icon: Search,
    color: 'text-emerald-300 bg-emerald-400/15',
    desc: 'Cada candidato tiene su expediente público con los 6 ejes, promesas, archivo histórico y links directos al minuto exacto de cada declaración.',
    idealFor: 'Ideal para chequear fuentes y comparar candidatos.',
  },
];

export default function MethodologyPage() {
  usePageMeta({
    title: 'Cómo funciona · Metodología abierta y verificable | A Quién Voto',
    description:
      'Sin baits, sin fakes, sin mentiras ni manipulaciones. Conocé cómo verificamos declaraciones, críticas cruzadas entre dirigentes y datos oficiales en aquienvoto.com.ar.',
    path: '/metodologia',
  });
  const [activeId, setActiveId] = useState(PIPELINE_STEPS[0].id);
  const activeStep = PIPELINE_STEPS.find((s) => s.id === activeId) ?? PIPELINE_STEPS[0];
  const activeIdx = PIPELINE_STEPS.findIndex((s) => s.id === activeStep.id);
  const ActiveIcon = activeStep.icon;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-[calc(env(safe-area-inset-top)+14px)] sm:px-6 md:pb-16 md:pt-10 lg:px-8">
      {/* Logo móvil */}
      <div className="mb-5 md:hidden">
        <Link to="/estudio" aria-label="Ir al panel de estudio" className="inline-block">
          <Logo />
        </Link>
      </div>

      {/* ───────── 1. HERO DIDÁCTICO ───────── */}
      <section className="card relative overflow-hidden p-6 sm:p-8 md:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-500/15 blur-3xl" />

        <div className="relative max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/35 bg-brand-400/10 px-3 py-1 text-xs font-bold text-brand-300">
            <Compass size={13} /> Metodología abierta · A Quién Voto
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            ¿Cómo pasamos de entrevistas reales a{' '}
            <span className="text-gradient">videos, podcasts y fichas verificables</span>?
          </h1>

          <p className="text-sm leading-relaxed text-white/65 sm:text-base">
            En A Quién Voto no opinamos sobre ningún candidato. Aplicamos un método transparente, repetible y neutral en
            5 pasos para que cualquier persona pueda entender qué dijo cada dirigente y comprobar la fuente original en un clic.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { icon: ShieldCheck, label: '100% fuentes públicas' },
              { icon: Scale, label: 'Misma matriz para todos' },
              { icon: Lock, label: 'Citas con contexto obligatorio' },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/80"
              >
                <Icon size={14} className="text-brand-300" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── 2. GRÁFICO INTERACTIVO DEL RECORRIDO (5 PASOS) ───────── */}
      <section className="mt-10 space-y-5" aria-labelledby="pipeline-heading">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="pipeline-heading" className="text-xl font-extrabold text-white sm:text-2xl">
              El recorrido del análisis paso a paso
            </h2>
            <p className="text-xs text-white/50 sm:text-sm">
              Tocá cada estación del gráfico para ver qué entra, qué pasa adentro y qué control aplicamos.
            </p>
          </div>
          <span className="text-xs font-semibold text-brand-300">
            Paso {activeIdx + 1} de {PIPELINE_STEPS.length}
          </span>
        </div>

        {/* Diagrama visual horizontal en PC / grilla táctil en móvil */}
        <div className="relative">
          {/* Línea conectora luminosa en desktop */}
          <div className="pointer-events-none absolute left-10 right-10 top-11 hidden h-0.5 bg-gradient-to-r from-sky-400/40 via-emerald-400/40 to-rose-400/40 lg:block" />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = step.id === activeStep.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveId(step.id)}
                  className={`group relative flex flex-col items-start rounded-2xl border p-4 text-left transition duration-200 ${
                    isActive
                      ? step.ringCls
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <div
                      className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br text-ink-950 shadow-md ${step.accent}`}
                    >
                      <Icon size={20} strokeWidth={2.2} />
                    </div>
                    <span className="font-mono text-xs font-extrabold text-white/40">{step.number}</span>
                  </div>

                  <p className="mt-3 text-sm font-extrabold text-white">{step.shortTitle}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-snug text-white/55">{step.tagline}</p>

                  {/* Flecha conectora entre pasos en desktop */}
                  {index < PIPELINE_STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2.5 top-9 z-10 hidden h-5 w-5 place-items-center rounded-full border border-white/15 bg-ink-900 text-white/55 lg:grid"
                    >
                      <ArrowRight size={11} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel expandido interactivo del paso seleccionado */}
        <div className="card animate-fade-up p-5 sm:p-7" key={activeStep.id}>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-ink-950 shadow-lg ${activeStep.accent}`}
              >
                <ActiveIcon size={24} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white sm:text-xl">{activeStep.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-white/70">{activeStep.whatHappens}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveId(PIPELINE_STEPS[activeIdx - 1].id)}
                  className="btn-ghost py-1.5 text-xs"
                >
                  Anterior
                </button>
              )}
              {activeIdx < PIPELINE_STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveId(PIPELINE_STEPS[activeIdx + 1].id)}
                  className="btn-primary py-1.5 text-xs"
                >
                  Siguiente paso <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {/* Qué entra */}
            <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/45">Qué entra</p>
              <ul className="mt-2.5 space-y-2 text-xs text-white/80">
                {activeStep.inputs.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Qué sale */}
            <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/45">Qué sale</p>
              <ul className="mt-2.5 space-y-2 text-xs text-white/80">
                {activeStep.outputs.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Regla anti-humo */}
            <div className={`rounded-2xl border p-4 ${activeStep.badgeCls}`}>
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider">
                <Lock size={12} /> Candado de calidad
              </p>
              <p className="mt-2.5 text-xs font-medium leading-relaxed">{activeStep.guardrail}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── 3. RADIOGRAFÍA DE LA MATRIZ VOTOCLARO (4 CAPAS) ───────── */}
      <section className="mt-12 space-y-6" aria-labelledby="matrix-heading">
        <div>
          <h2 id="matrix-heading" className="text-xl font-extrabold text-white sm:text-2xl">
            ¿Qué tiene adentro cada análisis? (Las 4 capas)
          </h2>
          <p className="mt-1 text-xs text-white/50 sm:text-sm">
            Todos los candidatos se miden exactamente con las mismas 4 dimensiones para que puedas compararlos en igualdad de condiciones.
          </p>
        </div>

        {/* Capa 1: Los 6 Ejes Temáticos */}
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-400/15 text-sm font-extrabold text-emerald-300">
                1
              </span>
              <div>
                <h3 className="text-base font-extrabold text-white">Los 6 ejes temáticos estándar</h3>
                <p className="text-xs text-white/50">
                  Cada eje se clasifica según la claridad de sus declaraciones públicas.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STANDARD_AXES.map((axis) => (
              <div
                key={axis.id}
                className="rounded-xl border border-white/[0.08] bg-black/25 p-3.5 transition hover:border-white/15"
              >
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: axis.color }} />
                  <p className="text-sm font-bold text-white">{axis.label}</p>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-white/55">{axis.description}</p>
              </div>
            ))}
          </div>

          {/* Leyenda visual de claridad */}
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[0.07] pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {STANCE_CLARITY.map((level) => {
              const info = CLARITY_EXPLAIN[level] ?? { cls: 'border-white/15 bg-white/5 text-white/70', desc: '' };
              return (
                <div key={level} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${info.cls}`}>
                    {level}
                  </span>
                  <p className="mt-1.5 text-[11px] leading-snug text-white/55">{info.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Capas 2, 3 y 4 en grilla visual */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Capa 2: Archivo vs Presente */}
          <div className="card flex flex-col justify-between gap-4 p-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-400/15 text-amber-300">
                  <History size={16} />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-white">2. Archivo vs Presente</h3>
                  <p className="text-xs text-white/50">Contraste temporal con citas literales.</p>
                </div>
              </div>

              {/* Mini-gráfico Antes <-> Después */}
              <div className="rounded-xl border border-white/[0.08] bg-black/30 p-3 text-xs">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-white/75">
                  <span className="rounded-lg bg-white/10 px-2 py-1">Cita anterior (fecha)</span>
                  <ArrowRight size={14} className="text-amber-300" />
                  <span className="rounded-lg bg-brand-400/20 px-2 py-1 text-brand-200">Cita actual (fecha)</span>
                </div>
                <p className="mt-2.5 text-[11px] text-white/55">
                  Comparamos qué sostenía antes y qué sostiene hoy sobre el mismo eje, sin editorializar.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-3">
              {ARCHIVE_VERDICTS.map((v) => (
                <span
                  key={v}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-white/75"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>

          {/* Capa 3: Verificómetro de Promesas */}
          <div className="card flex flex-col justify-between gap-4 p-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-400/15 text-sky-300">
                  <ClipboardCheck size={16} />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-white">3. Verificómetro de promesas</h3>
                  <p className="text-xs text-white/50">Compromisos explícitos y su estado real.</p>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-black/30 p-3 text-xs space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-300">Medible</span>
                  <span className="text-white/55">Tiene meta, plazo o acción concreta</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-amber-300">Intención</span>
                  <span className="text-white/55">Expresión de deseo general</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-3">
              {PROMISE_STATUSES.map((st) => (
                <span
                  key={st}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-white/75"
                >
                  {st}
                </span>
              ))}
            </div>
          </div>

          {/* Capa 4: Perfil del Discurso */}
          <div className="card flex flex-col justify-between gap-4 p-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-400/15 text-violet-300">
                  <BarChart3 size={16} />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-white">4. Radiografía del discurso</h3>
                  <p className="text-xs text-white/50">Cómo distribuye su tiempo al hablar.</p>
                </div>
              </div>

              {/* Mini gráfico de barra apilada ilustrativo */}
              <div className="rounded-xl border border-white/[0.08] bg-black/30 p-3 space-y-2.5">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="bg-emerald-400" style={{ width: '40%' }} title="Propuestas" />
                  <div className="bg-sky-400" style={{ width: '35%' }} title="Diagnóstico" />
                  <div className="bg-rose-400" style={{ width: '25%' }} title="Crítica" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/75">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> Propuestas
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-400" /> Diagnóstico
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-rose-400" /> Crítica
                  </span>
                </div>
              </div>
            </div>

            <p className="border-t border-white/[0.07] pt-3 text-[11px] text-white/55">
              Resume también sus temas recurrentes, tono predominante y estilo de argumentación.
            </p>
          </div>
        </div>

        {/* Aclaración destacada: críticas cruzadas entre los propios candidatos */}
        <div className="card border-brand-400/25 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.02] to-rose-500/[0.06] p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
              <Scale size={18} />
            </span>
            <div className="space-y-1.5">
              <h3 className="text-sm font-extrabold text-white sm:text-base">
                ¿De dónde salen las críticas a cada candidato?
              </h3>
              <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                Las críticas y cuestionamientos que analizamos en cada expediente <strong>no son opiniones propias de A Quién Voto</strong>: se basan en las <strong>críticas y acusaciones que se hacen entre los propios candidatos y sus espacios opositores</strong>. Una vez explicada cada crítica con atribución clara, la <strong>contrastamos con información y datos duros oficiales</strong> (INDEC, BCRA, OPC, SIPA, FMI, fallos judiciales y verificadores independientes) para que nunca quede en una opinión subjetiva de un rival.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── 4. DE LA MATRIZ A CADA FORMATO (VIDEO, PODCAST, WEB) ───────── */}
      <section className="mt-12 space-y-5" aria-labelledby="formats-heading">
        <div>
          <h2 id="formats-heading" className="text-xl font-extrabold text-white sm:text-2xl">
            Un mismo análisis verificado, múltiples formatos
          </h2>
          <p className="mt-1 text-xs text-white/50 sm:text-sm">
            Una vez validada la ficha del candidato, esa misma información alimenta cada canal sin perder el enlace a la fuente.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {OUTPUT_FORMATS.map(({ title, icon: Icon, color, desc, idealFor }) => (
            <article key={title} className="card flex flex-col justify-between gap-4 p-5">
              <div className="space-y-3">
                <div className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}>
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-extrabold text-white">{title}</h3>
                <p className="text-xs leading-relaxed text-white/65">{desc}</p>
              </div>
              <p className="border-t border-white/[0.07] pt-3 text-[11px] font-semibold text-brand-300">
                {idealFor}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ───────── 5. CTA FINAL ───────── */}
      <section className="card mt-12 flex flex-col items-center justify-between gap-4 p-6 text-center sm:flex-row sm:text-left">
        <div>
          <h2 className="text-lg font-extrabold text-white">Mirá el método en acción</h2>
          <p className="mt-0.5 text-xs text-white/55 sm:text-sm">
            Explorá los Shorts verificables y las fichas ya publicadas con sus fuentes originales.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Link to="/" className="btn-primary text-xs">
            <PlaySquare size={15} /> Ir a la vidriera
          </Link>
          <Link to="/perfiles" className="btn-ghost text-xs">
            <Users size={15} /> Ver candidatos
          </Link>
        </div>
      </section>
    </div>
  );
}
