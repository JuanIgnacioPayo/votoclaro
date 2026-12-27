import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';

/**
 * Gráficos SVG didácticos y editoriales (100% responsive, cero dependencias pesadas).
 */
function ChartInflacionPesosVsDolares() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Inflación en pesos vs costo en dólares">
      {/* Grid */}
      <line x1="48" y1="30" x2="48" y2="185" stroke="rgba(255,255,255,0.15)" />
      <line x1="48" y1="185" x2="490" y2="185" stroke="rgba(255,255,255,0.15)" />
      {[60, 100, 140].map((y) => (
        <line key={y} x1="48" y1={y} x2="490" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
      ))}

      {/* Barras IPC anual en pesos (baja) */}
      <rect x="85" y="42" width="52" height="143" rx="6" fill="rgba(56,189,248,0.82)" />
      <text x="111" y="34" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">211,4%</text>
      <text x="111" y="203" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="11" fontWeight="700">2023</text>

      <rect x="235" y="104" width="52" height="81" rx="6" fill="rgba(56,189,248,0.82)" />
      <text x="261" y="96" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">117,8%</text>
      <text x="261" y="203" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="11" fontWeight="700">2024</text>

      <rect x="385" y="160" width="52" height="25" rx="6" fill="rgba(56,189,248,0.82)" />
      <text x="411" y="152" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">31,5%</text>
      <text x="411" y="203" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="11" fontWeight="700">2025</text>

      {/* Curva costo interno en dólares (sube) */}
      <path d="M 111 155 Q 190 120, 261 95 T 411 58" fill="none" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
      {[
        { x: 111, y: 155, l: 'Base 100' },
        { x: 261, y: 95, l: '+45% USD' },
        { x: 411, y: 58, l: '+60% USD' },
      ].map((pt) => (
        <g key={pt.x}>
          <circle cx={pt.x} cy={pt.y} r="5.5" fill="#fbbf24" stroke="#05070d" strokeWidth="2" />
          <text x={pt.x + 10} y={pt.y - 8} fill="#fde68a" fontSize="10" fontWeight="800">{pt.l}</text>
        </g>
      ))}

      {/* Leyenda */}
      <rect x="58" y="8" width="10" height="10" rx="2" fill="rgba(56,189,248,0.85)" />
      <text x="74" y="17" fill="rgba(255,255,255,0.75)" fontSize="10" fontWeight="700">IPC anual en pesos (INDEC)</text>
      <circle cx="268" cy="13" r="4.5" fill="#fbbf24" />
      <text x="278" y="17" fill="rgba(255,255,255,0.75)" fontSize="10" fontWeight="700">Costo de vida en dólares (apreciación real)</text>
    </svg>
  );
}

function ChartCajaVsDevengado() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Superávit base caja vs base devengado">
      <line x1="40" y1="125" x2="485" y2="125" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <text x="34" y="129" textAnchor="end" fill="rgba(255,255,255,0.5)" fontSize="10">0%</text>

      {/* Columna 1: Superávit Primario */}
      <rect x="76" y="62" width="84" height="63" rx="8" fill="rgba(52,211,153,0.8)" />
      <text x="118" y="52" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="800">+1,4% PBI</text>
      <text x="118" y="146" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">Resultado</text>
      <text x="118" y="160" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">Primario (caja)</text>

      {/* Columna 2: Financiero Base Caja */}
      <rect x="218" y="102" width="84" height="23" rx="6" fill="rgba(56,189,248,0.8)" />
      <text x="260" y="92" textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="800">+0,3% PBI</text>
      <text x="260" y="146" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">Financiero</text>
      <text x="260" y="160" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">Solo intereses pagados</text>

      {/* Columna 3: Con intereses capitalizados (devengado) */}
      <rect x="360" y="125" width="84" height="58" rx="8" fill="rgba(244,63,94,0.78)" />
      <text x="402" y="199" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="800">Déficit devengado</text>
      <text x="402" y="114" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="700">+ Intereses Lecaps/Boncaps</text>
      <text x="402" y="214" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10">Criterio FMI (GFSM 2014) / OPC</text>
    </svg>
  );
}

