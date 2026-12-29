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
      <text x="261" y="124" textAnchor="middle" fill="#05070d" fontSize="10.5" fontWeight="900">117,8%</text>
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
    { label: 'Energía / Vaca Muerta', val: 82, pos: true, txt: 'Expansión récord' },
    { label: 'Minería y Agro', val: 64, pos: true, txt: 'Exportación alta' },
    { label: 'Finanzas y bancos', val: 48, pos: true, txt: 'Alta rentabilidad' },
    { label: 'Comercio y consumo', val: 52, pos: false, txt: 'Menos ventas' },
    { label: 'Industria', val: 68, pos: false, txt: 'Caída empleo' },
    { label: 'Construcción', val: 84, pos: false, txt: '-78% obra' },
  ];
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Economía dual por sector">
      <line x1="260" y1="22" x2="260" y2="218" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <text x="250" y="15" textAnchor="end" fill="#fda4af" fontSize="10" fontWeight="800">← En contracción</text>
      <text x="270" y="15" fill="#6ee7b7" fontSize="10" fontWeight="800">En expansión →</text>

      {rows.map((r, i) => {
        const y = 32 + i * 31;
        const barW = Math.round(r.val * 1.32);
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
                <rect x={260 - barW} y={y} width={barW} height="18" rx="5" fill="rgba(244,63,94,0.78)" />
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

function ChartReservasBrutasVsNetas() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Reservas brutas vs netas del BCRA">
      <text x="260" y="20" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="700">
        Por qué las reservas brutas del BCRA no son todas «propias»
      </text>

      {/* Barra Brutas descompuesta */}
      <text x="36" y="58" fill="#fff" fontSize="11" fontWeight="800">Reservas Brutas (total en caja)</text>
      <rect x="36" y="68" width="448" height="34" rx="8" fill="rgba(255,255,255,0.08)" />
      <rect x="36" y="68" width="175" height="34" rx="8" fill="rgba(251,191,36,0.82)" />
      <text x="123" y="89" textAnchor="middle" fill="#05070d" fontSize="10.5" fontWeight="800">Encajes bancarios</text>
      <rect x="215" y="68" width="165" height="34" rx="6" fill="rgba(167,139,250,0.82)" />
      <text x="297" y="89" textAnchor="middle" fill="#05070d" fontSize="10.5" fontWeight="800">Swap China / Otros</text>
      <rect x="384" y="68" width="100" height="34" rx="6" fill="rgba(56,189,248,0.82)" />
      <text x="434" y="89" textAnchor="middle" fill="#05070d" fontSize="10.5" fontWeight="800">Oro / DEG</text>

      {/* Barra Netas */}
      <text x="36" y="138" fill="#fff" fontSize="11" fontWeight="800">Reservas Netas (brutas menos pasivos de corto plazo)</text>
      <line x1="250" y1="146" x2="250" y2="210" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <text x="250" y="222" textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="9.5">US$ 0</text>
      <rect x="85" y="152" width="165" height="22" rx="5" fill="rgba(244,63,94,0.82)" />
      <text x="260" y="167" fill="#fda4af" fontSize="10.5" fontWeight="800">Dic 2023: -US$ 11.200M</text>
      <rect x="190" y="182" width="60" height="22" rx="5" fill="rgba(251,191,36,0.82)" />
      <text x="260" y="197" fill="#fde68a" fontSize="10.5" fontWeight="800">2025–26: mejora pero exigidas</text>
    </svg>
  );
}

function ChartSalarioRealHistorico() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Evolución del poder adquisitivo 2017-2026">
      <line x1="48" y1="28" x2="48" y2="188" stroke="rgba(255,255,255,0.16)" />
      <line x1="48" y1="188" x2="492" y2="188" stroke="rgba(255,255,255,0.16)" />
      {[60, 100, 140].map((y) => (
        <line key={y} x1="48" y1={y} x2="492" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
      ))}

      {/* Línea salario real (índice base 100 en 2017) */}
      <polyline
        fill="none"
        stroke="#38bdf8"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="76,48 164,96 260,118 356,144 452,136"
      />
      {[
        { x: 76, y: 48, yr: '2017', v: '100' },
        { x: 164, y: 96, yr: '2019', v: '~82' },
        { x: 260, y: 118, yr: '2021', v: '~76' },
        { x: 356, y: 144, yr: '2024', v: '~67' },
        { x: 452, y: 136, yr: '2025–26', v: '~71' },
      ].map((p) => (
        <g key={p.yr}>
          <circle cx={p.x} cy={p.y} r="5" fill="#38bdf8" stroke="#05070d" strokeWidth="2" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#bae6fd" fontSize="10.5" fontWeight="800">{p.v}</text>
          <text x={p.x} y="206" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="10.5" fontWeight="700">{p.yr}</text>
        </g>
      ))}

      <text x="58" y="18" fill="rgba(255,255,255,0.75)" fontSize="10.5" fontWeight="700">
        Índice de poder adquisitivo salarial registrado (Base 2017 = 100 · tres gestiones)
      </text>
    </svg>
  );
}

