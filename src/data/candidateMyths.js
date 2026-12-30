import { GENERATED_CANDIDATE_MYTHS } from './candidateMyths.generated.js';

/**
 * Mitos y realidades verificables sobre cada dirigente («Qué se dice de X»).
 * Regla editorial estricta (AGENTS.md): cada ítem debe tener fuente verificable
 * y respetar el principio constitucional de inocencia cuando una causa no tiene sentencia firme.
 */

export const MYTH_CATEGORIES = [
  {
    id: 'verdad',
    label: 'Demostrado que es verdad',
    shortLabel: 'Verdad',
    description: 'Hechos, votaciones, medidas oficiales o fallos judiciales firmes con respaldo documental.',
  },
  {
    id: 'no_demostrado',
    label: 'No demostrado / En trámite',
    shortLabel: 'No demostrado',
    description: 'Acusaciones o rumores sin prueba concluyente, hechos opacos sin confirmación oficial o causas sin sentencia firme.',
  },
  {
    id: 'media_verdad',
    label: 'Media verdad / Fuera de contexto',
    shortLabel: 'Media verdad',
    description: 'Afirmaciones basadas en un hecho real pero incompletas, exageradas o descontextualizadas.',
  },
  {
    id: 'mentira',
    label: 'Demostrado que es mentira',
    shortLabel: 'Mentira',
    description: 'Versiones virales, citas apócrifas o acusaciones refutadas por registros públicos o desmentidas verificadas.',
  },
];

