import { GENERATED_SECTOR_PARADIGMS } from './ideologicalParadigms.generated.js';

/**
 * Mapa de Paradigmas y Marcos Mentales por Sector Ideológico (Solo Admin · Herramienta editorial).
 *
 * Diseño: Vista egocéntrica de 1 sector por vez (el sector elegido va al centro y alrededor se despliegan
 * únicamente SUS factores, creencias y blancos de crítica verificados, sin cruces confusos).
 */

const CURATED_PARADIGM_SECTORS = [
  {
    id: 'libertario',
    name: 'Libertarios / La Libertad Avanza',
    shortName: 'Libertarios',
    hex: '#a78bfa',
    accent: 'border-violet-400/55 bg-violet-500/20 text-violet-100',
    dot: 'bg-violet-400',
    leaders: ['Javier Milei', 'Karina Milei', 'Patricia Bullrich'],
    paradigms: [
      {
        id: 'lib-chequeado-ongs',
        factor: 'Chequeado y ONGs',
        shortTag: 'Injerencia externa',
        belief: '«Chequeado y las ONG de fact-checking responden a financiamiento extranjero / agenda globalista (Soros, NED) y no son neutrales.»',
        verifiedBasis: 'En sus propios reportes públicos de transparencia (estándar IFCN), Chequeado informa aportes de Open Society Foundations (George Soros), National Endowment for Democracy (NED, financiada por el Congreso de EE. UU.), Google, Meta y embajadas.',
        blindspot: 'El origen del financiamiento no invalida automáticamente una cifra si proviene de registros primarios oficiales (INDEC, Presupuesto Abierto, OPC, BCRA). Descartar todo dato por el intermediario lleva a ignorar indicadores oficiales adversos.',
        editorialRule: 'Protocolo de fuentes primarias: ante cualquier dato originado en Chequeado o plataformas similares (Reverso, Factchequeado, AFP), rastrear siempre la fuente primaria subyacente, verificar de forma independiente y citar la fuente oficial directa.',
        sources: 'Reportes de transparencia de Chequeado (IFCN) · Debates sobre ONG en HCDN',
      },
      {
        id: 'lib-inflacion-monetaria',
        factor: 'Inflación y Estado',
        shortTag: 'Fenómeno monetario',
        belief: '«La inflación es siempre y en todo lugar un fenómeno monetario; el déficit fiscal y la casta política son la causa raíz de la crisis.»',
        verifiedBasis: 'El freno a la asistencia directa del BCRA al Tesoro y el superávit fiscal base caja (2024–2026) coincidieron con la caída del IPC interanual del 211% (2023) al 31,5% (2025) según INDEC.',
        blindspot: 'Suele omitir que el 211% de 2023 incluye el salto de diciembre tras la devaluación oficial al doble (118%), la expansión de base monetaria por otras vías, el debate base devengado por intereses capitalizados (LECAP/BONCAP/LEFI) y la caída en industria (-8,1%) y empleo privado (-274.000 puestos SIPA/SRT).',
        editorialRule: 'Exigir rigor macro completo: presentar la desaceleración inflacionaria y el superávit base caja junto con la línea de base devaluatoria, el debate base devengado (OPC) y los datos de economía real (INDEC/SRT).',
        sources: 'INDEC · Secretaría de Hacienda · OPC · SRT (2023–2026)',
      },
      {
        id: 'lib-industria-protegida',
        factor: 'Industria y Apertura',
        shortTag: 'Prebendas vs. competencia',
        belief: '«El proteccionismo industrial subsidia empresarios prebendarios y obliga a los argentinos a pagar bienes más caros y de peor calidad.»',
        verifiedBasis: 'La economía argentina registró durante décadas precios relativos más altos en rubros protegidos (textil, electrónica, calzado) frente a referencias internacionales y regímenes de promoción con alto costo fiscal.',
        blindspot: 'Suele minimizar el impacto a corto plazo de una apertura rápida con tipo de cambio apreciado: cierre de 31.409 empresas empleadoras (4.020 industrias) y caída de la capacidad instalada al 59,1% (INDEC/SRT/IERAL).',
        editorialRule: 'Contrastarlo siempre con dos ejes: precios al consumidor/competitividad por un lado, y evolución de empleo registrado industrial y cierres de PyMEs (INDEC/SRT) por el otro.',
        sources: 'INDEC · SRT · IERAL Fundación Mediterránea · Boletín Oficial',
      },
      {
        id: 'lib-medios-pauta',
        factor: 'Medios Tradicionales',
        shortTag: 'Pauta oficial y relato',
        belief: '«Los medios tradicionales perdieron independencia por depender de la pauta oficial y hoy operan contra el Gobierno al haberse cortado ese financiamiento.»',
        verifiedBasis: 'En 2024 el Ejecutivo suspendió la pauta publicitaria oficial de la Administración Central, que históricamente representaba una fuente de ingresos relevante para numerosos medios nacionales y provinciales.',
        blindspot: 'Suele omitir que empresas públicas (como YPF o Banco Nación) mantuvieron pauta comercial y que la descalificación sistemática a periodistas críticos también erosiona el debate democrático y el acceso a la información pública.',
        editorialRule: 'No tomar como verdad absoluta ni la agenda mediática ni la descalificación oficial: contrastar siempre con documentos primarios (Boletín Oficial, Presupuesto Abierto, fallos judiciales).',
        sources: 'Boletín Oficial · Jefatura de Gabinete · Informes FOPEA',
      },
    ],
  },
  {
    id: 'kirchnerismo',
    name: 'Kirchnerismo / Peronismo K',
    shortName: 'Kirchnerismo',
    hex: '#38bdf8',
    accent: 'border-sky-400/55 bg-sky-500/20 text-sky-100',
    dot: 'bg-sky-400',
    leaders: ['Cristina Fernández de Kirchner', 'Axel Kicillof', 'Juan Grabois'],
    paradigms: [
      {
        id: 'k-milei-autoritario',
        factor: 'Gobierno de Milei',
        shortTag: 'DNU y autoritarismo',
        belief: '«Milei encarna una derecha autoritaria / fascista que gobierna por decreto, desconoce al Congreso y reprime la protesta social.»',
        verifiedBasis: 'La Universidad Austral documentó 124 DNU y 111 decretos delegados frente a 104 leyes del Congreso (2023–2026), y el Juzgado Federal N° 11 anuló en primera instancia el protocolo antipiquetes (Res. 943/23).',
        blindspot: 'Etiquetar genéricamente como «fascismo» confunde un gobierno electo que opera dentro del sistema constitucional (y acata fallos de la CSJN como prepagas) con regímenes dictatoriales, y suele omitir el uso intensivo de DNU en gobiernos peronistas previos.',
        editorialRule: 'Nunca usar adjetivos ideológicos («fascista», «dictadura»); describir hechos verificables: cantidad de DNU, fallos judiciales concretos y series históricas comparables.',
        sources: 'Universidad Austral · CSJN · Juzgado Federal N° 11 · Boletín Oficial',
      },
      {
        id: 'k-lawfare',
        factor: 'Justicia y Causas',
        shortTag: 'Lawfare',
        belief: '«Las condenas y causas judiciales contra Cristina Kirchner (Vialidad, Cuadernos, Hotesur) responden a persecución político-judicial (lawfare).»',
        verifiedBasis: 'Hubo sobreseimientos definitivos en causas de alto impacto mediático (como Dólar Futuro, cerrado por inexistencia de delito) y cuestionamientos públicos a vínculos informales de algunos magistrados.',
        blindspot: 'Desconoce que la causa Vialidad atravesó tres instancias judiciales independientes (TOF N° 2, Casación y confirmación definitiva de la Corte Suprema en junio de 2025), configurando condena penal firme.',
        editorialRule: 'Separar estrictamente en /justicia por estado procesal real: Condena firme (Vialidad, CSJN 2025), En trámite (Cuadernos, Hotesur, Memorándum) y Sobreseído (Dólar Futuro).',
        sources: 'CSJN (jun. 2025) · Cámara Federal de Casación Penal · CIJ',
      },
      {
        id: 'k-estado-mercado-interno',
        factor: 'Estado y Consumo',
        shortTag: 'Demanda agregada',
        belief: '«Sin Estado presente, obra pública ni salarios altos que empujen el consumo interno, la economía se paraliza y crece la desigualdad.»',
        verifiedBasis: 'Los datos de INDEC y SRT muestran que el recorte del gasto público y los salarios reales en 2024–2026 coincidió con caída industrial (-8,1%) y pérdida de empleo privado registrado.',
        blindspot: 'Suele minimizar que el financiamiento del déficit con emisión monetaria entre 2020 y 2023 llevó la inflación interanual a 160,9% (nov. 2023) y la pobreza al 41,7% al cierre del mandato de Alberto Fernández.',
        editorialRule: 'Mostrar siempre ambos lados de la ecuación: impacto en consumo/producción y sostenibilidad fiscal/inflacionaria en las series presidenciales 2003–2026.',
        sources: 'INDEC · OPC · BCRA · SRT',
      },
      {
        id: 'k-fmi-soberania',
        factor: 'FMI y Deuda Externa',
        shortTag: 'Condicionamiento externo',
        belief: '«El endeudamiento con el FMI (iniciado en 2018) es una trampa política para imponer ajustes y condicionar la soberanía económica.»',
        verifiedBasis: 'La propia Evaluación Ex-Post del FMI (diciembre 2021) reconoció que el acuerdo Stand-By 2018 no logró frenar la salida de capitales ni restaurar la confianza.',
        blindspot: 'Suele omitir que el gobierno del Frente de Todos también firmó en 2022 un Acuerdo de Facilidades Extendidas con el FMI (votado en el Congreso) y que el déficit fiscal recurrente mantuvo la necesidad de financiamiento.',
        editorialRule: 'Distinguir deuda bruta vs. neta y mostrar qué presidente tomó, renegoció o pagó cada tramo con datos del Ministerio de Economía y el FMI.',
        sources: 'FMI (Ex-Post Evaluation 2021) · Secretaría de Finanzas · HCDN',
      },
    ],
  },
  {
    id: 'nacionalista',
    name: 'Peronismo Nacionalista / Doctrinario',
    shortName: 'Nacionalismo',
    hex: '#fbbf24',
    accent: 'border-amber-400/55 bg-amber-500/20 text-amber-100',
    dot: 'bg-amber-400',
    leaders: ['Guillermo Moreno', 'César Biondini'],
    paradigms: [
      {
        id: 'nac-globalismo-kicillof',
        factor: 'Progresismo / Kicillof',
        shortTag: 'Socialdemocracia globalista',
        belief: '«El progresismo socialdemócrata (como Kicillof) abandonó la doctrina peronista, devaluó en enero de 2014 y rompió el ciclo de crecimiento con trabajo.»',
        verifiedBasis: 'En enero de 2014, durante la gestión de Kicillof como ministro de Economía, el tipo de cambio oficial saltó ~23% en pocos días, seguido de recesión económica y caída del salario real ese año.',
        blindspot: 'Suele omitir que el deterioro fiscal y la pérdida de reservas ya habían comenzado desde 2009–2011 antes de la llegada de Kicillof al Ministerio de Economía, en parte por el déficit energético y el cepo.',
        editorialRule: 'Separar con precisión los subperíodos económicos 2003–2008, 2009–2013 y 2014–2015 con cifras de INDEC, BCRA y OPC, sin atribuir toda la etapa a un solo funcionario.',
        sources: 'BCRA · OPC · Secretaría de Energía · Series históricas macro',
      },
      {
        id: 'nac-industria-milei',
        factor: 'Anarcocapitalismo / Milei',
        shortTag: 'Desindustrialización',
        belief: '«El modelo de Milei prioriza la valorización financiera (carry trade) y la apertura importadora a costa de destruir la industria y el empleo nacional.»',
        verifiedBasis: 'INDEC, SRT e IERAL registran caída industrial (-8,1%), cierre de 31.409 empresas empleadoras y una suba de deuda bruta total junto con el debate de intereses capitalizados en LECAP/BONCAP/LEFI (OPC).',
        blindspot: 'Suele subestimar los límites de los controles de precios y restricciones a importaciones para sostener estabilidad cambiaria sin brecha ni desabastecimiento en el mediano plazo.',
        editorialRule: 'Presentar el contrapunto real entre estabilidad nominal/desregulación y desempeño productivo/industrial con datos oficiales.',
        sources: 'INDEC · SRT · OPC · IERAL',
      },
      {
        id: 'nac-indec-justicia',
        factor: 'INDEC y Condenas',
        shortTag: 'Debate técnico vs. judicial',
        belief: '«No hay condena firme contra Moreno por el INDEC; la defensa del salario y el control de precios explican el ataque de grupos concentrados.»',
        verifiedBasis: 'Efectivamente, la condena de primera instancia por la causa INDEC (agosto 2024) fue apelada y en julio de 2026 Casación ordenó revisar la prescripción, por lo que no está firme.',
        blindspot: 'Omitir que Moreno SÍ tiene dos condenas penales firmes confirmadas por la CSJN en octubre de 2025 (Cotillón anti-Clarín con inhabilitación perpetua y Papel Prensa) y que el FMI censuró al INDEC en 2013.',
        editorialRule: 'Diferenciar explícitamente cada expediente en /justicia (2 condenas firmes vs. INDEC apelada sin firmeza) y citar la moción de censura del FMI (2013).',
        sources: 'CSJN (oct. 2025) · CFCP (jul. 2026) · FMI (2013)',
      },
    ],
  },
  {
    id: 'pro_republicano',
    name: 'PRO / Centroderecha Republicana',
    shortName: 'PRO',
    hex: '#facc15',
    accent: 'border-yellow-400/55 bg-yellow-500/20 text-yellow-100',
    dot: 'bg-yellow-400',
    leaders: ['Mauricio Macri', 'Jorge Macri', 'Maximiliano Pullaro'],
    paradigms: [
      {
        id: 'pro-institucionalidad-milei',
        factor: 'Formas de Milei',
        shortTag: 'Calidad institucional',
        belief: '«Acompañamos el rumbo de equilibrio fiscal y reformas, pero falta gestión, equipos técnicos, diálogo parlamentario y respeto institucional.»',
        verifiedBasis: 'El Ejecutivo gobernó con alto volumen de DNU (124 según Universidad Austral), múltiples conflictos con gobernadores aliados y falta de acuerdo sobre la integración de la Corte Suprema.',
        blindspot: 'Suele pasar por alto que durante 2015–2019 el propio macrismo designó inicialmente jueces de la Corte por decreto en comisión (luego enviados al Senado) y firmó el acuerdo con el FMI sin ley del Congreso.',
        editorialRule: 'Comparar las prácticas institucionales de cada gestión con la misma vara (DNU, relación con el Congreso y Justicia).',
        sources: 'Universidad Austral · Boletín Oficial · HCDN',
      },
      {
        id: 'pro-populismo-peronismo',
        factor: 'Peronismo / Kirchnerismo',
        shortTag: 'Populismo y corrupción',
        belief: '«El populismo kirchnerista destruyó la cultura del trabajo, dejó déficit crónico, cepo y causas estructurales de corrupción.»',
        verifiedBasis: 'La causa Vialidad concluyó con condena firme de la CSJN (junio 2025) y el período 2019–2023 cerró con inflación de 211,4%, brecha cambiaria superior al 100% y reservas netas negativas.',
        blindspot: 'Suele minimizar que la gestión 2015–2019 también terminó con recesión, inflación en 53,8%, pobreza en 35,5%, restablecimiento del cepo y el préstamo récord del FMI.',
        editorialRule: 'Mostrar lado a lado los resultados de 2015–2019 y 2019–2023 en la Línea de Tiempo Presidencial con los mismos 13 indicadores.',
        sources: 'INDEC · BCRA · CSJN · FMI',
      },
      {
        id: 'pro-gestion-subnacional',
        factor: 'Gestión Provincial / CABA',
        shortTag: 'Eficiencia y seguridad',
        belief: '«La gestión moderna en CABA y provincias como Santa Fe demuestra que se puede bajar el delito y administrar con orden sin destruir el Estado.»',
        verifiedBasis: 'Santa Fe registró una fuerte caída en homicidios dolosos en Rosario en 2024–2025 según el Observatorio de Seguridad Pública provincial, y CABA mantiene superávit fiscal estructural.',
        blindspot: 'Enfrenta cuestionamientos judiciales propios: reforma previsional santafesina (fallos de inconstitucionalidad en trámite) y la reactivación por la CSJN en febrero de 2026 de la causa contra Jorge Macri por un inmueble en Miami.',
        editorialRule: 'Combinar los indicadores de gestión verificables con los expedientes judiciales o constitucionales vigentes en /justicia.',
        sources: 'Observatorio de Seguridad Pública de Santa Fe · CSJN (feb. 2026)',
      },
    ],
  },
  {
    id: 'izquierda',
    name: 'Izquierda Trotskista / FIT-U',
    shortName: 'Izquierda',
    hex: '#fb7185',
    accent: 'border-rose-400/55 bg-rose-500/20 text-rose-100',
    dot: 'bg-rose-400',
    leaders: ['Myriam Bregman', 'Nicolás del Caño'],
    paradigms: [
      {
        id: 'izq-peronismo-fmi',
        factor: 'Peronismo y PJ',
        shortTag: 'Ajuste y pacto FMI',
        belief: '«El peronismo, el PRO y Milei gobiernan todos para el FMI y las patronales; el peronismo administra la crisis del mismo sistema y termina votando o aplicando ajustes.»',
        verifiedBasis: 'Tanto Macri (2018) como Alberto Fernández / Massa (2022) y Milei (2024–2026) firmaron o renegociaron programas con el FMI, y bloques peronistas provinciales aportaron votos clave en leyes de Milei.',
        blindspot: 'Equiparar todos los gobiernos borra diferencias empíricas grandes en salario real, empleo público/privado, tarifas y presupuesto universitario entre modelos distintos.',
        editorialRule: 'Documentar sus votaciones parlamentarias consistentes en el Congreso y contrastarlas con las diferencias objetivas entre gestiones.',
        sources: 'HCDN (Actas de votación) · FMI · INDEC',
      },
      {
        id: 'izq-deuda-nacionalizacion',
        factor: 'Deuda y Programa Propio',
        shortTag: 'Ruptura con el FMI',
        belief: '«La salida es desconocer la deuda externa ilegítima, nacionalizar banca y comercio exterior, y repartir horas de trabajo sin rebaja salarial.»',
        verifiedBasis: 'El peso de los vencimientos de deuda externa condiciona históricamente las reservas y el presupuesto público argentino.',
        blindspot: 'No cuenta con evidencia empírica ni estimación fiscal detallada que demuestre viabilidad macroeconómica sin un shock severo de crédito, exportaciones e importación de insumos industriales.',
        editorialRule: 'Exponer fielmente sus propuestas programáticas junto con la ausencia de experiencia ejecutiva y los riesgos macro señalados por economistas.',
        sources: 'Plataforma FIT-U · Actas HCDN · BCRA',
      },
      {
        id: 'izq-protesta-represion',
        factor: 'Seguridad y Protesta',
        shortTag: 'Criminalización social',
        belief: '«El protocolo antipiquetes criminaliza la protesta social para garantizar el ajuste económico sin resistencia en la calle.»',
        verifiedBasis: 'El Juzgado Contencioso Administrativo Federal N° 11 declaró nula e inconstitucional la Res. 943/23 en primera instancia (diciembre 2025, apelada) por exceder atribuciones legislativas.',
        blindspot: 'Suele desatender el conflicto concreto con el derecho a la libre circulación de terceros trabajadores que expresan encuestas de opinión pública sobre cortes de calles.',
        editorialRule: 'Mostrar el fallo judicial exacto (con su estado de apelación suspensiva) junto con el debate constitucional entre derecho a protesta y libre circulación.',
        sources: 'Juzgado Contencioso Administrativo Federal N° 11 · CELS · Encuestas UdeSA',
      },
    ],
  },
  {
    id: 'centro_federal',
    name: 'Centro / UCR / Federalismo Provincial',
    shortName: 'Centro / UCR',
    hex: '#34d399',
    accent: 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100',
    dot: 'bg-emerald-400',
    leaders: ['Martín Lousteau', 'Martín Llaryora', 'Miguel Ángel Pichetto'],
    paradigms: [
      {
        id: 'cen-federalismo-provincias',
        factor: 'Nación vs. Provincias',
        shortTag: 'Recorte federal',
        belief: '«El superávit nacional se construyó pisando fondos coparticipables, cajas previsionales y obra pública que corresponden por ley a las provincias.»',
        verifiedBasis: 'Las transferencias corrientes a provincias cayeron 62,7% real y los gastos de capital 78%–81% real (OPC/Presupuesto Abierto), motivando demandas de Córdoba y otras provincias ante la CSJN.',
        blindspot: 'Suele omitir que varias administraciones provinciales mantuvieron estructuras de gasto político elevadas y aumentaron impuestos locales (Ingresos Brutos) para compensar recursos.',
        editorialRule: 'Contrastar la caída de transferencias nacionales (OPC) con los balances fiscales provinciales y las causas vigentes ante la CSJN.',
        sources: 'OPC · Presupuesto Abierto · CSJN (demandas provinciales)',
      },
      {
        id: 'cen-universidad-publica',
        factor: 'Educación Pública',
        shortTag: 'Movilidad social',
        belief: '«La universidad pública y la ciencia son el motor de movilidad social; desfinanciarlas compromete el desarrollo futuro del país.»',
        verifiedBasis: 'En el Presupuesto 2026 la función Educación y Cultura cayó 47,7% real respecto de 2023, las partidas universitarias cayeron entre 34,3% y 45,6% real y se derogó el piso del 6% del PBI (OPC/CIN/CEPA).',
        blindspot: 'Frecuentemente evita debatir auditorías externas más ágiles (AGN/SIGEN) y tasas de graduación o eficiencia del gasto dentro del sistema universitario.',
        editorialRule: 'Presentar los datos presupuestarios exactos (OPC/Presupuesto Abierto) junto con el debate sobre auditorías universitarias y tasas de egreso (CIN).',
        sources: 'Presupuesto Abierto · OPC · CIN · Congreso de la Nación',
      },
      {
        id: 'cen-fragmentacion',
        factor: 'Tercera Vía / Grieta',
        shortTag: 'Consensos vs. dispersión',
        belief: '«Ni motosierra sin gestión ni populismo deficitario: hace falta un centro racional que construya mayorías estables en el Congreso.»',
        verifiedBasis: 'En encuestas públicas existe un segmento relevante del electorado que rechaza ambos polos extremos y demanda acuerdos básicos.',
        blindspot: 'En votaciones decisivas (Ley Bases, vetos presidenciales, presupuestos), los propios referentes del centro y el radicalismo votaron divididos entre apoyo al oficialismo y rechazo opositor.',
        editorialRule: 'Transparentar voto por voto en cada ley clave para que el usuario vea qué referente del centro acompaña o frena cada reforma.',
        sources: 'Actas HCDN · Senado de la Nación',
      },
    ],
  },
];

export const IDEOLOGICAL_PARADIGM_SECTORS = CURATED_PARADIGM_SECTORS.map((sec) => {
  const extra = Array.isArray(GENERATED_SECTOR_PARADIGMS?.[sec.id])
    ? GENERATED_SECTOR_PARADIGMS[sec.id]
    : [];
  const seen = new Set(sec.paradigms.map((p) => p.id));
  const merged = [...sec.paradigms];
  for (const item of extra) {
    if (item?.id && !seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return { ...sec, paradigms: merged };
});