function ChartDeudaFMI() {
  const cols = [
    { x: 52, debtH: 112, debtLbl: '~US$ 44.000M', paidH: 10, paidLbl: 'Inicio', lbl: '2018–19 (Macri)' },
    { x: 204, debtH: 110, debtLbl: '~US$ 43.000M', paidH: 34, paidLbl: '+US$ 10.000M', lbl: '2020–23 (Fernández)' },
    { x: 356, debtH: 108, debtLbl: '~US$ 42.000M+', paidH: 52, paidLbl: '+US$ 16.000M', lbl: '2024–26 (Milei)' },
  ];
  return (
    <svg viewBox="0 0 520 235" className="h-auto w-full" role="img" aria-label="Stock de deuda FMI vs intereses y sobrecargos pagados">
      {/* Leyenda */}
      <rect x="48" y="6" width="10" height="10" rx="2" fill="rgba(244,63,94,0.82)" />
      <text x="64" y="15" fill="rgba(255,255,255,0.8)" fontSize="10" fontWeight="700">Stock de deuda FMI (casi igual)</text>
      <rect x="255" y="6" width="10" height="10" rx="2" fill="rgba(251,191,36,0.88)" />
      <text x="271" y="15" fill="rgba(255,255,255,0.8)" fontSize="10" fontWeight="700">Intereses y sobrecargos pagados acum.</text>

      <line x1="36" y1="184" x2="486" y2="184" stroke="rgba(255,255,255,0.2)" />

      {cols.map((c) => (
        <g key={c.lbl}>
          {/* Barra stock deuda */}
          <rect x={c.x} y={184 - c.debtH} width="54" height={c.debtH} rx="6" fill="rgba(244,63,94,0.82)" />
          <text x={c.x + 27} y={176 - c.debtH} textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="800">{c.debtLbl}</text>

          {/* Barra intereses pagados acumulados */}
          <rect x={c.x + 60} y={184 - c.paidH} width="46" height={c.paidH} rx="6" fill="rgba(251,191,36,0.88)" />
          <text x={c.x + 83} y={176 - c.paidH} textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="800">{c.paidLbl}</text>

          {/* Etiqueta periodo */}
          <text x={c.x + 53} y="202" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">{c.lbl}</text>
        </g>
      ))}

      <text x="260" y="224" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10">
        Aunque se pagaron más de US$ 16.000M en intereses/sobrecargos, el capital refinanciado sigue casi igual.
      </text>
    </svg>
  );
}

function ChartJubilacionMinima() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Jubilación mínima con bono vs canasta del jubilado">
      <text x="260" y="20" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="700">
        Haber mínimo (con bono fijo en $70.000) vs. Canasta básica del adulto mayor
      </text>

      {/* Barra Canasta */}
      <text x="38" y="64" fill="#fff" fontSize="11" fontWeight="800">Canasta del jubilado (vivienda, alimentos y remedios)</text>
      <rect x="38" y="74" width="444" height="32" rx="8" fill="rgba(244,63,94,0.22)" stroke="rgba(244,63,94,0.5)" />
      <text x="260" y="95" textAnchor="middle" fill="#fda4af" fontSize="11.5" fontWeight="800">100% del costo mensual estimado</text>

      {/* Barra Haber mínimo + Bono congelado */}
      <text x="38" y="140" fill="#fff" fontSize="11" fontWeight="800">Jubilación mínima + bono congelado ($70.000 desde mar. 2024)</text>
      <rect x="38" y="150" width="444" height="32" rx="8" fill="rgba(255,255,255,0.06)" />
      <rect x="38" y="150" width="142" height="32" rx="8" fill="rgba(56,189,248,0.85)" />
      <text x="109" y="170" textAnchor="middle" fill="#05070d" fontSize="10.5" fontWeight="800">Haber (~32%)</text>
      <rect x="184" y="150" width="44" height="32" rx="6" fill="rgba(251,191,36,0.88)" />
      <text x="206" y="170" textAnchor="middle" fill="#05070d" fontSize="9.5" fontWeight="800">Bono</text>
      <text x="358" y="170" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="10.5" fontWeight="700">Brecha sin cubrir (~58%)</text>

      <text x="260" y="212" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="10">
        El bono fijo en $70.000 pierde poder adquisitivo cada mes que hay inflación.
      </text>
    </svg>
  );
}

