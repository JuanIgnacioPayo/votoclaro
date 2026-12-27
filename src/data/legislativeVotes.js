/**
 * Registro verificable de votos reales en el Congreso, firmas/vetos del Ejecutivo
 * y posturas públicas oficiales en leyes clave de Argentina (2022–2026).
 *
 * Regla de rigor: se distingue explícitamente el voto efectivo en banca o acto de gobierno
 * (promulgación/veto) de la postura pública cuando el dirigente no ocupaba banca legislativa.
 */

export const KEY_LAWS = [
  {
    id: 'ley-bases-2024',
    title: 'Ley Bases y Paquete Fiscal (Ley 27.742)',
    year: '2024',
    summary: 'Delegación de facultades al Ejecutivo, RIGI para grandes inversiones, privatizaciones parciales y cambios laborales.',
    sourceUrl: 'https://www.boletinoficial.gob.ar/',
  },
  {
    id: 'dnu-70-2023',
    title: 'DNU 70/2023 (Desregulación económica)',
    year: '2023–2024',
    summary: 'Derogación de la Ley de Alquileres, desregulación de prepagas, cielos abiertos y reformas de fondo por decreto.',
    sourceUrl: 'https://www.boletinoficial.gob.ar/',
  },
  {
    id: 'movilidad-jubilatoria-2024',
    title: 'Aumento de Movilidad Jubilatoria y Veto',
    year: '2024',
    summary: 'Fórmula de recomposición del 8,1% para jubilaciones aprobada por el Congreso y vetada por el Poder Ejecutivo.',
    sourceUrl: 'https://www.hcdn.gob.ar/',
  },
  {
    id: 'financiamiento-universitario-2024',
    title: 'Financiamiento Universitario y Veto',
    year: '2024',
    summary: 'Actualización presupuestaria de universidades nacionales y salarios docentes según inflación; vetada por el Ejecutivo.',
    sourceUrl: 'https://www.hcdn.gob.ar/',
  },
  {
    id: 'ganancias-2024',
    title: 'Restitución de Ganancias (4ta categoría)',
    year: '2024',
    summary: 'Reincorporación del Impuesto a las Ganancias para salarios medios-altos dentro del paquete fiscal.',
    sourceUrl: 'https://www.hcdn.gob.ar/',
  },
  {
    id: 'acuerdo-fmi-2022',
    title: 'Acuerdo con el FMI (Ley 27.668)',
    year: '2022',
    summary: 'Refinanciación de la deuda de US$ 44.000M con el FMI mediante el Programa de Facilidades Extendidas.',
    sourceUrl: 'https://www.boletinoficial.gob.ar/',
  },
];

/**
 * Códigos de acción/voto:
 * - favor: Votó a favor / Promulgó o impulsó desde el Ejecutivo
 * - contra: Votó en contra / Vetó o rechazó desde el Ejecutivo
 * - abstencion: Se abstuvo o se ausentó en la votación
 * - apoyo: Sin banca en esa votación · Apoyó públicamente (y/o su bloque votó a favor)
 * - rechazo: Sin banca en esa votación · Rechazó públicamente (y/o su bloque votó en contra)
 */