const CURATED_CANDIDATE_MYTHS = {
  'javier-milei': [
    {
      id: 'milei-verdad-superavit-caja',
      category: 'verdad',
      claim: 'Logró superávit fiscal financiero base caja en 2024 y redujo la inflación anual en pesos de 211% a 31,5%.',
      explanation: 'Los datos del Ministerio de Economía, OPC e INDEC confirman el primer superávit financiero base caja desde 2008 (+0,3% del PBI en 2024) y la desaceleración del IPC anual al 31,5% en 2025, aunque con fuerte costo en actividad, salarios y empleo formal.',
      source: 'INDEC · Ministerio de Economía · OPC (2024–2025)',
    },
    {
      id: 'milei-no-demostrado-oro-londres',
      category: 'no_demostrado',
      claim: '«Se llevó el oro del Banco Central a Inglaterra y luego la disputa por Malvinas lo dejó expuesto a represalias o embargo británico.»',
      explanation: 'Lo verificado: la AGN confirmó en noviembre de 2026 que en 2024 el BCRA envió 1.000 lingotes a Londres (115 refundidos) y señaló falta de procedimiento formal, conversión a «oro no asignado» y pérdidas en derivados de cobertura en 2025; además, tras las sanciones argentinas a petroleras en Malvinas (yacimiento Sea Lion), The Telegraph reveló a fines de 2026 que el Reino Unido evaluaba represalias sobre activos argentinos. Postura opositora: juristas y legisladores (que ampliaron una denuncia penal) advierten que esas operaciones y la tensión diplomática abren «rendijas jurídicas» de embargo como en el precedente de Venezuela. Postura oficial: el BCRA sostiene que la posición global en oro cerró con ganancia patrimonial, que los derivados son seguros habituales y que las reservas tienen inmunidad soberana. Lo NO demostrado: no existe embargo ni confiscación efectiva, ni prueba de una maniobra intencional para entregar o perder el oro.',
      source: 'Informe AGN (nov. 2026) · Comunicados BCRA · The Telegraph · Infobae · La Nación · Perfil',
    },
    {
      id: 'milei-media-verdad-ajuste-casta',
      category: 'media_verdad',
      claim: '«El ajuste fiscal recayó exclusivamente sobre la casta política.»',
      explanation: 'Hubo recortes en ministerios, pauta oficial y cargos políticos, pero los informes de la Oficina de Presupuesto del Congreso (OPC) y el IARAF muestran que la mayor parte del ahorro fiscal provino de jubilaciones, obra pública, transferencias a provincias y subsidios económicos.',
      source: 'OPC · IARAF · Presupuesto Abierto (2024–2025)',
    },
    {
      id: 'milei-mentira-pareja-hermana',
      category: 'mentira',
      claim: '«Está en pareja sentimental con su hermana Karina Milei.»',
      explanation: 'Es un rumor viral de redes sociales sin ninguna evidencia fáctica, desmentido públicamente en reiteradas oportunidades. Milei mantuvo relaciones sentimentales públicas confirmadas con Fátima Flórez (2023–2024) y Amalia «Yuyito» González (2024–2025).',
      source: 'Registros periodísticos públicos y declaraciones oficiales',
    },
  ],

  'guillermo-moreno': [
    {
      id: 'moreno-verdad-condenas-firmes',
      category: 'verdad',
      claim: 'Tiene condenas penales firmes por la asamblea de Papel Prensa («¿casco o guantes?») y por el cotillón anti-Clarín.',
      explanation: 'La Justicia dictó y dejó firmes condenas de prisión en suspenso e inhabilitación por amenazas coactivas en la asamblea de Papel Prensa (2010) y por peculado/incitación a la violencia colectiva en el reparto de cotillón contra el Grupo Clarín con fondos públicos.',
      source: 'CSJN · Cámara Federal de Casación Penal · CIJ',
    },
    {
      id: 'moreno-no-demostrado-condena-firme-indec',
      category: 'no_demostrado',
      claim: '«Está condenado en forma firme por haber manipulado los datos del INDEC.»',
      explanation: 'Aunque la intervención y subestimación del IPC del INDEC entre 2007 y 2015 está ampliamente documentada (incluso con moción de censura del FMI en 2013), en la causa penal específica por el INDEC Moreno recibió una condena en primera instancia (2024) por abuso de autoridad y destrucción de registros que fue apelada y NO cuenta con sentencia firme de la Corte Suprema.',
      source: 'TOF N° 2 · FMI (2013) · Registros judiciales CIJ',
    },
    {
      id: 'moreno-media-verdad-superavits-gemelos',
      category: 'media_verdad',
      claim: '«Durante toda su gestión en Comercio Interior hubo superávits gemelos y estabilidad.»',
      explanation: 'Entre 2006 y 2008 Argentina sostuvo superávit fiscal y comercial con fuerte crecimiento, pero a partir de 2009 el superávit fiscal se perdió (hecho que el propio Moreno admitió), aumentaron las trabas a importaciones y la inflación real superó el 25% anual según institutos provinciales.',
      source: 'OPC · BCRA · IPC San Luis / CABA',
    },
    {
      id: 'moreno-mentira-inabilitado-hablar',
      category: 'mentira',
      claim: '«Nunca fue absuelto en ninguna causa judicial y todas sus causas tienen cárcel efectiva.»',
      explanation: 'Sus condenas firmes fueron de prisión en suspenso (no efectiva) y obtuvo absoluciones o prescripciones en otros expedientes (como la causa por las multas a consultoras privadas que medían inflación, donde resultó absuelto por Casación).',
      source: 'Cámara Federal de Casación Penal · CIJ',
    },
  ],

  'mauricio-macri': [
    {
      id: 'macri-verdad-prestamo-fmi-2018',
      category: 'verdad',
      claim: 'Tomó el préstamo Stand-By más grande en la historia del FMI (US$ 44.000M desembolsados) sin pasar por el Congreso.',
      explanation: 'En junio de 2018 su gobierno firmó el acuerdo Stand-By con el FMI por decreto sin ley del Congreso. La propia evaluación ex-post del FMI (diciembre 2021) confirmó que el programa no logró frenar la salida de capitales ni restaurar la confianza.',
      source: 'FMI (Ex-Post Evaluation 2021) · BCRA · Boletín Oficial',
    },
    {
      id: 'macri-no-demostrado-espionaje-afi',
      category: 'no_demostrado',
      claim: '«Ordenó personalmente una red de espionaje ilegal desde la AFI contra opositores, periodistas y dirigentes propios.»',
      explanation: 'Existen causas judiciales con exautoridades de la AFI procesadas (Gustavo Arribas y Silvia Majdalani en la causa «Super Mario Bros», en trámite), pero respecto de Mauricio Macri personalmente no existe condena firme ni procesamiento firme que pruebe una orden directa suya.',
      source: 'Cámara Federal Porteña · Cámara Federal de Casación Penal',
    },
    {
      id: 'macri-media-verdad-ara-san-juan',
      category: 'media_verdad',
      claim: '«Fue procesado por espiar a los familiares del submarino ARA San Juan.»',
      explanation: 'Es cierto que en 2021 fue procesado en primera instancia en Dolores, pero omitir el desenlace desinforma: en 2022 la Cámara Federal porteña revocó el procesamiento y lo sobreseyó, fallo confirmado posteriormente por la Cámara de Casación.',
      source: 'Cámara Federal (2022) · Cámara de Casación Penal',
    },
    {
      id: 'macri-mentira-condena-escuchas',
      category: 'mentira',
      claim: '«Fue condenado por escuchas ilegales cuando era Jefe de Gobierno porteño.»',
      explanation: 'Falso: fue procesado en 2010 en la causa de las escuchas de la Policía Metropolitana, pero en diciembre de 2015 fue sobreseído definitivamente por la Justicia federal por falta de pruebas en su contra.',
      source: 'Juzgado Federal N° 7 · CIJ (diciembre 2015)',
    },
  ],

  'cristina-fernandez-de-kirchner': [
    {
      id: 'cfk-verdad-auh-indec',
      category: 'verdad',
      claim: 'Creó la Asignación Universal por Hijo (AUH) en 2009 y sostuvo durante sus dos mandatos el INDEC intervenido.',
      explanation: 'Ambas afirmaciones están documentadas oficialmente: el Decreto 1602/09 creó la AUH ampliando la protección social infantil, y entre 2007 y 2015 el INDEC publicó cifras de inflación y pobreza subestimadas que motivaron la moción de censura del FMI en 2013.',
      source: 'Boletín Oficial (Dto. 1602/09) · ANSES · FMI (2013)',
    },
    {
      id: 'cfk-no-demostrado-hotesur-memorandum',
      category: 'no_demostrado',
      claim: '«Tiene condena firme por lavado de dinero en Hotesur-Los Sauces y por encubrimiento en el Memorándum con Irán.»',
      explanation: 'En ambos expedientes fue sobreseída inicialmente por el TOF y luego la Cámara de Casación revocó esos sobreseimientos ordenando realizar los juicios orales. Ninguna de esas dos causas tiene condena firme.',
      source: 'Cámara Federal de Casación Penal · CSJN · CIJ',
    },
    {
      id: 'cfk-media-verdad-desendeudamiento',
      category: 'media_verdad',
      claim: '«Desendeudó completamente al país durante sus dos mandatos.»',
      explanation: 'Redujo fuertemente la deuda en moneda extranjera con acreedores privados y organismos respecto del PBI (deuda neta ~22% PBI en 2015), pero aumentó la deuda intrasector público (letras intransferibles al BCRA y préstamos del FGS de ANSES) y dejó abierto el litigio con fondos buitre y la expropiación de YPF.',
      source: 'Secretaría de Finanzas · BCRA · OPC',
    },
    {
      id: 'cfk-mentira-sin-juicios',
      category: 'mentira',
      claim: '«Fue absuelta en todas las causas de obra pública de Santa Cruz.»',
      explanation: 'Falso: en la causa «Vialidad» (obras viales en Santa Cruz) fue condenada en diciembre de 2022 por el TOF N° 2 a 6 años de prisión e inhabilitación perpetua por administración fraudulenta, sentencia confirmada por la Cámara Federal de Casación Penal en noviembre de 2024.',
      source: 'TOF N° 2 (2022) · Cámara Federal de Casación Penal (2024)',
    },
  ],

  'axel-kicillof': [
    {
      id: 'kicillof-verdad-expropiacion-ypf',
      category: 'verdad',
      claim: 'Fue el principal arquitecto político y técnico de la expropiación del 51% de YPF en 2012.',
      explanation: 'Como viceministro de Economía defendió la Ley 26.741 en el Congreso y lideró la negociación de la indemnización con Repsol (US$ 5.000M en bonos). La omisión de la OPA estatutaria derivó luego en el juicio del fondo Burford en Nueva York con fallo adverso de primera instancia por ~US$ 16.100M (en apelación).',
      source: 'Ley 26.741 · HCDN · Corte del Distrito Sur de Nueva York',
    },
    {
      id: 'kicillof-no-demostrado-condena-ypf',
      category: 'no_demostrado',
      claim: '«Está condenado penalmente en Argentina por la expropiación de YPF o el acuerdo con el Club de París.»',
      explanation: 'Existen denuncias penales y cuestionamientos políticos por el costo del litigio internacional, pero Kicillof no tiene condenas penales firmes ni sentencias judiciales en su contra por esos hechos.',
      source: 'Registros judiciales federales · CIJ',
    },
    {
      id: 'kicillof-media-verdad-deuda-pba',
      category: 'media_verdad',
      claim: '«Multiplicó la deuda de la Provincia de Buenos Aires.»',
      explanation: 'Según datos del Ministerio de Hacienda bonaerense y la Dirección Nacional de Asuntos Provinciales, la deuda pública de PBA medida en dólares se mantuvo en niveles similares o levemente inferiores en relación al producto bruto geográfico respecto de 2019 tras la reestructuración de 2021, aunque con fuerte presión fiscal provincial.',
      source: 'Ministerio de Economía PBA · DNAP (Nación)',
    },
    {
      id: 'kicillof-mentira-dolar-futuro',
      category: 'mentira',
      claim: '«Fue condenado por defraudación en la causa Dólar Futuro.»',
      explanation: 'Falso: fue procesado en 2016, pero en abril de 2021 la Cámara Federal de Casación Penal dictó su sobreseimiento definitivo por inexistencia de delito, decisión que quedó firme.',
      source: 'Cámara Federal de Casación Penal (abril 2021) · CIJ',
    },
  ],

  'patricia-bullrich': [
    {
      id: 'bullrich-verdad-recorte-13-2001',
      category: 'verdad',
      claim: 'Como ministra de Trabajo en 2001 firmó el recorte del 13% a salarios estatales y jubilaciones.',
      explanation: 'Hecho histórico verificado: integró el gabinete de Fernando de la Rúa cuando se aplicó la Ley de Déficit Cero (2001) que redujo un 13% haberes públicos y jubilaciones superiores a $500.',
      source: 'Boletín Oficial (2001) · Archivo histórico Congreso',
    },
    {
      id: 'bullrich-no-demostrado-protocolo-represion',
      category: 'no_demostrado',
      claim: '«Fue condenada judicialmente por inconstitucionalidad del protocolo antipiquetes.»',
      explanation: 'El protocolo recibió múltiples amparos y cuestionamientos de organismos de derechos humanos y jueces en casos puntuales, pero no existe un fallo firme de la Corte Suprema que condene penalmente a la ministra por su aplicación.',
      source: 'Ministerio de Seguridad · Resoluciones judiciales federales',
    },
    {
      id: 'bullrich-media-verdad-trayectoria-partidaria',
      category: 'media_verdad',
      claim: '«Pasó por todos los partidos políticos argentinos.»',
      explanation: 'Es cierto que tuvo un recorrido ideológico muy amplio (Juventud Peronista en los 70, PJ en los 90, Alianza/Unión por Todos, Coalición Cívica, PRO y La Libertad Avanza), aunque nunca integró la izquierda trotskista ni el kirchnerismo.',
      source: 'Archivo HCDN · Biografía parlamentaria oficial',
    },
  ],

  'victoria-villarruel': [
    {
      id: 'villarruel-verdad-celtyv',
      category: 'verdad',
      claim: 'Fundó y presidió la asociación CELTYV enfocada en víctimas de organizaciones guerrilleras de los años 70.',
      explanation: 'Dato verificado: fundó en 2006 el Centro de Estudios Legales sobre el Terrorismo y sus Víctimas (CELTYV) y publicó libros sobre esa agenda antes de ingresar a Diputados en 2021.',
      source: 'Registros públicos CELTYV · HCDN',
    },
    {
      id: 'villarruel-no-demostrado-ruptura-milei',
      category: 'no_demostrado',
      claim: '«Tiene un acuerdo formal con el peronismo para impulsar un juicio político contra Javier Milei.»',
      explanation: 'Aunque existen públicas y notorias diferencias políticas entre Villarruel y la Casa Rosada (dietas del Senado, visitas, agenda institucional), no existe ninguna prueba documental de una conspiración o acuerdo de juicio político.',
      source: 'Declaraciones públicas Senado de la Nación (2024–2025)',
    },
    {
      id: 'villarruel-mentira-cargo-dictadura',
      category: 'mentira',
      claim: '«Ocupó cargos públicos durante la última dictadura militar.»',
      explanation: 'Falso: Victoria Villarruel nació en abril de 1975, por lo que tenía entre 1 y 8 años durante la dictadura militar (1976–1983).',
      source: 'Registro biográfico oficial · Senado de la Nación',
    },
  ],

  'juan-grabois': [
    {
      id: 'grabois-verdad-fisu',
      category: 'verdad',
      claim: 'Impulsó la creación del Fondo de Integración Socio Urbana (FISU) para urbanización de barrios populares.',
      explanation: 'El FISU fue creado en el marco de la Ley de Barrios Populares (27.453, aprobada por unanimidad en 2018) y ejecutó obras de infraestructura básica en villas y asentamientos con financiamiento del Impuesto PAIS.',
      source: 'Ley 27.453 · RENABAP · Auditoría SIGEN',
    },
    {
      id: 'grabois-no-demostrado-manejo-fondos-fisu',
      category: 'no_demostrado',
      claim: '«Se quedó personalmente con fondos millonarios del FISU.»',
      explanation: 'El FISU fue objeto de auditorías y denuncias judiciales impulsadas en 2024 sobre ejecución y contrataciones de cooperativas (en trámite). Sin embargo, Grabois no ocupó cargos públicos en el fondo ni tiene condena ni procesamiento firme por desvío personal de fondos.',
      source: 'Auditorías SIGEN (2024) · Causas federales en trámite',
    },
    {
      id: 'grabois-mentira-cargo-ministro',
      category: 'mentira',
      claim: '«Fue ministro de Desarrollo Social durante el gobierno de Alberto Fernández.»',
      explanation: 'Falso: nunca ocupó cargos en el Poder Ejecutivo nacional (los ministros fueron Daniel Arroyo, Juan Zabaleta y Victoria Tolosa Paz), aunque referentes de su espacio sí integraron secretarías como la SISU.',
      source: 'Boletín Oficial · Decreto de designaciones 2019–2023',
    },
  ],
};

export function getCandidateMyths(politicianId) {
  const curated = CURATED_CANDIDATE_MYTHS[politicianId] || [];
  const generated = GENERATED_CANDIDATE_MYTHS[politicianId] || [];
  if (curated.length === 0) return generated;
  const seen = new Set(curated.map((m) => m.id));
  return [...curated, ...generated.filter((m) => m && !seen.has(m.id))];
}

export const ALL_CURATED_MYTHS = CURATED_CANDIDATE_MYTHS;
