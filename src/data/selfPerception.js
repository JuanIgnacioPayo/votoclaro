// Autodefinición ideológica explícita ("¿Cómo se autopercibe?") extraída de los cuadernos
// verificados de NotebookLM (903 fuentes).
// Regla editorial estricta: si un dirigente NO tiene una autodefinición explícita registrada
// en sus fuentes, NO se incluye aquí (hasSelfDefinition !== true) y la UI no muestra la sección.

export const FAMILY_STYLE = {
  Liberal: 'border-violet-400/35 bg-violet-500/12 text-violet-200',
  Peronismo: 'border-sky-400/35 bg-sky-500/12 text-sky-200',
  Kirchnerismo: 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200',
  Izquierda: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
  Radicalismo: 'border-red-400/35 bg-red-500/12 text-red-200',
  Centroderecha: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
  Nacionalismo: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
};

export const SELF_PERCEPTION = {
  'javier-milei': {
    hasSelfDefinition: true,
    label: 'Liberal libertario',
    family: 'Liberal',
    quote: 'Argentina tiene futuro, pero ese futuro existe si ese futuro es liberal.',
    trajectory:
      'Se define liberal libertario y antiestatista; como presidente aplicó ajuste fiscal y desregulación, aunque mantuvo el BCRA y la competencia de monedas sin dolarizar.',
  },
  'cristina-fernandez-de-kirchner': {
    hasSelfDefinition: true,
    label: 'Peronista · Nacional y popular',
    family: 'Peronismo',
    quote: 'Soy peronista de muy joven y todos los cargos que ocupé en mi vida fueron por el voto popular.',
    trajectory:
      'Presidió el país (2007–2015) y el PJ (2024–2026) reivindicando la justicia social, aunque en 2024 planteó revisar el "Estado presente" y fue condenada en la causa Vialidad.',
  },
  'axel-kicillof': {
    hasSelfDefinition: true,
    label: 'Peronista y keynesiano',
    family: 'Peronismo',
    quote: 'No soy marxista; soy peronista y keynesiano.',
    trajectory:
      'Se define peronista y keynesiano frente a críticos que lo tildan de marxista; fue ministro de Economía nacional y preside el PJ bonaerense.',
  },
  'guillermo-moreno': {
    hasSelfDefinition: true,
    label: 'Peronista doctrinario y nacionalista',
    family: 'Peronismo',
    quote: 'Yo soy católico, nacionalista y peronista.',
    trajectory:
      'Exsecretario de Comercio (2006–2013) y líder de Principios y Valores; reivindica la doctrina peronista clásica y marca ruptura frontal con el progresismo y Kicillof.',
  },
  'juan-grabois': {
    hasSelfDefinition: true,
    label: 'Nacional y popular (Argentina Humana)',
    family: 'Peronismo',
    quote: 'Abogado y militante por la justicia social. Dirigente de Argentina Humana.',
    trajectory:
      'De tradición peronista y vínculo con movimientos populares, criticó al kirchnerismo hasta 2018, fundó Patria Grande y hoy integra Fuerza Patria con eje en las 3T.',
  },
  'myriam-bregman': {
    hasSelfDefinition: true,
    label: 'Izquierda socialista y trotskista',
    family: 'Izquierda',
    quote: 'Este es un lugar difícil para los socialistas.',
    trajectory:
      'Dirigente del PTS-FITU y Pan y Rosas desde los años 90; fue legisladora y diputada nacional cumpliendo la rotación de bancas del Frente de Izquierda.',
  },
  'karina-milei': {
    hasSelfDefinition: true,
    label: 'Libertaria · Ideas de la libertad',
    family: 'Liberal',
    quote: 'Este es un espacio para los que defienden las ideas de la libertad sin cálculos ni especulaciones.',
    trajectory:
      'Afiliada al Partido Libertario (2019–2024) y presidenta de La Libertad Avanza, su armado político incorporó sectores del PRO y dirigentes de origen peronista.',
  },
  'sergio-massa': {
    hasSelfDefinition: true,
    label: 'Peronista de centro',
    family: 'Peronismo',
    quote: '',
    trajectory:
      'Se reivindica peronista de centro; inició en la UCeDé, rompió con el kirchnerismo en 2013 con el Frente Renovador y volvió en 2019 como presidente de Diputados y candidato en 2023.',
  },
  'miguel-angel-pichetto': {
    hasSelfDefinition: true,
    label: 'Peronismo republicano',
    family: 'Peronismo',
    quote: 'El peronismo, en sí mismo, es un movimiento nacional que contiene diversas expresiones.',
    trajectory:
      'Lideró 17 años el bloque del PJ en el Senado, fue candidato a vicepresidente de Macri en 2019, fundó Peronismo Republicano y promueve un frente nacional peronista.',
  },
  'cesar-biondini': {
    hasSelfDefinition: true,
    label: 'Nacionalista y provida',
    family: 'Nacionalismo',
    quote: 'Soy orgullosamente nacionalista, como mi padre. Soy nacionalista, orgulloso de mi tierra y sangre.',
    trajectory:
      'Se reivindica nacionalista y provida al frente del FPF, heredero del PNT disuelto por la Corte Suprema en 2009 por simbología nazi (0,21% en 2023 y 0,2% en 2025).',
  },
};
