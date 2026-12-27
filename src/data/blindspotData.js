/**
 * «Punto Ciego Argentino» (inspirado en Blindspot de Ground News, mejorado con dato oficial gratuito).
 *
 * Agrupa temas de alto impacto público donde un polo político/mediático concentra la cobertura
 * y el otro la omite o minimiza, contrastando siempre ambas miradas con el dato oficial verificable.
 */

export const BLINDSPOT_ITEMS = [
  {
    id: 'intereses-capitalizados-opc',
    blindspotSide: 'oficialismo', // 'oficialismo' | 'oposicion'
    category: 'Cuentas públicas',
    dateLabel: 'Diciembre 2026',
    title: 'Intereses capitalizados de Lecaps y Boncaps: la diferencia entre caja y devengado',
    coverage: { oposicion: 72, centro: 20, oficialismo: 8 },
    whatOneSideSays:
      'Los medios y economistas críticos destacan que al pasar deuda del BCRA a letras capitalizables del Tesoro, los intereses no figuran en el resultado base caja mensual pero sí suman billones de pesos al stock de deuda.',
    whatOtherSideOmits:
      'Los canales afines al Gobierno celebran el superávit financiero base caja sin mencionar el criterio base devengado del Manual GFSM 2014 del FMI ni los informes de la Oficina de Presupuesto del Congreso (OPC).',
    officialFact:
      'El superávit primario de caja (1,3%–1,4% del PBI) es real e histórico, pero según la OPC y el Manual GFSM 2014 del FMI, computar los intereses capitalizados en base devengada reduce o revierte el superávit financiero según el trimestre.',
    source: 'FMI (GFSM 2014) · Oficina de Presupuesto del Congreso (OPC) · Min. Economía',
  },
  {
    id: 'herencia-sira-reservas-2023',
    blindspotSide: 'oposicion',
    category: 'Herencia económica',
    dateLabel: 'Diciembre 2026',
    title: 'El punto de partida de dic. 2023: -US$ 11.200M en reservas netas y US$ 50.000M de deuda SIRA',
    coverage: { oposicion: 9, centro: 24, oficialismo: 67 },
    whatOneSideSays:
      'Los medios oficialistas subrayan que sin el ajuste fiscal y cambiario inicial la economía marchaba hacia una hiperinflación, con brecha cambiaria superior al 150% y reservas líquidas agotadas.',
    whatOtherSideOmits:
      'Buena parte del discurso opositor analiza el salto inflacionario de dic. 2023 y la caída de ingresos sin incluir en la ecuación el 160,9% interanual de nov. 2023 ni la deuda impaga con importadores acumulada vía SIRA.',
    officialFact:
      'Al 10 de diciembre de 2023, la inflación interanual ya era de 160,9% (INDEC), las reservas netas del BCRA eran negativas en ~-US$ 11.200M y el padrón oficial registró una deuda comercial de importadores cercana a US$ 42.000–50.000 millones.',
    source: 'INDEC · BCRA · FMI (2023–2024)',
  },
  {
    id: 'empleo-privado-pymes-sipa',
    blindspotSide: 'oficialismo',
    category: 'Trabajo y producción',
    dateLabel: 'Diciembre 2026',
    title: 'Caída de ~274.000 empleos privados registrados y cierre de empleadores PyME',
    coverage: { oposicion: 74, centro: 19, oficialismo: 7 },
    whatOneSideSays:
      'Los informes críticos ponen el foco en la contracción de industria, construcción y comercio, que explican la mayor parte del empleo formal urbano y acumulan cierres de micro y pequeñas empresas.',
    whatOtherSideOmits:
      'La cobertura favorable al Gobierno suele enfatizar el crecimiento del PBI agregado y los récords de Vaca Muerta y minería, sin desagregar el desempeño negativo de los sectores intensivos en mano de obra.',
    officialFact:
      'Los registros oficiales del SIPA y la SRT confirman una economía dual: crecen energía, minería y agro, mientras se perdieron alrededor de 274.000 puestos asalariados privados registrados y cayó el número total de empleadores.',
    source: 'SIPA (Secretaría de Trabajo) · SRT · INDEC (2024–2026)',
  },
  {
    id: 'desinflacion-superavit-energetico',
    blindspotSide: 'oposicion',
    category: 'Inflación y energía',
    dateLabel: 'Diciembre 2026',
    title: 'Baja del IPC anual del 211,4% (2023) al 31,5% (2025) y superávit energético récord',
    coverage: { oposicion: 11, centro: 26, oficialismo: 63 },
    whatOneSideSays:
      'El oficialismo destaca la desaceleración sostenida del IPC en pesos y la reversión del histórico déficit de la balanza energética hacia un superávit multimillonario.',
    whatOtherSideOmits:
      'Sectores opositores minimizan la baja de la inflación en pesos centrándose únicamente en tarifas o en la canasta 2004, y rara vez destacan la estabilización de precios de alimentos y bienes transables.',
    officialFact:
      'El IPC oficial del INDEC bajó de 211,4% en 2023 a 31,5% en 2025. En paralelo, la balanza energética pasó a superávit apalancada en obras previas (Gasoducto NK) y en la desregulación y expansión productiva de Vaca Muerta.',
    source: 'INDEC · Secretaría de Energía · BCRA (2023–2026)',
  },
  {
    id: 'turismo-emisivo-carry-trade',
    blindspotSide: 'oficialismo',
    category: 'Tipo de cambio',
    dateLabel: 'Diciembre 2026',
    title: 'Ancla cambiaria, carry trade y drenaje de divisas por turismo al exterior',
    coverage: { oposicion: 69, centro: 22, oficialismo: 9 },
    whatOneSideSays:
      'Analistas heterodoxos y ortodoxos independientes advierten que tasas en pesos muy superiores al ritmo del dólar abaratan el turismo emisivo, encarecen costos en dólares y generan vulnerabilidad ante salidas rápidas.',
    whatOtherSideOmits:
      'La narrativa oficial suele presentar la estabilidad del dólar financiero como señal pura de confianza sin mostrar el deterioro de la cuenta servicios por consumos en el exterior.',
    officialFact:
      'Las estadísticas del Balance Cambiario del BCRA reflejan un fuerte aumento del déficit por viajes, pasajes y consumos con tarjeta en el exterior durante los períodos de mayor apreciación real del peso.',
    source: 'BCRA (Balance Cambiario) · INDEC (ETU)',
  },
];