function ChartBrechaCambiaria() {
  const pts = [
    { x: 64, y: 158, yr: '2019', v: '~25%' },
    { x: 162, y: 92, yr: '2021', v: '~95%' },
    { x: 260, y: 42, yr: 'Nov 2023', v: '>150%' },
    { x: 358, y: 148, yr: '2024', v: '~20%' },
    { x: 456, y: 168, yr: '2025–26', v: '<10%' },
  ];
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Evolución de la brecha cambiaria 2019-2026">
      <line x1="44" y1="184" x2="486" y2="184" stroke="rgba(255,255,255,0.18)" />
      {[60, 100, 140].map((y) => (
        <line key={y} x1="44" y1={y} x2="486" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
      ))}
      <text x="260" y="18" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="10.5" fontWeight="700">
        Diferencia entre el dólar oficial y los dólares paralelos (brecha cambiaria)
      </text>

      <polyline
        fill="none"
        stroke="#34d399"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
      />
      {pts.map((p) => (
        <g key={p.yr}>
          <circle cx={p.x} cy={p.y} r="5.5" fill={p.yr === 'Nov 2023' ? '#fb7185' : '#34d399'} stroke="#05070d" strokeWidth="2" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fill={p.yr === 'Nov 2023' ? '#fda4af' : '#6ee7b7'} fontSize="10.5" fontWeight="800">{p.v}</text>
          <text x={p.x} y="204" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="10.5" fontWeight="700">{p.yr}</text>
        </g>
      ))}
    </svg>
  );
}

