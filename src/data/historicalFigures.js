import { GENERATED_HISTORICAL_FIGURES } from './historicalFigures.generated.js';

/**
 * Mapa de Personajes Históricos de la Argentina (figuras que moldearon el país actual,
 * para bien o para mal, complementando a los dirigentes contemporáneos y presidentes).
 * Archivo liviano y en expansión continua desde la VPS ($0).
 */

export const FIGURE_ERAS = [
  { id: 'independencia', label: 'Independencia y Organización (1810–1880)' },
  { id: 'moderna', label: 'Argentina Moderna (1880–1945)' },
  { id: 'siglo20', label: 'Siglo XX y Democracia (1945–2000)' },
];

export const FIGURE_ROLES = [
  { id: 'militar', label: 'Militar y Defensa' },
  { id: 'politica', label: 'Política e Instituciones' },
  { id: 'ideas', label: 'Economía, Ciencia e Ideas' },
];

const CURATED_HISTORICAL_FIGURES = [
  {
    id: 'jose-de-san-martin',
    name: 'José de San Martín',
    years: '1778–1850',
    era: 'independencia',
    roleType: 'militar',
    role: 'Libertador de Argentina, Chile y Perú',
    summary:
      'Padre de la Patria y estratega del Cruce de los Andes (1817). Su campaña continental aseguró la independencia sudamericana y dejó una ética republicana de austeridad y rechazo a intervenir con el ejército en guerras civiles internas.',
    legacyToday:
      'Figura transversal de consenso nacional en la Argentina actual; su renuncia al poder político en Guayaquil y su exilio voluntario siguen siendo referencia de liderazgo no personalista.',
    source: 'Archivo General de la Nación · Instituto Nacional Sanmartiniano',
    wiki: 'Jos%C3%A9_de_San_Mart%C3%ADn',
  },
  {
    id: 'guillermo-brown',
    name: 'Guillermo Brown',
    years: '1777–1857',
    era: 'independencia',
    roleType: 'militar',
    role: 'Almirante · Padre de la Armada Argentina',
    summary:
      'Marino irlandés nacionalizado que creó y comandó la primera escuadra naval argentina. Sus victorias en el Río de la Plata (1814) y en la Guerra del Brasil (Juncal, Los Pozos) aseguraron la soberanía fluvial y marítima del país naciente.',
    legacyToday:
      'Símbolo de soberanía marítima y defensa del Atlántico Sur; su figura trasciende grietas partidarias y da nombre a la doctrina naval argentina.',
    source: 'Archivo Histórico de la Armada · Academia Nacional de la Historia',
    wiki: 'Guillermo_Brown',
  },
  {
    id: 'manuel-belgrano',
    name: 'Manuel Belgrano',
    years: '1770–1820',
    era: 'independencia',
    roleType: 'ideas',
    role: 'Economista, abogado, creador de la Bandera y general',
    summary:
      'Impulsor temprano de la educación pública (incluyendo escuelas para mujeres), el desarrollo industrial y agrícola, y comandante del Ejército del Norte (Tucumán y Salta). Donó sus premios militares para fundar escuelas y murió en la pobreza.',
    legacyToday:
      'Referente histórico de la educación pública, el desarrollo productivo y la austeridad en la función pública.',
    source: 'Archivo General de la Nación · Instituto Nacional Belgraniano',
    wiki: 'Manuel_Belgrano',
  },
  {
    id: 'juan-manuel-de-rosas',
    name: 'Juan Manuel de Rosas',
    years: '1793–1877',
    era: 'independencia',
    roleType: 'politica',
    role: 'Gobernador de Buenos Aires · Confederación Argentina',
    summary:
      'Figura central y profundamente polarizante del siglo XIX. Defendió la soberanía fluvial frente a Francia y Gran Bretaña (Vuelta de Obligado, 1845) y consolidó el orden confederal, pero gobernó con la suma del poder público, censura y persecución política mediante la Mazorca.',
    legacyToday:
      'Origen del debate histórico entre federalismo nacionalista/revisionismo y tradición liberal constitucional que todavía atraviesa a la política argentina.',
    source: 'Academia Nacional de la Historia · Archivo Histórico PBA',
    wiki: 'Juan_Manuel_de_Rosas',
  },
  {
    id: 'juan-bautista-alberdi',
    name: 'Juan Bautista Alberdi',
    years: '1810–1884',
    era: 'independencia',
    roleType: 'ideas',
    role: 'Jurista y pensador · Autor de «Bases»',
    summary:
      'Inspirador intelectual de la Constitución Nacional de 1853 con su obra «Bases y puntos de partida para la organización política de la República Argentina». Promovió la inmigración europea, la libertad económica, los derechos civiles y la república federal.',
    legacyToday:
      'Citado activamente en el debate económico y constitucional contemporáneo por sectores liberales y republicanos, mientras sus críticos señalan el sesgo eurocéntrico de su época.',
    source: 'Biblioteca Nacional · Texto original Constitución de 1853',
    wiki: 'Juan_Bautista_Alberdi',
  },
  {
    id: 'enrique-mosconi',
    name: 'Enrique Mosconi',
    years: '1877–1940',
    era: 'moderna',
    roleType: 'ideas',
    role: 'Ingeniero y militar · Primer presidente de YPF',
    summary:
      'Dirigió Yacimientos Petrolíferos Fiscales (YPF) entre 1922 y 1930, convirtiéndola en la primera petrolera estatal integrada verticalmente del mundo. Construyó la destilería de La Plata y defendió el control nacional de los recursos estratégicos.',
    legacyToday:
      'Referencia clave cada vez que se discute el rol de YPF, Vaca Muerta, la soberanía energética y la participación estatal en sectores estratégicos.',
    source: 'Archivo Histórico YPF · Academia Nacional de la Historia',
    wiki: 'Enrique_Mosconi',
  },
  {
    id: 'eva-peron',
    name: 'Eva Duarte de Perón (Evita)',
    years: '1919–1952',
    era: 'siglo20',
    roleType: 'politica',
    role: 'Primera Dama · Impulsora del voto femenino',
    summary:
      'Figura determinante de la historia política argentina. Impulsó la sanción del sufragio femenino (Ley 13.010, 1947), fundó el Partido Peronista Femenino y canalizó asistencia social masiva a través de la Fundación Eva Perón, al tiempo que sus opositores cuestionaron el personalismo y la falta de control estatal sobre esos fondos.',
    legacyToday:
      'Símbolo central de la identidad peronista y de los derechos políticos de las mujeres; sigue despertando adhesión y rechazo intenso en la cultura política argentina.',
    source: 'Ley 13.010 (Boletín Oficial 1947) · Archivo General de la Nación',
    wiki: 'Eva_Per%C3%B3n',
  },
  {
    id: 'mohamed-ali-seineldin',
    name: 'Mohamed Alí Seineldín',
    years: '1933–2009',
    era: 'siglo20',
    roleType: 'militar',
    role: 'Coronel del Ejército · Veterano de Malvinas y líder carapintada',
    summary:
      'Militar nacionalista católico con destacada participación en la Guerra de Malvinas (1982) que encabezó los levantamientos carapintadas de Villa Martelli (1988) y del 3 de diciembre de 1990 contra los gobiernos democráticos de Alfonsín y Menem. Fue condenado a prisión perpetua por el alzamiento de 1990 (que dejó 14 muertos) e indultado por Duhalde en 2003.',
    legacyToday:
      'Su trayectoria condensa la tensión entre el nacionalismo militar pos-Malvinas y la subordinación definitiva de las Fuerzas Armadas al poder civil constitucional, consolidada tras la derrota del alzamiento de 1990.',
    source: 'Cámara Federal Porteña (fallo 1991) · Decreto de indulto 2003 · Archivo Histórico',
    wiki: 'Mohamed_Al%C3%AD_Seineld%C3%ADn',
  },
  {
    id: 'rene-favaloro',
    name: 'René Favaloro',
    years: '1923–2000',
    era: 'siglo20',
    roleType: 'ideas',
    role: 'Cirujano cardiovascular y educador',
    summary:
      'Desarrolló el bypass aortocoronario en 1967, salvando millones de vidas en todo el mundo. Regresó a la Argentina para crear la Fundación Favaloro y denunció la corrupción y los retrasos de pagos del sistema de salud estatal y obras sociales antes de su trágico suicidio en julio de 2000.',
    legacyToday:
      'Emblema de la ciencia argentina, la salud pública y la ética profesional frente al desfinanciamiento y las distorsiones del sistema sanitario.',
    source: 'Fundación Favaloro · Archivo CONICET / Academia Nacional de Medicina',
    wiki: 'Ren%C3%A9_Favaloro',
  },
];

export const HISTORICAL_FIGURES = [
  ...CURATED_HISTORICAL_FIGURES,
  ...GENERATED_HISTORICAL_FIGURES.filter(
    (g) => g && !CURATED_HISTORICAL_FIGURES.some((c) => c.id === g.id),
  ),
];