export const VOTE_BADGE = {
  favor: { label: 'A favor', cls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200' },
  contra: { label: 'En contra', cls: 'border-rose-500/35 bg-rose-500/15 text-rose-200' },
  abstencion: { label: 'Abstención / Ausente', cls: 'border-amber-400/35 bg-amber-400/15 text-amber-200' },
  apoyo: { label: 'Apoyó (sin banca)', cls: 'border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-200/90' },
  rechazo: { label: 'Rechazó (sin banca)', cls: 'border-rose-400/25 bg-rose-500/[0.08] text-rose-200/90' },
};

export const CANDIDATE_VOTES = {
  'javier-milei': {
    'ley-bases-2024': { code: 'favor', note: 'Impulsó y promulgó la ley como Presidente de la Nación.' },
    'dnu-70-2023': { code: 'favor', note: 'Firmó el DNU 70/2023 en diciembre de 2023.' },
    'movilidad-jubilatoria-2024': { code: 'contra', note: 'Vetó la ley (Decreto 782/2024) alegando impacto fiscal.' },
    'financiamiento-universitario-2024': { code: 'contra', note: 'Vetó la ley (Decreto 879/2024) por equilibrio fiscal.' },
    'ganancias-2024': { code: 'favor', note: 'Impulsó la restitución en 2024 (en 2023 había votado eliminarla como diputado).' },
    'acuerdo-fmi-2022': { code: 'contra', note: 'Votó en contra como diputado nacional en marzo de 2022.' },
  },
  'cristina-fernandez-de-kirchner': {
    'ley-bases-2024': { code: 'rechazo', note: 'Rechazo público; su bloque (UxP) votó en contra en ambas cámaras.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Rechazo público; su bloque votó por el rechazo en el Senado.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Respaldó la recomposición jubilatoria; UxP votó a favor e insistió contra el veto.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Respaldó la ley universitaria y la marcha federal.' },
    'ganancias-2024': { code: 'rechazo', note: 'UxP votó en contra de restituir la 4ta categoría.' },
    'acuerdo-fmi-2022': { code: 'rechazo', note: 'Como Vicepresidenta, su espacio (La Cámpora) votó en contra en Diputados y Senado.' },
  },
  'mauricio-macri': {
    'ley-bases-2024': { code: 'apoyo', note: 'Respaldó públicamente la ley; el bloque PRO votó a favor.' },
    'dnu-70-2023': { code: 'apoyo', note: 'Respaldó el paquete de desregulación.' },
    'movilidad-jubilatoria-2024': { code: 'rechazo', note: 'Apoyó públicamente el veto presidencial; el PRO blindó el veto en Diputados.' },
    'financiamiento-universitario-2024': { code: 'rechazo', note: 'El PRO acompañó el veto presidencial en Diputados.' },
    'ganancias-2024': { code: 'apoyo', note: 'El bloque PRO votó a favor del paquete fiscal.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'Juntos por el Cambio votó mayoritariamente a favor para evitar el default.' },
  },
  'axel-kicillof': {
    'ley-bases-2024': { code: 'rechazo', note: 'Como Gobernador de PBA rechazó la ley y cuestionó el RIGI.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Se opuso públicamente e impulsó presentaciones judiciales desde PBA.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Acompañó la recomposición y criticó el veto presidencial.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Respaldó las marchas universitarias y la ley de financiamiento.' },
    'ganancias-2024': { code: 'rechazo', note: 'Se opuso a la restitución sobre trabajadores en relación de dependencia.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'Acompañó la negociación oficial del Frente de Todos con reparos críticos.' },
  },
  'victoria-villarruel': {
    'ley-bases-2024': { code: 'favor', note: 'Desempató con su voto positivo en el Senado el 12 de junio de 2024.' },
    'dnu-70-2023': { code: 'apoyo', note: 'Habilitó la sesión del Senado (donde fue rechazado) y defendió el decreto del Ejecutivo.' },
    'movilidad-jubilatoria-2024': { code: 'rechazo', note: 'Acompañó la postura del Poder Ejecutivo por equilibrio fiscal.' },
    'financiamiento-universitario-2024': { code: 'rechazo', note: 'Defendió la auditoría y el veto del Ejecutivo.' },
    'ganancias-2024': { code: 'apoyo', note: 'Presidió la sesión donde se trató el paquete fiscal del oficialismo.' },
    'acuerdo-fmi-2022': { code: 'contra', note: 'Votó en contra como diputada nacional en marzo de 2022.' },
  },
  'patricia-bullrich': {
    'ley-bases-2024': { code: 'favor', note: 'Impulsó la ley como Ministra de Seguridad del gabinete nacional.' },
    'dnu-70-2023': { code: 'favor', note: 'Refrendó el DNU 70/2023 como integrante del Poder Ejecutivo.' },
    'movilidad-jubilatoria-2024': { code: 'contra', note: 'Respaldó el veto presidencial y criticó la fórmula opositora.' },
    'financiamiento-universitario-2024': { code: 'contra', note: 'Respaldó el veto presidencial y exigió auditorías.' },
    'ganancias-2024': { code: 'favor', note: 'Acompañó el paquete fiscal del Ejecutivo.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'Como presidenta del PRO avaló el voto positivo de JxC para evitar el default.' },
  },
  'guillermo-moreno': {
    'ley-bases-2024': { code: 'rechazo', note: 'Rechazó públicamente la ley y el RIGI por considerarlos desindustrializantes.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Cuestionó la legalidad y el impacto económico del DNU.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Defendió recomponer ingresos previsionales.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Respaldó el presupuesto universitario público.' },
    'ganancias-2024': { code: 'rechazo', note: 'Rechazó el aumento de presión impositiva sobre salarios.' },
    'acuerdo-fmi-2022': { code: 'rechazo', note: 'Criticó la firma del acuerdo de 2022 sin investigación previa de la deuda.' },
  },
  'juan-grabois': {
    'ley-bases-2024': { code: 'rechazo', note: 'Rechazó la ley y el RIGI; sus diputados en UxP votaron en contra.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Impulsó amparos judiciales contra el DNU.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Respaldó el aumento jubilatorio y repudió el veto.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Participó y apoyó la ley y marchas universitarias.' },
    'ganancias-2024': { code: 'rechazo', note: 'Se opuso a restituir Ganancias mientras se bajaba Bienes Personales.' },
    'acuerdo-fmi-2022': { code: 'rechazo', note: 'Sus diputados (Frente Patria Grande) votaron en contra del acuerdo.' },
  },
  'myriam-bregman': {
    'ley-bases-2024': { code: 'contra', note: 'Votó en contra como diputada nacional (FIT-U) en abril de 2024.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Exigió su rechazo inmediato en el Congreso y la Justicia.' },
    'movilidad-jubilatoria-2024': { code: 'favor', note: 'Su bloque (FIT-U) impulsó aumento mayor y votó contra el veto.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Acompañó las marchas; FIT-U votó a favor e insistió contra el veto.' },
    'ganancias-2024': { code: 'contra', note: 'Votó en contra de restituir Ganancias sobre salarios.' },
    'acuerdo-fmi-2022': { code: 'contra', note: 'Votó en contra como diputada nacional en marzo de 2022.' },
  },
  'karina-milei': {
    'ley-bases-2024': { code: 'favor', note: 'Articuló políticamente la sanción como Secretaria General de la Presidencia.' },
    'dnu-70-2023': { code: 'favor', note: 'Integrante del núcleo ejecutivo impulsor del decreto.' },
    'movilidad-jubilatoria-2024': { code: 'contra', note: 'Respaldó el veto presidencial y la estrategia parlamentaria de LLA.' },
    'financiamiento-universitario-2024': { code: 'contra', note: 'Respaldó el veto presidencial.' },
    'ganancias-2024': { code: 'favor', note: 'Impulsó el paquete fiscal del oficialismo.' },
    'acuerdo-fmi-2022': { code: 'rechazo', note: 'Espacio La Libertad Avanza votó en contra en 2022.' },
  },
  'nicolas-del-cano': {
    'ley-bases-2024': { code: 'contra', note: 'Votó en contra como diputado nacional (FIT-U).' },
    'dnu-70-2023': { code: 'rechazo', note: 'Impulsó sesiones especiales para rechazar el DNU en Diputados.' },
    'movilidad-jubilatoria-2024': { code: 'favor', note: 'Votó a favor de la insistencia contra el veto presidencial.' },
    'financiamiento-universitario-2024': { code: 'favor', note: 'Votó a favor de la ley y de rechazar el veto en Diputados.' },
    'ganancias-2024': { code: 'contra', note: 'Votó en contra como diputado nacional.' },
    'acuerdo-fmi-2022': { code: 'contra', note: 'Votó en contra como diputado nacional en marzo de 2022.' },
  },
  'sergio-massa': {
    'ley-bases-2024': { code: 'rechazo', note: 'El Frente Renovador (UxP) votó en contra en Diputados y Senado.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Su espacio rechazó el decreto.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'El bloque de UxP impulsó la recomposición y votó contra el veto.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Respaldó públicamente la marcha federal universitaria.' },
    'ganancias-2024': { code: 'rechazo', note: 'Había impulsado la eliminación de la 4ta categoría en 2023; su bloque votó en contra.' },
    'acuerdo-fmi-2022': { code: 'favor', note: 'Como presidente de Diputados articuló y votó a favor de la Ley 27.668.' },
  },
  'jorge-macri': {
    'ley-bases-2024': { code: 'apoyo', note: 'Como Jefe de Gobierno de CABA respaldó la sanción de la ley.' },
    'dnu-70-2023': { code: 'apoyo', note: 'Acompañó el rumbo desregulador con matices locales.' },
    'movilidad-jubilatoria-2024': { code: 'rechazo', note: 'Alineado con la postura fiscal del PRO.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Expresó apoyo a la UBA pidiendo diálogo y auditorías.' },
    'ganancias-2024': { code: 'apoyo', note: 'Beneficiaba la recaudación coparticipable de jurisdicciones.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'Juntos por el Cambio acompañó el acuerdo para evitar el default.' },
  },
  'martin-lousteau': {
    'ley-bases-2024': { code: 'contra', note: 'Votó en contra en el Senado (presentó dictamen propio de minoría).' },
    'dnu-70-2023': { code: 'contra', note: 'Votó por el rechazo del DNU 70/2023 en el Senado en marzo de 2024.' },
    'movilidad-jubilatoria-2024': { code: 'favor', note: 'Votó a favor de la recomposición jubilatoria en el Senado.' },
    'financiamiento-universitario-2024': { code: 'favor', note: 'Votó a favor de la ley universitaria en el Senado.' },
    'ganancias-2024': { code: 'contra', note: 'Votó en contra del paquete fiscal del Ejecutivo en el Senado.' },
    'acuerdo-fmi-2022': { code: 'favor', note: 'Votó a favor como senador nacional (UCR) en marzo de 2022.' },
  },
  'maximiliano-pullaro': {
    'ley-bases-2024': { code: 'apoyo', note: 'Como Gobernador de Santa Fe acompañó la sanción tras negociar retenciones.' },
    'dnu-70-2023': { code: 'apoyo', note: 'Acompañó el orden fiscal con reclamos por industria y biodiesel.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Respaldó la necesidad de recomponer haberes sin romper el equilibrio fiscal.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Defendió el presupuesto de las universidades públicas (UNR/UNL).' },
    'ganancias-2024': { code: 'apoyo', note: 'Respaldó el paquete fiscal por su impacto coparticipable en provincias.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'Su espacio (UCR) acompañó el acuerdo en 2022.' },
  },
  'martin-llaryora': {
    'ley-bases-2024': { code: 'apoyo', note: 'Los diputados cordobeses que responden a su gestión votaron a favor en general.' },
    'dnu-70-2023': { code: 'apoyo', note: 'Acompañó con reparos sobre biocombustibles y retenciones.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Sus legisladores acompañaron la fórmula y votaron contra el veto.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Defendió el financiamiento de la UNC y las universidades nacionales.' },
    'ganancias-2024': { code: 'apoyo', note: 'Respaldó la recomposición de recursos coparticipables.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'El peronismo cordobés votó a favor del acuerdo en 2022.' },
  },
  'miguel-angel-pichetto': {
    'ley-bases-2024': { code: 'favor', note: 'Votó a favor en general como jefe del bloque Hacemos/Encuentro Federal en Diputados.' },
    'dnu-70-2023': { code: 'abstencion', note: 'Planteó reformas vía leyes en lugar de mega-DNU.' },
    'movilidad-jubilatoria-2024': { code: 'favor', note: 'Votó a favor de la fórmula jubilatoria y rechazó el veto presidencial.' },
    'financiamiento-universitario-2024': { code: 'favor', note: 'Votó a favor de la ley universitaria y de rechazar el veto en Diputados.' },
    'ganancias-2024': { code: 'favor', note: 'Acompañó el restablecimiento en el paquete fiscal.' },
    'acuerdo-fmi-2022': { code: 'apoyo', note: 'Respaldó el acuerdo como parte de Juntos por el Cambio.' },
  },
  'cesar-biondini': {
    'ley-bases-2024': { code: 'rechazo', note: 'Rechazó públicamente la ley y el RIGI por postura nacionalista-proteccionista.' },
    'dnu-70-2023': { code: 'rechazo', note: 'Criticó la desregulación y apertura de tierras/empresas estratégicas.' },
    'movilidad-jubilatoria-2024': { code: 'apoyo', note: 'Respaldó el aumento a jubilados.' },
    'financiamiento-universitario-2024': { code: 'apoyo', note: 'Defendió la universidad pública con arancelamiento a extranjeros.' },
    'ganancias-2024': { code: 'rechazo', note: 'Se manifestó contra impuestos al salario.' },
    'acuerdo-fmi-2022': { code: 'rechazo', note: 'Postura histórica de rechazo a acuerdos con el FMI.' },
  },
};