function ChartEconomiaDual() {
  const rows = [
    { label: 'Energía y Vaca Muerta', val: 82, pos: true, txt: 'Fuerte expansión' },
    { label: 'Minería y Agro', val: 64, pos: true, txt: 'Crecimiento exportador' },
    { label: 'Intermediación financiera', val: 48, pos: true, txt: 'Alta rentabilidad' },
    { label: 'Comercio y consumo', val: 52, pos: false, txt: 'Caída de ventas' },
    { label: 'Industria manufacturera', val: 68, pos: false, txt: 'Pérdida de empleo' },
    { label: 'Construcción y obra', val: 84, pos: false, txt: 'Freno fuerte (-78% obra)' },
  ];
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Economía dual por sector">
      <line x1="260" y1="18" x2="260" y2="215" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <text x="250" y="14" textAnchor="end" fill="#fda4af" fontSize="10" fontWeight="800">← Sectores en contracción</text>
      <text x="270" y="14" fill="#6ee7b7" fontSize="10" fontWeight="800">Sectores en expansión →</text>

      {rows.map((r, i) => {
        const y = 30 + i * 31;
        const barW = r.val * 1.9;
        return (
          <g key={r.label}>
            {r.pos ? (
              <>
                <rect x="260" y={y} width={barW} height="18" rx="5" fill="rgba(52,211,153,0.78)" />
                <text x="252" y={y + 13} textAnchor="end" fill="#fff" fontSize="10.5" fontWeight="700">{r.label}</text>
                <text x={266 + barW} y={y + 13} fill="#6ee7b7" fontSize="9.5" fontWeight="700">{r.txt}</text>
              </>
            ) : (
              <>
                <rect x={260 - barW} y={y} width={barW} height="18" rx="5" fill="rgba(244,63,94,0.75)" />
                <text x="268" y={y + 13} fill="#fff" fontSize="10.5" fontWeight="700">{r.label}</text>
                <text x={254 - barW} y={y + 13} textAnchor="end" fill="#fda4af" fontSize="9.5" fontWeight="700">{r.txt}</text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function ChartCarryTrade() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Cómo funciona el Carry Trade">
      {/* Paso 1 */}
      <rect x="18" y="45" width="144" height="120" rx="14" fill="rgba(56,189,248,0.12)" stroke="rgba(56,189,248,0.45)" strokeWidth="1.5" />
      <text x="90" y="72" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">1. ENTRADA</text>
      <text x="90" y="102" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">US$ 100</text>
      <text x="90" y="126" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10.5">Se venden a pesos</text>
      <text x="90" y="142" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10">con dólar «anclado»</text>

      {/* Flecha 1->2 */}
      <path d="M 168 105 L 184 105" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#arr)" />

      {/* Paso 2 */}
      <rect x="188" y="45" width="144" height="120" rx="14" fill="rgba(251,191,36,0.12)" stroke="rgba(251,191,36,0.45)" strokeWidth="1.5" />
      <text x="260" y="72" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800">2. TASA EN PESOS</text>
      <text x="260" y="102" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800">Lecaps / Plazo fijo</text>
      <text x="260" y="126" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10.5">Rinde mucho más</text>
      <text x="260" y="142" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10">que la suba del dólar</text>

      {/* Flecha 2->3 */}
      <path d="M 338 105 L 354 105" stroke="#fbbf24" strokeWidth="2.5" />

      {/* Paso 3 */}
      <rect x="358" y="45" width="144" height="120" rx="14" fill="rgba(244,63,94,0.12)" stroke="rgba(244,63,94,0.45)" strokeWidth="1.5" />
      <text x="430" y="72" textAnchor="middle" fill="#fda4af" fontSize="11" fontWeight="800">3. SALIDA</text>
      <text x="430" y="102" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">US$ 120+</text>
      <text x="430" y="126" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10.5">Ganancia en USD</text>
      <text x="430" y="142" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10">Riesgo: fuga rápida</text>

      <text x="260" y="200" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10.5">
        Si todos salen al mismo tiempo a comprar dólares, presionan las reservas del BCRA.
      </text>
    </svg>
  );
}

function ChartCanastaIPC() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Canasta IPC 2004 vs ENGHo 2017/18">
      <text x="260" y="20" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="700">
        Peso de servicios y tarifas en la medición oficial del IPC
      </text>

      {/* Barra 2004 */}
      <text x="42" y="72" fill="#fff" fontSize="11.5" fontWeight="800">Canasta vigente (ENGHo 2004/05)</text>
      <rect x="42" y="84" width="436" height="32" rx="8" fill="rgba(255,255,255,0.08)" />
      <rect x="42" y="84" width="118" height="32" rx="8" fill="rgba(251,191,36,0.85)" />
      <text x="101" y="104" textAnchor="middle" fill="#05070d" fontSize="11" fontWeight="800">Servicios ~27%</text>
      <text x="315" y="104" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="700">Alimentos y bienes ~73%</text>

      {/* Barra 2017/18 */}
      <text x="42" y="152" fill="#fff" fontSize="11.5" fontWeight="800">Canasta actualizada sin aplicar (ENGHo 2017/18)</text>
      <rect x="42" y="164" width="436" height="32" rx="8" fill="rgba(255,255,255,0.08)" />
      <rect x="42" y="164" width="188" height="32" rx="8" fill="rgba(56,189,248,0.88)" />
      <text x="136" y="184" textAnchor="middle" fill="#05070d" fontSize="11" fontWeight="800">Servicios y tarifas ~43%</text>
      <text x="352" y="184" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="700">Alimentos y bienes ~57%</text>
    </svg>
  );
}

const SLIDES = [
  {
    id: 'inflacion-pesos-dolares',
    tag: 'Inflación y bolsillo',
    title: 'Baja la inflación en pesos, pero suben los precios en dólares',
    Chart: ChartInflacionPesosVsDolares,
    explanation:
      'El IPC anual en pesos cayó fuerte (de 211,4% en 2023 a 31,5% en 2025). Pero como el dólar oficial avanzó mucho más lento que los precios internos, los mismos alimentos, servicios y costos medidos en dólares se encarecieron fuertemente.',
    analogy:
      'Es como cuando un almacén deja de remarcar los precios todos los días en pesos (baja la fiebre), pero como el dólar quedó casi quieto, ese mismo changuito ahora te cuesta mucho más caro en dólares que antes.',
    source: 'INDEC · BCRA (2023–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'caja-vs-devengado',
    tag: 'Cuentas públicas',
    title: 'Superávit «base caja» vs. intereses capitalizados',
    Chart: ChartCajaVsDevengado,
    explanation:
      'El recorte del gasto primario (superávit primario de caja) es real e histórico. El debate técnico está en las letras del Tesoro (Lecaps/Boncaps), cuyos intereses no se pagan hoy en efectivo sino que se suman al capital que vence después.',
    analogy:
      'Es como pagar el mínimo de la tarjeta de crédito: a fin de mes te sobra plata en la billetera («base caja»), pero los intereses que no pagaste hoy se sumaron a la deuda del mes que viene («base devengado»).',
    source: 'FMI (Manual GFSM 2014) · OPC · Min. Economía',
    link: '/gestion/2023-2027',
  },
  {
    id: 'economia-dual',
    tag: 'Trabajo y producción',
    title: 'Economía a dos velocidades: quién crece y quién pierde empleo',
    Chart: ChartEconomiaDual,
    explanation:
      'Los números oficiales muestran que crecen sectores de alta facturación pero poca mano de obra (Vaca Muerta, minería, agro), mientras se contraen los rubros que emplean a la mayoría de las familias (industria, construcción y comercio, con -274.000 empleos privados registrados).',
    analogy:
      'Imaginate un edificio donde los pisos de arriba facturan récord con muy poca gente, mientras en la planta baja —donde trabajan casi todos los vecinos— hay menos actividad y menos puestos de trabajo.',
    source: 'INDEC · SIPA · SRT (2024–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'carry-trade',
    tag: 'Dólar y finanzas',
    title: 'Cómo funciona el Carry Trade («bicicleta financiera»)',
    Chart: ChartCarryTrade,
    explanation:
      'Cuando las tasas de interés en pesos superan ampliamente el ritmo de suba del dólar, inversores venden dólares, colocan pesos a tasa alta y luego recompran más dólares. Sostiene calma cambiaria a corto plazo, pero aumenta el riesgo de corridas si salen juntos.',
    analogy:
      'Es como prestar pesos a un interés alto sabiendo que el dólar casi no se va a mover: ganás dólares sin abrir una fábrica ni contratar a nadie; el problema aparece si todos quieren cobrar e irse al dólar la misma semana.',
    source: 'BCRA · Balance Cambiario · Chequeado',
    link: '/gestion/2023-2027',
  },
  {
    id: 'canasta-ipc',
    tag: 'Medición oficial',
    title: 'Por qué tu boleta de luz y gas pesa distinto que en el IPC',
    Chart: ChartCanastaIPC,
    explanation:
      'El INDEC sigue midiendo el IPC con hábitos de consumo de 2004/2005, donde servicios públicos, transporte e internet pesaban mucho menos que en la encuesta actualizada de 2017/18 (ENGHo), aún postergada.',
    analogy:
      'Es como calcular tus gastos del mes usando la lista del súper de hace 20 años, cuando la luz, el gas, el celular, internet y el transporte se llevaban una porción mucho menor de tu sueldo que hoy.',
    source: 'INDEC (ENGHo 2004/05 vs. 2017/18)',
    link: '/gestion/2023-2027',
  },
];

export default function DataStoriesSection() {
  const railRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const goTo = (idx) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, idx));
    setActiveIdx(clamped);
    const el = railRef.current;
    if (!el) return;
    el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
  };

  const handleScroll = () => {
    const el = railRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIdx && idx >= 0 && idx < SLIDES.length) {
      setActiveIdx(idx);
    }
  };

  return (
    <section
      aria-label="Gráficos explicados con analogías"
      className="mt-12 flex min-h-[82dvh] flex-col justify-center border-t border-white/[0.07] py-10 sm:mt-16 sm:py-14"
    >
      {/* Cabecera de la sección */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-200">
            <BarChart3 size={12} /> Datos explicados en simple
          </span>
          <h2 className="mt-2 text-lg font-extrabold tracking-tight text-white sm:text-2xl">
            Entendé la economía real en 10 segundos
          </h2>
          <p className="mt-1 text-xs text-white/55 sm:text-sm">
            Deslizá hacia los costados para recorrer los 5 gráficos clave con analogías cotidianas.
          </p>
        </div>

        {/* Controles PC + indicador numérico */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold tabular-nums text-white/50">
            {activeIdx + 1} / {SLIDES.length}
          </span>
          <button
            type="button"
            disabled={activeIdx === 0}
            onClick={() => goTo(activeIdx - 1)}
            aria-label="Gráfico anterior"
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-white/[0.05] text-white transition hover:border-brand-400/50 hover:bg-white/15 disabled:opacity-30"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            disabled={activeIdx === SLIDES.length - 1}
            onClick={() => goTo(activeIdx + 1)}
            aria-label="Siguiente gráfico"
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-white/[0.05] text-white transition hover:border-brand-400/50 hover:bg-white/15 disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Carrusel deslizable 100% ancho (1 gráfico por pantalla) */}
      <div
        ref={railRef}
        onScroll={handleScroll}
        className="flex w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SLIDES.map((s) => {
          const ChartComp = s.Chart;
          return (
            <article
              key={s.id}
              className="w-full min-w-full shrink-0 snap-center px-0.5"
            >
              <div className="card grid grid-cols-1 gap-5 border-white/10 bg-gradient-to-br from-white/[0.04] via-ink-900/80 to-brand-400/[0.04] p-4 sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-7">
                {/* Gráfico */}
                <div className="rounded-2xl border border-white/[0.07] bg-black/40 p-3 sm:p-4 lg:col-span-7">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                      {s.tag}
                    </span>
                    <span className="text-[10px] text-white/40">Deslizá ↔</span>
                  </div>
                  <ChartComp />
                  <p className="mt-2 text-right text-[10px] text-white/40">Fuente: {s.source}</p>
                </div>

                {/* Explicación + Analogía */}
                <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold leading-snug text-white sm:text-xl">
                      {s.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                      {s.explanation}
                    </p>

                    <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3.5">
                      <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                        <Lightbulb size={13} /> En criollo (analogía)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-100/95">
                        {s.analogy}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.07] pt-3">
                    <span className="text-[11px] text-white/45">Datos oficiales verificables</span>
                    <Link
                      to={s.link}
                      className="text-xs font-bold text-brand-300 hover:text-brand-200 hover:underline"
                    >
                      Ver informe completo →
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Puntitos indicadores */}
      <div className="mt-4 flex items-center justify-center gap-2">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(idx)}
            aria-label={`Ir al gráfico ${idx + 1}: ${s.title}`}
            className={`h-2 rounded-full transition-all ${
              idx === activeIdx ? 'w-7 bg-brand-400' : 'w-2 bg-white/25 hover:bg-white/45'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
