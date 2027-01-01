/**
 * Chequeos Recientes de Dichos del Presidente (y placas oficiales de alto impacto).
 * Se combina en tiempo real con la colección `recent_factchecks` de Firestore,
 * alimentada cada 3 horas por `automation/presidential_factcheck_worker.py` ($0 vía NotebookLM).
 *
 * Regla editorial estricta (AGENTS.md):
 * - Protocolo de fuentes primarias: INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, CSJN, SRT, Boletín Oficial.
 * - Siempre mostrar el contexto completo (qué parte es real y qué parte es engañosa o está en debate).
 */

export const FACTCHECK_VERDICTS = {
  verdadero: {
    id: 'verdadero',
    label: 'Verdadero',
    badge: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100',
    dot: 'bg-emerald-400',
  },
  enganoso: {
    id: 'enganoso',
    label: 'Engañoso',
    badge: 'border-amber-400/55 bg-amber-500/20 text-amber-100',
    dot: 'bg-amber-400',
  },
  en_debate: {
    id: 'en_debate',
    label: 'En debate',
    badge: 'border-sky-400/50 bg-sky-500/20 text-sky-100',
    dot: 'bg-sky-400',
  },
  falso: {
    id: 'falso',
    label: 'Falso',
    badge: 'border-rose-500/60 bg-rose-500/25 text-rose-100',
    dot: 'bg-rose-500',
  },
};

export const RECENT_FACTCHECKS = [
  {
    id: 'milei-lacastream-20270101-plan-platita',
    politicianId: 'javier-milei',
    politicianName: 'Javier Milei',
    publishedIso: '2027-01-01T13:00:00Z',
    dateLabel: '1 ene 2027',
    mediaOutlet: 'LacaStream (Año Nuevo) · Infobae',
    quote: '«Vamos a ganar la elección sin tener que hacer plan platita, manteniendo las cuentas fiscales en orden.»',
    verdict: 'en_debate',
    summary:
      'El Ejecutivo sostuvo el superávit financiero base caja (Secretaría de Hacienda) sin expansión preelectoral clásica financiada con emisión directa del BCRA. Desde la oposición (ej. Guillermo Michel, UxP) objetan que hubo un «plan platita» tributario vía rebajas en Bienes Personales, autos de alta gama y beneficios del RIGI, compensado con la restitución de Ganancias de 4.ª categoría, el fin de «Compre sin IVA» y subas del Impuesto a los Combustibles; a su vez, el oficialismo destaca la eliminación del Impuesto PAIS.',
    sources: 'Secretaría de Hacienda · Boletín Oficial (Leyes 27.742 y 27.743) · OPC',
    sourceUrl:
      'https://www.infobae.com/politica/2027/01/01/milei-hablo-una-hora-en-un-streaming-de-ano-nuevo-elogio-a-pedro-rosenblat-y-aseguro-vamos-a-ganar-la-eleccion-sin-tener-que-hacer-plan-platita/',
  },
  {
    id: 'milei-lacastream-20270101-bcra-reforma',
    politicianId: 'javier-milei',
    politicianName: 'Javier Milei',
    publishedIso: '2027-01-01T12:30:00Z',
    dateLabel: '1 ene 2027',
    mediaOutlet: 'LacaStream (Año Nuevo) · Infobae',
    quote: 'Defendió la reforma de la Carta Orgánica del BCRA para prohibir la asistencia al Tesoro y garantizar el valor de la moneda.',
    verdict: 'enganoso',
    summary:
      'Es cierto que el Gobierno frenó la asistencia directa del BCRA al Tesoro e impulsó una reforma de su Carta Orgánica, pero omite contrastarlo con su promesa central de campaña de 2023 («cerrar / dinamitar el Banco Central» y dolarizar). El BCRA continúa operando y los pasivos remunerados no desaparecieron: se migraron al Tesoro en forma de LECAP, BONCAP y LEFI.',
    sources: 'BCRA · Boletín Oficial · Oficina de Presupuesto del Congreso (OPC)',
    sourceUrl:
      'https://www.infobae.com/politica/2027/01/01/milei-hablo-una-hora-en-un-streaming-de-ano-nuevo-elogio-a-pedro-rosenblat-y-aseguro-vamos-a-ganar-la-eleccion-sin-tener-que-hacer-plan-platita/',
  },
  {
    id: 'milei-lacastream-20270101-productividad-milagro',
    politicianId: 'javier-milei',
    politicianName: 'Javier Milei',
    publishedIso: '2027-01-01T12:00:00Z',
    dateLabel: '1 ene 2027',
    mediaOutlet: 'LacaStream (Año Nuevo) · Infobae',
    quote: 'Aseguró que la Productividad Total de Factores pasó de caer 1% anual a crecer 5% anual y calificó la estabilización de «casi un milagro».',
    verdict: 'enganoso',
    summary:
      'La desaceleración de la inflación interanual (de 160,9% en nov. 2023 / 211,4% en dic. 2023 a ~31% en 2025–2026) es verificable en el INDEC, pero no existe una serie oficial consolidada del INDEC que confirme un salto del +5% anual en Productividad Total de Factores. Además, la afirmación omite la caída de la actividad industrial (-8,1%), el cierre de 31.409 empresas empleadoras y la pérdida de 274.000 asalariados privados registrados.',
    sources: 'INDEC · Superintendencia de Riesgos del Trabajo (SRT) · IERAL',
    sourceUrl:
      'https://www.infobae.com/politica/2027/01/01/milei-hablo-una-hora-en-un-streaming-de-ano-nuevo-elogio-a-pedro-rosenblat-y-aseguro-vamos-a-ganar-la-eleccion-sin-tener-que-hacer-plan-platita/',
  },
  {
    id: 'oficialismo-20270101-placa-reservas-pobreza',
    politicianId: 'javier-milei',
    politicianName: 'Javier Milei',
    publishedIso: '2027-01-01T11:30:00Z',
    dateLabel: '1 ene 2027',
    mediaOutlet: 'Placa oficialista viral (La Derecha Diario)',
    quote: '«Reservas Netas BCRA: de -US$ 11.200M (2023) a US$ 52.000M (2026)» y «Pobreza: de 52,9% (2023) a 32,3% (2026)».',
    verdict: 'falso',
    summary:
      'Contiene dos errores metodológicos graves: 1) compara reservas NETAS de 2023 (-US$ 11.200M) contra reservas BRUTAS de 2026 (~US$ 48–52 mil M, que incluyen encajes privados, swap y FMI; las netas nunca llegaron a US$ 52.000M según el BCRA); 2) atribuye el 52,9% de pobreza a 2023 cuando ese pico corresponde al 1.º semestre de 2024 ya bajo la gestión Milei (2023 cerró en 41,7% según el INDEC — la baja real vs. 2023 es de 9,4 puntos, no 20,6).',
    sources: 'INDEC (EPH 2023–2026) · Banco Central de la República Argentina (BCRA)',
    sourceUrl: '',
  },
];
