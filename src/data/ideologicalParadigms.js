/**
 * Mapa de Paradigmas y Marcos Mentales por Sector Ideológico (Solo Admin · Herramienta editorial).
 *
 * Propósito editorial:
 * Documentar de forma verificable (sin caricaturas) los axiomas, desconfianzas, etiquetas hacia rivales
 * y puntos ciegos de cada polo político argentino, visualizados como una Constelación Radial de Tensiones.
 */

export const CENTRAL_INSTITUTIONS_NODE = {
  id: 'instituciones',
  name: 'Justicia · Medios · ONGs · FMI',
  shortName: 'Instituciones',
  hex: '#94a3b8',
};

export const IDEOLOGICAL_PARADIGM_SECTORS = [
  {
    id: 'libertario',
    name: 'Libertarios / La Libertad Avanza',
    shortName: 'Libertarios',
    hex: '#a78bfa',
    accent: 'border-violet-400/45 bg-violet-500/15 text-violet-100',
    dot: 'bg-violet-400',
    leaders: ['Javier Milei', 'Karina Milei', 'Patricia Bullrich'],
    paradigms: [
      {
        id: 'lib-chequeado-ongs',
        targetId: 'instituciones',
        shortEdgeLabel: 'ONGs / Injerencia',
        belief: '«Chequeado y las ONG de fact-checking responden a financiamiento extranjero / agenda globalista (Soros, NED) y no son neutrales.»',
        verifiedBasis: 'En sus propios reportes públicos de transparencia (estándar IFCN), Chequeado informa financiamiento de Open Society Foundations (George Soros), National Endowment for Democracy (NED, financiada por el Congreso de EE. UU.), Google, Meta y embajadas.',
        blindspot: 'El origen del financiamiento no invalida automáticamente un dato numérico si este surge de registros primarios oficiales (INDEC, Presupuesto Abierto, OPC, BCRA). Descartar toda cifra por el intermediario lleva a ignorar datos oficiales adversos.',
        editorialRule: 'Protocolo de fuentes primarias: ante cualquier dato originado en Chequeado o plataformas similares (Reverso, Factchequeado, AFP), ir siempre a la fuente primaria subyacente, replicar el chequeo de forma independiente y citar la fuente oficial directa.',
        sources: 'Reportes de transparencia de Chequeado (IFCN) · Debates legislativos sobre ONG extranjeras (HCDN)',
      },
      {
        id: 'lib-inflacion-monetaria',
        targetId: 'kirchnerismo',
        shortEdgeLabel: 'Casta / Emisión',
        belief: '«La inflación es siempre y en todo lugar un fenómeno monetario; el Estado grande es intrínsecamente deficitario y la casta política es el origen de la crisis.»',
        verifiedBasis: 'El freno a la asistencia directa del BCRA al Tesoro y el superávit fiscal base caja (2024–2026) coincidieron con una fuerte desaceleración del IPC interanual (de 211% en 2023 a 31,5% en 2025 según INDEC).',
        blindspot: 'Suele omitir que el 211% de 2023 incluye el salto de diciembre tras la devaluación oficial al doble (118%), que la base monetaria siguió expandiéndose por otras vías, el debate contable por intereses capitalizados (LECAP/BONCAP/LEFI) y el impacto real en industria (-8,1%) y empleo privado registrado (-274.000 puestos SIPA/SRT).',
        editorialRule: 'Exigir siempre rigor macro completo: presentar la desaceleración inflacionaria y el superávit base caja junto con la línea de base devaluatoria, el debate base devengado (OPC) y los indicadores de economía real (INDEC/SRT).',
        sources: 'INDEC · Secretaría de Hacienda · OPC · SRT (2023–2026)',
      },
    ],
  },
  {
    id: 'pro_republicano',
    name: 'PRO / Centroderecha Republicana',
    shortName: 'PRO',
    hex: '#facc15',
    accent: 'border-yellow-400/45 bg-yellow-500/15 text-yellow-100',
    dot: 'bg-yellow-400',
    leaders: ['Mauricio Macri', 'Jorge Macri', 'Maximiliano Pullaro'],
    paradigms: [
      {
        id: 'pro-republica-vs-populismo',
        targetId: 'libertario',
        shortEdgeLabel: 'Institucionalidad',
        belief: '«Argentina necesita reformas pro-mercado y equilibrio fiscal, pero con instituciones sólidas, diálogo parlamentario y previsibilidad (ni populismo corrupto ni personalismo sin gestión).»',
        verifiedBasis: 'La caída de la inversión extranjera y la volatilidad jurídica argentina han estado históricamente asociadas a cambios bruscos de reglas, déficit crónico y conflictos entre poderes.',
        blindspot: 'Suele minimizar que durante 2015–2019 la inflación cerró en 53,8%, la pobreza subió del ~29% al 35,5% y se contrajo el préstamo Stand-By récord de US$ 44.000M con el FMI por decreto sin ley del Congreso (cuya evaluación ex-post del propio FMI en 2021 señaló fuga de capitales).',
        editorialRule: 'Mostrar el balance completo 2015–2019 en la Línea de Tiempo Presidencial junto con los aciertos y límites institucionales, sin omitir el informe ex-post del FMI.',
        sources: 'FMI (Ex-Post Evaluation 2021) · INDEC · BCRA · Boletín Oficial',
      },
    ],
  },
  {
    id: 'centro_federal',
    name: 'Centro / UCR / Federalismo Provincial',
    shortName: 'Centro / UCR',
    hex: '#34d399',
    accent: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100',
    dot: 'bg-emerald-400',
    leaders: ['Martín Lousteau', 'Martín Llaryora', 'Miguel Ángel Pichetto'],
    paradigms: [
      {
        id: 'cen-tercera-via',
        targetId: 'libertario',
        shortEdgeLabel: 'Federalismo / Univ.',
        belief: '«La grieta entre kirchnerismo y mileísmo paraliza al país; hace falta equilibrio fiscal con defensa de la educación pública, la producción regional y los gobernadores.»',
        verifiedBasis: 'Los recortes a transferencias provinciales (-62,7% real) y al presupuesto universitario (-34% a -45% real) generaron conflictos fiscales concretos en provincias y universidades nacionales (CIN/OPC).',
        blindspot: 'En votaciones legislativas clave (Ley Bases, vetos presidenciales, presupuestos), el espacio suele fragmentarse en posiciones opuestas entre sus propios referentes, dificultando identificar un programa económico unificado.',
        editorialRule: 'Registrar voto por voto en cada ley clave (Ley Bases, Financiamiento Universitario, Movilidad Jubilatoria) para mostrar coincidencias y divergencias reales dentro del centro.',
        sources: 'HCDN · Senado de la Nación · OPC · CIN',
      },
    ],
  },
  {
    id: 'kirchnerismo',
    name: 'Kirchnerismo / Peronismo K',
    shortName: 'Kirchnerismo',
    hex: '#38bdf8',
    accent: 'border-sky-400/45 bg-sky-500/15 text-sky-100',
    dot: 'bg-sky-400',
    leaders: ['Cristina Fernández de Kirchner', 'Axel Kicillof', 'Juan Grabois'],
    paradigms: [
      {
        id: 'k-milei-autoritario',
        targetId: 'libertario',
        shortEdgeLabel: 'DNU / Autoritario',
        belief: '«Milei encarna un proyecto de derecha autoritaria / fascista que gobierna por decreto y reprime la protesta social.»',
        verifiedBasis: 'La Universidad Austral documentó 124 DNU y 111 decretos delegados frente a 104 leyes del Congreso (2023–2026), el Juzgado Federal N° 11 anuló en primera instancia el protocolo antipiquetes (Res. 943/23) y organismos de DD.HH. registraron heridos en manifestaciones.',
        blindspot: 'Etiquetar genéricamente como «fascismo» confunde un gobierno electo democráticamente que opera dentro del marco constitucional (y acata fallos de la CSJN como prepagas) con regímenes dictatoriales, y suele omitir el uso extensivo de DNU por gobiernos peronistas previos.',
        editorialRule: 'Nunca adoptar calificativos ideológicos («fascista», «dictadura»); describir exclusivamente hechos verificables: cantidad de DNU, fallos judiciales concretos (CSJN / Juzgados Federales) y antecedentes comparables de gestiones anteriores.',
        sources: 'Universidad Austral · CSJN · Juzgado Federal N° 11 · Boletín Oficial',
      },
      {
        id: 'k-lawfare',
        targetId: 'instituciones',
        shortEdgeLabel: 'Lawfare',
        belief: '«Las condenas y causas judiciales contra Cristina Kirchner (Vialidad, Cuadernos, Hotesur) son persecución político-judicial (lawfare).»',
        verifiedBasis: 'Hubo sobreseimientos definitivos en causas de alto impacto mediático (como Dólar Futuro, cerrado por inexistencia de delito) y cuestionamientos públicos a vínculos informales entre algunos magistrados y dirigentes opositores.',
        blindspot: 'Desconoce que la causa Vialidad atravesó tres instancias independientes (TOF N° 2, Cámara de Casación y confirmación definitiva de la Corte Suprema en junio de 2025), configurando condena penal firme bajo el Estado de derecho.',
        editorialRule: 'Separar estrictamente en /justicia cada expediente por estado procesal real: «Condena firme» (Vialidad, CSJN 2025), «En trámite» (Cuadernos, Hotesur, Memorándum) y «Sobreseído» (Dólar Futuro), consignando siempre los recursos o defensas planteadas.',
        sources: 'CSJN (jun. 2025) · Cámara Federal de Casación Penal · CIJ',
      },
    ],
  },
  {
    id: 'nacionalista',
    name: 'Peronismo Nacionalista / Doctrinario',
    shortName: 'Nacionalismo',
    hex: '#fbbf24',
    accent: 'border-amber-400/45 bg-amber-500/15 text-amber-100',
    dot: 'bg-amber-400',
    leaders: ['Guillermo Moreno', 'César Biondini'],
    paradigms: [
      {
        id: 'nac-globalismo-vs-industria',
        targetId: 'kirchnerismo',
        shortEdgeLabel: 'Globalismo',
        belief: '«Tanto el anarcocapitalismo de Milei como el progresismo socialdemócrata de Kicillof responden a agendas globalistas que destruyen la industria y el trabajo argentino.»',
        verifiedBasis: 'La industria cayó en los últimos años (INDEC/SRT), y durante la gestión de Kicillof como ministro de Economía (enero 2014) se produjo una devaluación abrupta seguida de recesión y aceleración inflacionaria.',
        blindspot: 'Suele idealizar el período 2006–2013 omitiendo que el superávit fiscal se perdió a partir de 2009, que las trabas a importaciones y el cepo generaron brecha cambiaria y que la intervención del INDEC dejó al país sin estadística creíble (censura del FMI en 2013).',
        editorialRule: 'Contrastar el modelo industrialista y de superávits gemelos (2003–2008) con el deterioro fiscal/inflacionario posterior (2009–2015) y con los datos objetivos de actividad industrial bajo Milei y Kicillof.',
        sources: 'INDEC · OPC · BCRA · FMI (2013) · IPC San Luis / CABA',
      },
    ],
  },
  {
    id: 'izquierda',
    name: 'Izquierda Trotskista / FIT-U',
    shortName: 'Izquierda',
    hex: '#fb7185',
    accent: 'border-rose-400/45 bg-rose-500/15 text-rose-100',
    dot: 'bg-rose-400',
    leaders: ['Myriam Bregman', 'Nicolás del Caño'],
    paradigms: [
      {
        id: 'izq-peronismo-fmi',
        targetId: 'kirchnerismo',
        shortEdgeLabel: 'Pacto FMI / Ajuste',
        belief: '«El peronismo, el PRO y Milei gobiernan todos para el FMI y los grandes grupos económicos; el peronismo es corrupto y termina aplicando el ajuste que dice combatir.»',
        verifiedBasis: 'Tanto el gobierno de Macri (2018) como el de Alberto Fernández / Massa (2022) y el de Milei (2024–2026) firmaron o renegociaron acuerdos con el FMI, y dirigentes de gestiones peronistas y no peronistas registran causas de corrupción.',
        blindspot: 'Equiparar todos los modelos económicos oculta diferencias empíricas fuertes en salario real, empleo, tarifas y obra pública entre gestiones, y las propuestas de desconocimiento unilateral de la deuda carecen de evidencia de viabilidad macroeconómica sin shock externo.',
        editorialRule: 'Documentar sus votaciones parlamentarias consistentes contra acuerdos con el FMI y reformas laborales, y contrastarlas con el costo fiscal/financiero proyectado de sus propuestas programáticas.',
        sources: 'HCDN (Actas de votación) · FMI · CIJ',
      },
    ],
  },
];