function ChartBalanzaEnergetica() {
  const bars = [
    { x: 64, val: -62, lbl: '2013', txt: '-US$ 6.000M' },
    { x: 162, val: -18, lbl: '2018', txt: '-US$ 1.500M' },
    { x: 260, val: -45, lbl: '2022', txt: '-US$ 4.400M' },
    { x: 358, val: 54, lbl: '2024', txt: '+US$ 5.600M' },
    { x: 446, val: 68, lbl: '2025–26', txt: '+US$ 7.000M+' },
  ];
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Balanza comercial energética 2013-2026">
      <text x="260" y="18" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="10.5" fontWeight="700">
        Saldo comercial de energía (exportaciones menos importaciones)
      </text>
      <line x1="38" y1="118" x2="492" y2="118" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <text x="32" y="122" textAnchor="end" fill="rgba(255,255,255,0.5)" fontSize="9.5">0</text>

      {bars.map((b) => {
        const isPos = b.val >= 0;
        const h = Math.abs(b.val);
        const y = isPos ? 118 - h : 118;
        return (
          <g key={b.lbl}>
            <rect x={b.x} y={y} width="54" height={h} rx="6" fill={isPos ? 'rgba(52,211,153,0.85)' : 'rgba(244,63,94,0.8)'} />
            <text
              x={b.x + 27}
              y={isPos ? y - 8 : y + h + 13}
              textAnchor="middle"
              fill={isPos ? '#6ee7b7' : '#fda4af'}
              fontSize="9.5"
              fontWeight="800"
            >
              {b.txt}
            </text>
            <text x={b.x + 27} y="212" textAnchor="middle" fill="rgba(255,255,255,0.68)" fontSize="10.5" fontWeight="700">
              {b.lbl}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ChartInformalidadLaboral() {
  return (
    <svg viewBox="0 0 520 230" className="h-auto w-full" role="img" aria-label="Empleo registrado vs informalidad en Argentina">
      <text x="260" y="22" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="11" fontWeight="700">
        Cómo está compuesto el trabajo en Argentina (aprox. 21 millones de ocupados)
      </text>

      {/* Barra principal */}
      <rect x="36" y="58" width="448" height="44" rx="10" fill="rgba(255,255,255,0.07)" />
      <rect x="36" y="58" width="134" height="44" rx="10" fill="rgba(56,189,248,0.88)" />
      <text x="103" y="84" textAnchor="middle" fill="#05070d" fontSize="11" fontWeight="800">Privado ~30%</text>

      <rect x="174" y="58" width="76" height="44" rx="6" fill="rgba(167,139,250,0.85)" />
      <text x="212" y="84" textAnchor="middle" fill="#05070d" fontSize="10.5" fontWeight="800">Público ~17%</text>

      <rect x="254" y="58" width="58" height="44" rx="6" fill="rgba(251,191,36,0.85)" />
      <text x="283" y="84" textAnchor="middle" fill="#05070d" fontSize="10" fontWeight="800">Mono ~13%</text>

      <rect x="316" y="58" width="168" height="44" rx="10" fill="rgba(244,63,94,0.82)" />
      <text x="400" y="84" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="800">Informal / sin aportes ~40%</text>

      {/* Cajas resumen */}
      <rect x="36" y="126" width="212" height="72" rx="12" fill="rgba(56,189,248,0.08)" stroke="rgba(56,189,248,0.3)" />
      <text x="142" y="150" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="800">Empleo en blanco (~6M privados)</text>
      <text x="142" y="170" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10">Sostiene la mayor parte de los aportes</text>
      <text x="142" y="185" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10">jubilatorios y obras sociales.</text>

      <rect x="272" y="126" width="212" height="72" rx="12" fill="rgba(244,63,94,0.08)" stroke="rgba(244,63,94,0.3)" />
      <text x="378" y="150" textAnchor="middle" fill="#fda4af" fontSize="11" fontWeight="800">Informalidad estructural (~40%)</text>
      <text x="378" y="170" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10">Sin vacaciones pagas, sin aportes</text>
      <text x="378" y="185" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10">ni cobertura sindical ni aguinaldo.</text>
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
      'Los precios dejaron de subir tan rápido en pesos, pero como el dólar se movió mucho más lento, hoy necesitás muchos más dólares que en 2023 para pagar el mismo súper, el alquiler o las boletas.',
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
      'Los números grandes del país pueden dar en verde gracias al petróleo, el campo y la minería, pero esos sectores dan poco empleo. Donde trabaja la mayoría de la gente —fábricas, obra y comercios— todavía se perdieron cientos de miles de puestos.',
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
      'Mientras la tasa en pesos rinda mucho más que lo que sube el dólar, rinde más poner la plata en letras financieras que abrir un comercio o producir. El riesgo aparece si los inversores dudan y salen todos juntos a comprar dólares.',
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
  {
    id: 'reservas-brutas-netas',
    tag: 'Banco Central',
    title: 'Reservas brutas vs. reservas netas: cuánta plata es realmente propia',
    Chart: ChartReservasBrutasVsNetas,
    explanation:
      'Las reservas brutas incluyen los depósitos en dólares de los ahorristas (encajes bancarios) y préstamos como el swap con China. Las reservas netas restan esos compromisos para mostrar cuántos dólares propios tiene el BCRA.',
    analogy:
      'Es como abrir tu home banking y ver $1.000.000, pero $700.000 son plata que te dejaron guardada tus vecinos y otros $300.000 son un préstamo que tenés que devolver: el número grande no es plata libre para gastar.',
    source: 'BCRA · FMI (2023–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'salario-real-tres-gestiones',
    tag: 'Poder adquisitivo',
    title: 'Salario real (2017–2026): caída en tres gobiernos y rebote parcial reciente',
    Chart: ChartSalarioRealHistorico,
    explanation:
      'El salario registrado privado perdió poder de compra en 2018–2019, volvió a caer en 2022–2023 y tocó piso a comienzos de 2024 tras la devaluación. Al desacelerarse la inflación en 2025–2026 mostró un rebote parcial en el sector privado registrado (~67 a ~71), aunque sigue lejos de 2017 y con mayor rezago en empleo público y salario mínimo.',
    analogy:
      'Aunque en 2025–2026 el sueldo en blanco privado recuperó parte de lo perdido tras el golpe inicial de 2024 porque los precios suben más despacio, todavía compra bastante menos que en 2017 y el sector público e informal quedaron más atrás.',
    source: 'SIPA · INDEC · CIFRA-CTA (2017–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'deuda-fmi-continuidad',
    tag: 'Deuda externa',
    title: 'Deuda con el FMI: se pagaron miles de millones, pero debemos casi lo mismo',
    Chart: ChartDeudaFMI,
    explanation:
      'Desde el desembolso récord de 2018 (~US$ 44.000M), Argentina pagó más de US$ 16.000 millones acumulados en intereses y sobrecargos mientras refinanciaba el capital con nuevos desembolsos del propio organismo.',
    analogy:
      'Se fueron pagando intereses y sobrecargos todos los años, pero como nunca sobran dólares para cancelar el capital de fondo, el monto principal de la deuda sigue casi intacto desde 2018.',
    source: 'FMI · Secretaría de Finanzas · OPC (2018–2026)',
    link: '/gestion/2015-2019',
  },
  {
    id: 'jubilacion-minima-bono',
    tag: 'Jubilaciones',
    title: 'Jubilación mínima y bono congelado frente a la canasta del adulto mayor',
    Chart: ChartJubilacionMinima,
    explanation:
      'Aunque el haber base se actualiza mensualmente por inflación desde abril de 2024, el bono extraordinario de $70.000 que cobran quienes perciben la mínima quedó congelado sin actualización, erosionando el ingreso total frente a alimentos y medicamentos.',
    analogy:
      'Si una parte de tu jubilación sube con los precios pero el bono extra queda clavado en el mismo monto fijo durante meses, cada aumento de remedios y servicios te deja un poco más lejos de cubrir la canasta.',
    source: 'ANSES · INDEC · Defensoría de la Tercera Edad (2024–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'brecha-cambiaria-historica',
    tag: 'Dólar y brecha',
    title: 'Brecha cambiaria: de superar el 150% en 2023 a reducirse debajo del 10%',
    Chart: ChartBrechaCambiaria,
    explanation:
      'A fines de 2023 convivían más de una docena de tipos de cambio con brechas superiores al 150%, lo que distorsionaba importaciones y precios. Entre 2024 y 2026 la brecha se desplomó, dando previsibilidad en pesos aunque con debate abierto sobre el atraso cambiario.',
    analogy:
      'Cuando el dólar oficial vale menos de la mitad que el paralelo, nadie sabe el precio real de nada y los exportadores frenan ventas. Bajar la brecha ordena los precios, aunque el desafío sigue siendo acumular reservas genuinas.',
    source: 'BCRA · INDEC · Ámbito (2019–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'balanza-energetica-vaca-muerta',
    tag: 'Energía y dólares',
    title: 'Balanza energética: de perder US$ 6.000M a generar superávit récord',
    Chart: ChartBalanzaEnergetica,
    explanation:
      'Durante más de una década Argentina gastó miles de millones de dólares importando gas y combustibles. Gracias a inversiones acumuladas en Vaca Muerta, el Gasoducto NK y nueva infraestructura privada, el sector pasó a aportar miles de millones de dólares netos por año.',
    analogy:
      'Es uno de los pocos ejemplos donde una política de largo plazo funcionó: pasamos de sacar dólares de la caja todos los inviernos para comprar gas afuera a empezar a vender energía al mundo.',
    source: 'INDEC (ICA) · Secretaría de Energía (2013–2026)',
    link: '/gestion/2023-2027',
  },
  {
    id: 'informalidad-laboral-estructura',
    tag: 'Mercado laboral',
    title: 'Por qué el empleo privado en blanco no crece hace más de una década',
    Chart: ChartInformalidadLaboral,
    explanation:
      'Cerca del 40% de los trabajadores argentinos están en la informalidad sin aportes ni derechos básicos, mientras el empleo asalariado privado registrado ronda los 6 millones desde hace más de 10 años. Eso achica la base que financia jubilaciones y salud.',
    analogy:
      'Imaginate un consorcio donde solo 6 de cada 10 departamentos pagan expensas: los que pagan sienten que la boleta es impagable y al edificio igual no le alcanza para mantenerse.',
    source: 'INDEC (EPH) · SIPA · OIT (2024–2026)',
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
      className="mt-12 snap-start scroll-mt-[68px] flex min-h-[calc(100svh-5rem)] flex-col justify-center border-t border-white/[0.07] py-6 sm:mt-16 sm:py-8"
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
            Deslizá hacia los costados para recorrer los {SLIDES.length} gráficos clave explicados en criollo, sin tecnicismos.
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

      {/* Carrusel deslizable 100% ancho (1 gráfico por pantalla) con flechas laterales notorias */}
      <div className="relative">
        <button
          type="button"
          disabled={activeIdx === 0}
          onClick={() => goTo(activeIdx - 1)}
          aria-label="Gráfico anterior"
          className="absolute -left-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-brand-400/50 bg-ink-950/95 text-brand-300 shadow-[0_0_20px_rgba(56,189,248,0.28)] backdrop-blur-md transition hover:scale-105 hover:bg-brand-400 hover:text-ink-950 disabled:pointer-events-none disabled:opacity-0 md:grid"
        >
          <ChevronLeft size={22} />
        </button>

        <button
          type="button"
          disabled={activeIdx === SLIDES.length - 1}
          onClick={() => goTo(activeIdx + 1)}
          aria-label="Siguiente gráfico"
          className="absolute -right-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-brand-400/60 bg-brand-400 text-ink-950 shadow-[0_0_24px_rgba(56,189,248,0.45)] transition hover:scale-105 hover:bg-brand-300 disabled:pointer-events-none disabled:opacity-0 md:grid"
        >
          <ChevronRight size={22} />
        </button>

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
                className="w-full min-w-full shrink-0 snap-center px-0.5 md:px-4"
              >
                <div className="card grid grid-cols-1 gap-5 border-white/10 bg-gradient-to-br from-white/[0.04] via-ink-900/80 to-brand-400/[0.04] p-4 sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-7">
                  {/* Gráfico con título visible */}
                  <div className="rounded-2xl border border-white/[0.08] bg-black/45 p-3.5 sm:p-4 lg:col-span-7">
                    <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-white/[0.07] pb-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                          {s.tag}
                        </span>
                        <h3 className="mt-0.5 text-sm font-extrabold leading-snug text-white sm:text-base">
                          {s.title}
                        </h3>
                      </div>
                    </div>
                    <ChartComp />
                    <p className="mt-2 text-right text-[10px] text-white/40">Fuente: {s.source}</p>
                  </div>

                  {/* Explicación + En criollo */}
                  <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                    <div className="space-y-3">
                      <p className="text-xs leading-relaxed text-white/80 sm:text-sm">
                        {s.explanation}
                      </p>

                      <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3.5">
                        <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                          <Lightbulb size={13} /> En criollo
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
      </div>

      {/* Barra inferior responsive: en móvil puntitos centrados arriba + 2 botones 50/50 simétricos */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-center gap-1.5 sm:order-2">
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

        <div className="grid grid-cols-2 gap-2.5 sm:contents">
          <button
            type="button"
            disabled={activeIdx === 0}
            onClick={() => goTo(activeIdx - 1)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white/85 transition hover:border-brand-400/50 hover:bg-white/10 disabled:opacity-30 sm:order-1 sm:py-2"
          >
            <ChevronLeft size={15} /> Anterior
          </button>

          <button
            type="button"
            disabled={activeIdx === SLIDES.length - 1}
            onClick={() => goTo(activeIdx + 1)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-400 px-3.5 py-2.5 text-xs font-extrabold text-ink-950 shadow-md transition hover:bg-brand-300 disabled:opacity-30 sm:order-3 sm:py-2"
          >
            <span className="truncate sm:hidden">
              {activeIdx + 1 < SLIDES.length ? 'Siguiente' : 'Último'}
            </span>
            <span className="hidden max-w-[220px] truncate sm:inline">
              {activeIdx + 1 < SLIDES.length ? `Siguiente: ${SLIDES[activeIdx + 1].tag}` : 'Último gráfico'}
            </span>
            <ChevronRight size={15} className="shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
}
