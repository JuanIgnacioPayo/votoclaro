import { GENERATED_HISTORICAL_FIGURES } from './historicalFigures.generated.js';

/**
 * Mapa de Personajes Históricos de la Argentina (1810–2010).
 * Reúne próceres, expresidentes y figuras políticas, militares, económicas y científicas
 * que moldearon la Argentina actual — para bien o para mal — con fuentes verificables.
 */

export const FIGURE_ERAS = [
  { id: 'independencia', label: 'Independencia y Organización (1810–1880)' },
  { id: 'moderna', label: 'Argentina Moderna (1880–1945)' },
  { id: 'siglo20', label: 'Siglo XX y Democracia (1945–2010)' },
];

export const FIGURE_ROLES = [
  { id: 'politica', label: 'Presidencias y Política' },
  { id: 'militar', label: 'Militar y Defensa' },
  { id: 'ideas', label: 'Economía, Ciencia e Ideas' },
];

const CURATED_HISTORICAL_FIGURES = [
  {
    id: 'mariano-moreno',
    name: 'Mariano Moreno',
    years: '1778–1811',
    peakYear: 1810,
    era: 'independencia',
    roleType: 'politica',
    role: 'Secretario de la Primera Junta · Fundador de La Gazeta',
    photoUrl: '/avatars/mariano-moreno.jpg',
    summary:
      'Principal impulsor del ala más decididamente independentista y republicana de la Revolución de Mayo de 1810. Fundó La Gazeta de Buenos Aires y la Biblioteca Pública, defendiendo la publicidad de los actos de gobierno y el libre comercio frente al monopolio español.',
    legacyToday:
      'Símbolo de la libertad de prensa, la transparencia republicana y el debate entre reformas rápidas vs. gradualismo político.',
    source: 'Archivo General de la Nación · Academia Nacional de la Historia',
  },
  {
    id: 'manuel-belgrano',
    name: 'Manuel Belgrano',
    years: '1770–1820',
    peakYear: 1812,
    era: 'independencia',
    roleType: 'ideas',
    role: 'Economista, creador de la Bandera y general',
    photoUrl: '/avatars/manuel-belgrano.jpg',
    summary:
      'Impulsor temprano de la educación pública (incluyendo escuelas para mujeres), el desarrollo industrial y agrícola, y comandante del Ejército del Norte (Tucumán y Salta). Donó sus premios militares para fundar escuelas y murió en la pobreza.',
    legacyToday:
      'Referente histórico de la educación pública, el desarrollo productivo y la austeridad en la función pública.',
    source: 'Archivo General de la Nación · Instituto Nacional Belgraniano',
  },
  {
    id: 'guillermo-brown',
    name: 'Guillermo Brown',
    years: '1777–1857',
    peakYear: 1814,
    era: 'independencia',
    roleType: 'militar',
    role: 'Almirante · Padre de la Armada Argentina',
    photoUrl: '/avatars/guillermo-brown.jpg',
    summary:
      'Marino irlandés nacionalizado que creó y comandó la primera escuadra naval argentina. Sus victorias en el Río de la Plata (1814) y en la Guerra del Brasil (Juncal, Los Pozos) aseguraron la soberanía fluvial y marítima del país naciente.',
    legacyToday:
      'Símbolo de soberanía marítima y defensa del Atlántico Sur; su figura trasciende grietas partidarias y da nombre a la doctrina naval argentina.',
    source: 'Archivo Histórico de la Armada · Academia Nacional de la Historia',
  },
  {
    id: 'martin-miguel-de-guemes',
    name: 'Martín Miguel de Güemes',
    years: '1785–1821',
    peakYear: 1816,
    era: 'independencia',
    roleType: 'militar',
    role: 'Gobernador de Salta · Líder de la Guerra Gaucha',
    photoUrl: '/avatars/martin-miguel-de-guemes.jpg',
    summary:
      'Con sus milicias gauchas contuvo seis invasiones realistas en la frontera norte, haciendo posible el plan continental de San Martín. Fue el único general argentino caído en acción en la guerra de la Independencia.',
    legacyToday:
      'Emblema del federalismo del norte argentino y de la defensa territorial popular.',
    source: 'Archivo Histórico de Salta · Academia Nacional de la Historia',
  },
  {
    id: 'jose-de-san-martin',
    name: 'José de San Martín',
    years: '1778–1850',
    peakYear: 1818,
    era: 'independencia',
    roleType: 'militar',
    role: 'Libertador de Argentina, Chile y Perú',
    photoUrl: '/avatars/jose-de-san-martin.jpg',
    summary:
      'Padre de la Patria y estratega del Cruce de los Andes (1817). Su campaña continental aseguró la independencia sudamericana y dejó una ética republicana de austeridad y rechazo a intervenir con el ejército en guerras civiles internas.',
    legacyToday:
      'Figura transversal de consenso nacional en la Argentina actual; su renuncia al poder político en Guayaquil y su exilio voluntario siguen siendo referencia de liderazgo no personalista.',
    source: 'Archivo General de la Nación · Instituto Nacional Sanmartiniano',
  },
  {
    id: 'juan-manuel-de-rosas',
    name: 'Juan Manuel de Rosas',
    years: '1793–1877',
    peakYear: 1840,
    era: 'independencia',
    roleType: 'politica',
    role: 'Gobernador de Buenos Aires · Confederación Argentina',
    photoUrl: '/avatars/juan-manuel-de-rosas.jpg',
    summary:
      'Figura central y profundamente polarizante del siglo XIX. Defendió la soberanía fluvial frente a Francia y Gran Bretaña (Vuelta de Obligado, 1845) y consolidó el orden confederal, pero gobernó con la suma del poder público, censura y persecución política mediante la Mazorca.',
    legacyToday:
      'Origen del debate histórico entre federalismo nacionalista/revisionismo y tradición liberal constitucional que todavía atraviesa a la política argentina.',
    source: 'Academia Nacional de la Historia · Archivo Histórico PBA',
  },
  {
    id: 'justo-jose-de-urquiza',
    name: 'Justo José de Urquiza',
    years: '1801–1870',
    peakYear: 1853,
    era: 'independencia',
    roleType: 'politica',
    isPresident: true,
    role: '1° Presidente Constitucional (1854–1860)',
    photoUrl: '/avatars/justo-jose-de-urquiza.jpg',
    summary:
      'Derrotó a Rosas en Caseros (1852), convocó el Congreso Constituyente de Santa Fe que sancionó la Constitución Nacional de 1853 y presidió la Confederación desde Paraná, impulsando la libre navegación de los ríos y la educación pública.',
    legacyToday:
      'Artífice institucional de la organización constitucional federal y de la integración territorial de la República.',
    source: 'Archivo General de la Nación · Constitución Nacional de 1853',
  },
  {
    id: 'juan-bautista-alberdi',
    name: 'Juan Bautista Alberdi',
    years: '1810–1884',
    peakYear: 1854,
    era: 'independencia',
    roleType: 'ideas',
    role: 'Jurista y pensador · Autor de «Bases»',
    photoUrl: '/avatars/juan-bautista-alberdi.jpg',
    summary:
      'Inspirador intelectual de la Constitución Nacional de 1853 con su obra «Bases y puntos de partida para la organización política de la República Argentina». Promovió la inmigración europea, la libertad económica, los derechos civiles y la república federal.',
    legacyToday:
      'Citado activamente en el debate económico y constitucional contemporáneo por sectores liberales y republicanos, mientras sus críticos señalan el sesgo eurocéntrico de su época.',
    source: 'Biblioteca Nacional · Texto original Constitución de 1853',
  },
  {
    id: 'bartolome-mitre',
    name: 'Bartolomé Mitre',
    years: '1821–1906',
    peakYear: 1864,
    era: 'independencia',
    roleType: 'politica',
    isPresident: true,
    role: 'Presidente de la Nación (1862–1868) · Historiador',
    photoUrl: '/avatars/bartolome-mitre.jpg',
    summary:
      'Primer presidente de la República unificada tras la batalla de Pavón. Creó la Corte Suprema de Justicia, los Colegios Nacionales, el Código de Comercio y condujo la Guerra de la Triple Alianza contra Paraguay, además de fundar el diario La Nación.',
    legacyToday:
      'Consolidó la arquitectura institucional del Estado nacional unificado y la historiografía clásica, aunque su conducción de la Guerra del Paraguay sigue siendo fuertemente debatida.',
    source: 'Archivo Histórico Museo Mitre · Academia Nacional de la Historia',
  },
  {
    id: 'domingo-faustino-sarmiento',
    name: 'Domingo F. Sarmiento',
    years: '1811–1888',
    peakYear: 1871,
    era: 'independencia',
    roleType: 'ideas',
    isPresident: true,
    role: 'Presidente (1868–1874) · Padre de la educación pública',
    photoUrl: '/avatars/domingo-faustino-sarmiento.jpg',
    summary:
      'Realizó el Primer Censo Nacional (1869), fundó más de 800 escuelas, bibliotecas populares, el Observatorio de Córdoba y la Academia de Ciencias, multiplicando la alfabetización. Sus críticos cuestionan su dicotomía «civilización y barbarie» y la represión de caudillos federales.',
    legacyToday:
      'Referencia indiscutida de la escuela pública gratuita y la movilidad social por educación, a la vez que emblema del debate cultural sobre el interior federal.',
    source: 'Archivo Histórico Museo Sarmiento · Censo Nacional 1869',
  },
  {
    id: 'nicolas-avellaneda',
    name: 'Nicolás Avellaneda',
    years: '1837–1885',
    peakYear: 1877,
    era: 'independencia',
    roleType: 'politica',
    isPresident: true,
    role: 'Presidente de la Nación (1874–1880)',
    photoUrl: '/avatars/nicolas-avellaneda.jpg',
    summary:
      'Enfrentó la crisis económica de 1874 con ajuste fiscal para evitar el default, sancionó la Ley de Inmigración y Colonización (1876), impulsó la Ley Universitaria que lleva su nombre y concretó la federalización de Buenos Aires en 1880.',
    legacyToday:
      'Su frase «ahorrando sobre el hambre y la sed» para honrar la deuda externa y la federalización de la Capital siguen reapareciendo en los debates fiscales y federales actuales.',
    source: 'Archivo General de la Nación · Ley 817 / Ley Avellaneda',
  },
  {
    id: 'julio-argentino-roca',
    name: 'Julio Argentino Roca',
    years: '1843–1914',
    peakYear: 1885,
    era: 'moderna',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1898-1904',
    role: 'Dos veces Presidente (1880–1886 y 1898–1904)',
    photoUrl: '/avatars/julio-argentino-roca.jpg',
    summary:
      'Artífice del Estado nacional moderno, la moneda unificada, la Ley 1420 de educación laica, gratuita y obligatoria, el Registro Civil y la expansión ferroviaria agroexportadora. Al mismo tiempo, encabezó la Conquista del Desierto (con grave sometimiento de pueblos originarios) y el régimen electoral restrictivo del PAN.',
    legacyToday:
      'Una de las figuras más debatidas de la historia argentina: reivindicado por construir el Estado moderno y la educación laica, y cuestionado por las campañas militares en la Patagonia y el fraude electoral.',
    source: 'Archivo General de la Nación · Ley 1420 · Ferreres',
  },
  {
    id: 'leandro-n-alem',
    name: 'Leandro N. Alem',
    years: '1842–1896',
    peakYear: 1891,
    era: 'moderna',
    roleType: 'politica',
    role: 'Fundador de la Unión Cívica Radical (UCR)',
    photoUrl: '/avatars/leandro-n-alem.jpg',
    summary:
      'Lideró la Revolución del Parque (1890) contra la corrupción y el fraude del régimen oligárquico y fundó la Unión Cívica Radical en 1891, defendiendo el sufragio libre, la ética pública y el federalismo.',
    legacyToday:
      'Símbolo fundacional de la lucha por elecciones limpias y el origen del partido político más antiguo todavía vigente en la Argentina.',
    source: 'Archivo Histórico UCR · Academia Nacional de la Historia',
  },
  {
    id: 'roque-saenz-pena',
    name: 'Roque Sáenz Peña',
    years: '1851–1914',
    peakYear: 1912,
    era: 'moderna',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1910-1916',
    role: 'Presidente (1910–1914) · Impulsor del voto secreto',
    photoUrl: '/avatars/roque-saenz-pena.jpg',
    summary:
      'Desde las propias filas del régimen conservador impulsó la Ley 8.871 (Ley Sáenz Peña, 1912) que estableció el voto secreto, universal masculino y obligatorio, abriendo paso a la democracia de masas en Argentina.',
    legacyToday:
      'Piedra angular del sistema electoral moderno argentino y de la alternancia pacífica por el voto.',
    source: 'Ley 8.871 (Boletín Oficial 1912) · Archivo Congreso',
  },
  {
    id: 'hipolito-yrigoyen',
    name: 'Hipólito Yrigoyen',
    years: '1852–1933',
    peakYear: 1919,
    era: 'moderna',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1916-1922',
    role: 'Dos veces Presidente (1916–1922 y 1928–1930)',
    photoUrl: '/avatars/hipolito-yrigoyen.jpg',
    summary:
      'Primer presidente elegido por voto secreto y obligatorio. Sostuvo la neutralidad en la Primera Guerra Mundial, respaldó la Reforma Universitaria (1918) y creó YPF (1922), pero su gestión quedó marcada por las represiones obreras de la Semana Trágica y la Patagonia Rebelde, y fue derrocado por el golpe de 1930.',
    legacyToday:
      'Padre de la democracia electoral popular y de la autonomía universitaria; su derrocamiento en 1930 inauguró medio siglo de golpes militares.',
    source: 'Archivo General de la Nación · Historia UCR · Ferreres',
  },
  {
    id: 'marcelo-t-de-alvear',
    name: 'Marcelo T. de Alvear',
    years: '1868–1942',
    peakYear: 1925,
    era: 'moderna',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1922-1928',
    role: 'Presidente de la Nación (1922–1928)',
    photoUrl: '/avatars/marcelo-t-de-alvear.jpg',
    summary:
      'Gobernó durante los años de mayor prosperidad económica de la década del 20, con estabilidad institucional, respeto a las autonomías provinciales, baja inflación y expansión de YPF bajo Enrique Mosconi.',
    legacyToday:
      'Frecuentemente citado como referencia de institucionalidad republicana y crecimiento económico en democracia.',
    source: 'Archivo General de la Nación · Ferreres / Maddison Project',
  },
  {
    id: 'enrique-mosconi',
    name: 'Enrique Mosconi',
    years: '1877–1940',
    peakYear: 1927,
    era: 'moderna',
    roleType: 'ideas',
    role: 'Ingeniero y militar · Primer presidente de YPF',
    photoUrl: '/avatars/enrique-mosconi.jpg',
    summary:
      'Dirigió Yacimientos Petrolíferos Fiscales (YPF) entre 1922 y 1930, convirtiéndola en la primera petrolera estatal integrada verticalmente del mundo. Construyó la destilería de La Plata y defendió el control nacional de los recursos estratégicos.',
    legacyToday:
      'Referencia clave cada vez que se discute el rol de YPF, Vaca Muerta, la soberanía energética y la participación estatal en sectores estratégicos.',
    source: 'Archivo Histórico YPF · Academia Nacional de la Historia',
  },
  {
    id: 'lisandro-de-la-torre',
    name: 'Lisandro de la Torre',
    years: '1868–1939',
    peakYear: 1935,
    era: 'moderna',
    roleType: 'politica',
    role: 'Senador Nacional · Fundador del Partido Demócrata Progresista',
    photoUrl: '/avatars/lisandro-de-la-torre.jpg',
    summary:
      'Protagonizó el histórico debate de las carnes en el Senado (1935) denunciando el Pacto Roca-Runciman y las maniobras de los frigoríficos extranjeros, episodio durante el cual fue asesinado en el recinto su compañero Enzo Bordabehere.',
    legacyToday:
      'Arquetipo del control parlamentario anticorrupción y de la defensa de la transparencia en el comercio exterior.',
    source: 'Diario de Sesiones del Senado (1935) · Archivo Congreso',
  },
  {
    id: 'eva-peron',
    name: 'Eva Duarte de Perón (Evita)',
    years: '1919–1952',
    peakYear: 1948,
    era: 'siglo20',
    roleType: 'politica',
    role: 'Primera Dama · Impulsora del voto femenino',
    photoUrl: '/avatars/eva-peron.jpg',
    summary:
      'Figura determinante de la historia política argentina. Impulsó la sanción del sufragio femenino (Ley 13.010, 1947), fundó el Partido Peronista Femenino y canalizó asistencia social masiva a través de la Fundación Eva Perón, al tiempo que sus opositores cuestionaron el personalismo y la falta de control estatal sobre esos fondos.',
    legacyToday:
      'Símbolo central de la identidad peronista y de los derechos políticos de las mujeres; sigue despertando adhesión y rechazo intenso en la cultura política argentina.',
    source: 'Ley 13.010 (Boletín Oficial 1947) · Archivo General de la Nación',
  },
  {
    id: 'ramon-carrillo',
    name: 'Ramón Carrillo',
    years: '1906–1956',
    peakYear: 1950,
    era: 'siglo20',
    roleType: 'ideas',
    role: 'Neurocirujano · Primer Ministro de Salud de la Nación',
    photoUrl: '/avatars/ramon-carrillo.jpg',
    summary:
      'Creó el sistema de salud pública moderna entre 1946 y 1954: duplicó las camas hospitalarias, erradicó el paludismo y redujo drásticamente la mortalidad infantil y la tuberculosis con enfoque de medicina preventiva.',
    legacyToday:
      'Pilar histórico del concepto de salud pública universal en la Argentina.',
    source: 'Archivo Ministerio de Salud · Academia Nacional de Medicina',
  },
  {
    id: 'juan-domingo-peron',
    name: 'Juan Domingo Perón',
    years: '1895–1974',
    peakYear: 1951,
    era: 'siglo20',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1946-1955',
    role: 'Tres veces Presidente (1946–55 y 1973–74)',
    photoUrl: '/avatars/juan-domingo-peron.jpg',
    summary:
      'Fundador del justicialismo y figura más influyente del siglo XX argentino. Consolidó derechos laborales (aguinaldo, vacaciones, paritarias), industrialización, voto femenino y gratuidad universitaria, mientras sus críticos señalan el autoritarismo institucional, censura a la prensa opositora y crisis inflacionarias.',
    legacyToday:
      'Su legado define el eje central de la política argentina contemporánea (peronismo / antiperonismo) casi ocho décadas después.',
    source: 'Archivo General de la Nación · Ferreres · BCRA',
  },
  {
    id: 'arturo-frondizi',
    name: 'Arturo Frondizi',
    years: '1908–1995',
    peakYear: 1960,
    era: 'siglo20',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1958-1962',
    role: 'Presidente (1958–1962) · Líder del Desarrollismo',
    photoUrl: '/avatars/arturo-frondizi.jpg',
    summary:
      'Impulsó la batalla del petróleo (logrando el autoabastecimiento energético en 1961), la radicación de industria pesada, automotriz y petroquímica, y firmó el primer acuerdo Stand-By con el FMI. Fue derrocado por un golpe militar en marzo de 1962.',
    legacyToday:
      'Referente permanente del desarrollismo industrial y de la apuesta por inversión extranjera directa en energía e infraestructura.',
    source: 'Archivo Histórico · BCRA · Ferreres',
  },
  {
    id: 'arturo-illia',
    name: 'Arturo Umberto Illia',
    years: '1900–1983',
    peakYear: 1965,
    era: 'siglo20',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1963-1966',
    role: 'Presidente de la Nación (1963–1966)',
    photoUrl: '/avatars/arturo-illia.jpg',
    summary:
      'Gobernó con austeridad personal, plena libertad de prensa, fuerte crecimiento del PBI en 1964–1965, récord de presupuesto educativo (~23%), Ley de Salario Mínimo Vital y Móvil y Ley Oñativia de medicamentos. Fue derrocado por el golpe militar de 1966.',
    legacyToday:
      'Símbolo transversal de honestidad en la función pública y respeto republicano, aunque cuestionado en su época por la proscripción del peronismo y la anulación de contratos petroleros.',
    source: 'Archivo General de la Nación · INDEC / Ferreres',
  },
  {
    id: 'ricardo-balbin',
    name: 'Ricardo Balbín',
    years: '1904–1981',
    peakYear: 1973,
    era: 'siglo20',
    roleType: 'politica',
    role: 'Histórico líder de la UCR · Multipartidaria',
    photoUrl: '/avatars/ricardo-balbin.jpg',
    summary:
      'Cuatro veces candidato presidencial y principal referente radical durante tres décadas. Encarcelado durante el primer peronismo, protagonizó en 1972–1974 el histórico gesto de reconciliación democrática con Perón («este viejo adversario despide a un amigo»).',
    legacyToday:
      'Recordado como símbolo del diálogo democrático por encima de la polarización extrema.',
    source: 'Archivo Congreso · Historia UCR',
  },
  {
    id: 'raul-alfonsin',
    name: 'Raúl Alfonsín',
    years: '1927–2009',
    peakYear: 1985,
    era: 'siglo20',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1983-1989',
    role: 'Presidente (1983–1989) · Padre de la democracia moderna',
    photoUrl: '/avatars/raul-alfonsin.jpg',
    summary:
      'Encabezó el retorno democrático tras la dictadura, creó la CONADEP, impulsó el histórico Juicio a las Juntas (1985), la Ley de Divorcio y el Tratado de Paz con Chile. En lo económico, tras el Plan Austral, su mandato terminó golpeado por la crisis de deuda e hiperinflación de 1989.',
    legacyToday:
      'Referencia institucional de la democracia argentina, los derechos humanos y el respeto a la Constitución.',
    source: 'Archivo CONADEP / CSJN · INDEC · Banco Mundial',
  },
  {
    id: 'mohamed-ali-seineldin',
    name: 'Mohamed Alí Seineldín',
    years: '1933–2009',
    peakYear: 1990,
    era: 'siglo20',
    roleType: 'militar',
    role: 'Coronel · Veterano de Malvinas y líder carapintada',
    photoUrl: '/avatars/mohamed-ali-seineldin.jpg',
    summary:
      'Militar nacionalista católico con destacada participación en la Guerra de Malvinas (1982) que encabezó los levantamientos carapintadas de Villa Martelli (1988) y del 3 de diciembre de 1990 contra gobiernos democráticos. Fue condenado a prisión perpetua por el alzamiento de 1990 (14 muertos) e indultado por Duhalde en 2003.',
    legacyToday:
      'Su trayectoria condensa la tensión entre el nacionalismo militar pos-Malvinas y la subordinación definitiva de las Fuerzas Armadas al poder civil constitucional tras 1990.',
    source: 'Cámara Federal Porteña (1991) · Decreto de indulto 2003',
  },
  {
    id: 'carlos-menem',
    name: 'Carlos Menem',
    years: '1930–2021',
    peakYear: 1994,
    era: 'siglo20',
    roleType: 'politica',
    isPresident: true,
    gestionId: '1989-1999',
    role: 'Dos veces Presidente (1989–1999)',
    photoUrl: '/avatars/carlos-menem.jpg',
    summary:
      'Erradicó la hiperinflación con la Convertibilidad (1991), impulsó privatizaciones masivas, la Reforma Constitucional de 1994 y el Mercosur. Su segunda presidencia acumuló desempleo de dos dígitos, deuda externa y causas judiciales (sobresueldos, armas).',
    legacyToday:
      'Eje de referencia ineludible en los debates actuales sobre estabilización monetaria, privatizaciones y reformas de mercado.',
    source: 'INDEC · BCRA · CIJ · Secretaría de Finanzas',
  },
  {
    id: 'domingo-cavallo',
    name: 'Domingo Cavallo',
    years: '1946–presente',
    peakYear: 1995,
    era: 'siglo20',
    roleType: 'ideas',
    role: 'Economista · Ministro de Economía (1991–96 y 2001)',
    photoUrl: '/avatars/domingo-cavallo.jpg',
    summary:
      'Arquitecto de la Ley de Convertibilidad (1 a 1) que terminó con décadas de inflación crónica en 1991, y una década más tarde del Megacanje y el corralito bancario de diciembre de 2001 durante el colapso del propio régimen.',
    legacyToday:
      'Su figura sintetiza las luces y sombras de los planes de estabilización con tipo de cambio fijo en la memoria económica argentina.',
    source: 'BCRA · INDEC · Ley 23.928 · Decreto 1570/01',
  },
  {
    id: 'rene-favaloro',
    name: 'René Favaloro',
    years: '1923–2000',
    peakYear: 1998,
    era: 'siglo20',
    roleType: 'ideas',
    role: 'Cirujano cardiovascular y educador',
    photoUrl: '/avatars/rene-favaloro.jpg',
    summary:
      'Desarrolló el bypass aortocoronario en 1967, salvando millones de vidas en todo el mundo. Regresó a la Argentina para crear la Fundación Favaloro y denunció la corrupción y los retrasos de pagos del sistema de salud antes de su suicidio en julio de 2000.',
    legacyToday:
      'Emblema de la ciencia argentina, la salud pública y la ética profesional frente al desfinanciamiento del sistema sanitario.',
    source: 'Fundación Favaloro · CONICET / Academia Nacional de Medicina',
  },
  {
    id: 'nestor-kirchner',
    name: 'Néstor Kirchner',
    years: '1950–2010',
    peakYear: 2005,
    era: 'siglo20',
    roleType: 'politica',
    isPresident: true,
    gestionId: '2003-2007',
    role: 'Presidente de la Nación (2003–2007)',
    photoUrl: '/avatars/nestor-kirchner.jpg',
    summary:
      'Condujo la recuperación económica poscrisis de 2001 con superávits gemelos, crecimiento del ~8% anual, canje de deuda 2005, cancelación al FMI (2006) y reapertura de juicios por delitos de lesa humanidad. En enero de 2007 su gobierno intervino el INDEC.',
    legacyToday:
      'Fundador del kirchnerismo y referencia central del debate económico sobre tipo de cambio competitivo, superávits gemelos e intervención estatal.',
    source: 'INDEC · Banco Mundial · BCRA · Secretaría de Finanzas',
  },
  {
    id: 'jose-felix-uriburu',
    name: 'José Félix Uriburu',
    years: '1868–1932',
    peakYear: 1930,
    era: 'moderna',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1930-1932',
    role: 'Presidente de facto (1930–1932) · Golpe de 1930',
    photoUrl: '/avatars/jose-felix-uriburu.jpg',
    summary:
      'Encabezó el golpe militar del 6 de septiembre de 1930 que derrocó al presidente constitucional Hipólito Yrigoyen. Gobernó bajo estado de sitio, instauró la proscripción del radicalismo y dio inicio a medio siglo de quiebres constitucionales en la Argentina.',
    legacyToday:
      'Marcó el inicio del ciclo de golpes militares del siglo XX y la convalidación judicial de los gobiernos de facto mediante la acordada de la Corte de 1930.',
    source: 'Acordada CSJN 1930 · Archivo General de la Nación',
  },
  {
    id: 'edelmiro-farrell',
    name: 'Edelmiro Julián Farrell',
    years: '1887–1980',
    peakYear: 1944,
    era: 'moderna',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1943-1946',
    role: 'Presidente de facto (1944–1946) · Revolución del 43',
    photoUrl: '/avatars/edelmiro-farrell.jpg',
    summary:
      'Presidió el régimen militar surgido del golpe de junio de 1943 que puso fin a la Década Infame. Bajo su gestión, Juan Domingo Perón impulsó las reformas laborales desde la Secretaría de Trabajo y Previsión y se convocó a elecciones libres en febrero de 1946.',
    legacyToday:
      'Período bisagra en el que se consolidaron las bases sindicales y laborales que luego definirían al peronismo.',
    source: 'Archivo General de la Nación · Academia Nacional de la Historia',
  },
  {
    id: 'pedro-eugenio-aramburu',
    name: 'Pedro Eugenio Aramburu',
    years: '1903–1970',
    peakYear: 1956,
    era: 'siglo20',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1955-1958',
    role: 'Presidente de facto (1955–1958) · Rev. Libertadora',
    photoUrl: '/avatars/pedro-eugenio-aramburu.jpg',
    summary:
      'Condujo la llamada «Revolución Libertadora» tras el derrocamiento de Perón: prohibió al peronismo (Decreto 4161), derogó la Constitución de 1949, ordenó los fusilamientos de 1956 e incorporó a la Argentina al FMI y al Banco Mundial. Fue secuestrado y asesinado por Montoneros en 1970.',
    legacyToday:
      'Inauguró 18 años de proscripción electoral del peronismo y profundizó la polarización política y violencia de las décadas siguientes.',
    source: 'Decreto-Ley 4161/56 · Archivo General de la Nación · FMI',
  },
  {
    id: 'juan-carlos-ongania',
    name: 'Juan Carlos Onganía',
    years: '1914–1995',
    peakYear: 1968,
    era: 'siglo20',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1966-1973',
    role: 'Presidente de facto (1966–1970) · Rev. Argentina',
    photoUrl: '/avatars/juan-carlos-ongania.jpg',
    summary:
      'Asumió tras el golpe de 1966 contra Arturo Illia, disolvió el Congreso y los partidos políticos e intervino las universidades nacionales («Noche de los Bastones Largos», que provocó una fuga masiva de científicos). Aunque el Plan Krieger Vasena bajó inicialmente la inflación, su régimen autoritario colapsó tras el Cordobazo (1969).',
    legacyToday:
      'Símbolo de la censura, la intervención universitaria y la fractura social que aceleró la conflictividad política de los años 70.',
    source: 'Archivo Histórico UBA · INDEC · Academia Nacional de la Historia',
  },
  {
    id: 'alejandro-agustin-lanusse',
    name: 'Alejandro Agustín Lanusse',
    years: '1918–1996',
    peakYear: 1972,
    era: 'siglo20',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1966-1973',
    role: 'Presidente de facto (1971–1973) · Rev. Argentina',
    photoUrl: '/avatars/alejandro-agustin-lanusse.jpg',
    summary:
      'Último presidente de facto de la «Revolución Argentina». Impulsó el Gran Acuerdo Nacional y habilitó las elecciones libres de marzo de 1973 que pusieron fin a 18 años de proscripción peronista, aunque su mandato quedó marcado por la Masacre de Trelew (agosto de 1972).',
    legacyToday:
      'Protagonista de la salida electoral de 1973 y testigo clave luego en el Juicio a las Juntas de 1985.',
    source: 'Archivo General de la Nación · Fallo Masacre de Trelew',
  },
  {
    id: 'jorge-rafael-videla',
    name: 'Jorge Rafael Videla',
    years: '1925–2013',
    peakYear: 1978,
    era: 'siglo20',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1976-1983',
    role: 'Presidente de facto (1976–1981) · Última dictadura',
    photoUrl: '/avatars/jorge-rafael-videla.jpg',
    summary:
      'Encabezó la Junta Militar del golpe del 24 de marzo de 1976 y el plan sistemático de terrorismo de Estado (desapariciones forzadas, centros clandestinos y apropiación de bebés) probado por la CONADEP y la Justicia. En lo económico, la gestión de Martínez de Hoz desindustrializó el país y multiplicó casi ×6 la deuda externa. Condenado a reclusión perpetua por crímenes de lesa humanidad.',
    legacyToday:
      'El «Nunca Más» y el consenso democrático argentino se construyeron en repudio directo a los crímenes de lesa humanidad y el colapso económico de este período.',
    source: 'Informe CONADEP · Juicio a las Juntas (CSJN 1985) · BCRA',
  },
  {
    id: 'leopoldo-galtieri',
    name: 'Leopoldo Fortunato Galtieri',
    years: '1926–2003',
    peakYear: 1982,
    era: 'siglo20',
    roleType: 'militar',
    deFacto: true,
    gestionId: '1976-1983',
    role: 'Presidente de facto (1981–1982) · Guerra de Malvinas',
    photoUrl: '/avatars/leopoldo-galtieri.jpg',
    summary:
      'Asumió la presidencia de facto en diciembre de 1981 en medio de una crisis económica y social profunda. Ordenó el desembarco en las Islas Malvinas el 2 de abril de 1982 sin previsión diplomática ni logística frente al Reino Unido; la derrota (649 argentinos caídos) provocó su caída y el fin definitivo de la dictadura militar.',
    legacyToday:
      'La Guerra de Malvinas dejó una herida permanente y un reclamo soberano constitucional por vía pacífica, además de sellar el final de los golpes militares en Argentina.',
    source: 'Informe Rattenbach · Constitución Nacional (Disp. Transitoria 1ª)',
  },
];

export const HISTORICAL_FIGURES = [
  ...CURATED_HISTORICAL_FIGURES,
  ...GENERATED_HISTORICAL_FIGURES.filter(
    (g) => g && !CURATED_HISTORICAL_FIGURES.some((c) => c.id === g.id),
  ),
];
