import { GENERATED_JUDICIAL_PROFILES } from './judicialCases.generated.js';

/**
 * Expediente Judicial verificable de presidentes, expresidentes y los 18 dirigentes activos.
 * Regla editorial y constitucional estricta:
 * - Diferenciar SIEMPRE entre condena firme, condena apelada sin firmeza, causa en trámite y sobreseimiento.
 * - Toda persona es inocente hasta que exista sentencia condenatoria firme (Art. 18 Constitución Nacional).
 */

export const JUDICIAL_STATUS = {
  condena_firme: {
    id: 'condena_firme',
    label: 'Condena firme',
    shortLabel: 'Condena firme',
    badge: 'border-[#881337] bg-red-600/30 text-red-100 ring-1 ring-[#9f1239]',
    dot: 'bg-red-500',
    description: 'Sentencia condenatoria confirmada en instancia definitiva (sin recursos ordinarios pendientes).',
  },
  condena_apelada: {
    id: 'condena_apelada',
    label: 'Condena apelada (sin firmeza)',
    shortLabel: 'Condena apelada',
    badge: 'border-amber-400/55 bg-amber-500/20 text-amber-100',
    dot: 'bg-amber-400',
    description: 'Sentencia condenatoria de Tribunal Oral o Casación aún recurrida ante instancias superiores.',
  },
  en_tramite: {
    id: 'en_tramite',
    label: 'Procesado / En trámite',
    shortLabel: 'En trámite',
    badge: 'border-sky-400/45 bg-sky-500/15 text-sky-100',
    dot: 'bg-sky-400',
    description: 'Causa abierta, investigación o procesamiento sin juicio oral finalizado ni condena firme.',
  },
  fallo_constitucional: {
    id: 'fallo_constitucional',
    label: 'Fallo constitucional (no penal)',
    shortLabel: 'Fallo constitucional',
    badge: 'border-violet-400/50 bg-violet-500/20 text-violet-100',
    dot: 'bg-violet-400',
    description: 'Resolución judicial contra un decreto, resolución o ley de gestión; no implica condena penal personal.',
  },
  sobreseido: {
    id: 'sobreseido',
    label: 'Sobreseído / Absuelto / Cerrada',
    shortLabel: 'Sobreseído / Cerrada',
    badge: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100',
    dot: 'bg-emerald-400',
    description: 'Expediente cerrado por sobreseimiento, absolución, prescripción o reparación integral homologada.',
  },
};

const CURATED_EX_PRESIDENTS = [
  {
    id: 'alberto-fernandez',
    name: 'Alberto Fernández',
    role: 'Expresidente (2019–2023)',
    photoUrl: '/avatars/alberto-fernandez.jpg',
    linkTo: '/gestion/2019-2023',
    cases: [
      {
        id: 'af-violencia-genero',
        caseName: 'Causa por violencia de género (denuncia de Fabiola Yáñez)',
        status: 'en_tramite',
        court: 'Juzgado Federal N° 10 · Cámara Federal Porteña',
        year: '2024–2025',
        summary: 'Procesado por lesiones leves y graves doblemente agravadas y amenazas coactivas. La Cámara Federal confirmó el procesamiento en 2025, encaminando el expediente a juicio oral. Sin condena firme.',
        source: 'Cámara Federal Porteña · CIJ (2024–2025)',
      },
      {
        id: 'af-seguros',
        caseName: 'Causa «Seguros» (Nación Seguros y brokers)',
        status: 'en_tramite',
        court: 'Juzgado Federal N° 11 (Ercolini)',
        year: '2024–2025',
        summary: 'Investigación por presunta administración fraudulenta y negociaciones incompatibles en contrataciones de seguros estatales mediante el Decreto 823/2021. Indagado y procesado en primera instancia, sin sentencia firme.',
        source: 'Juzgado Federal N° 11 · Ministerio Público Fiscal',
      },
      {
        id: 'af-olivos',
        caseName: 'Fiesta de Olivos (violación de cuarentena ASPO 2020)',
        status: 'sobreseido',
        court: 'Juzgado Federal de San Isidro (Mirabelli)',
        year: '2021–2022',
        summary: 'Causa penal extinguida tras la homologación judicial de una reparación integral económica ($1,6 millones donados al Instituto Malbrán) en mayo de 2022.',
        source: 'Juzgado Federal de San Isidro · CIJ (2022)',
      },
    ],
  },
  {
    id: 'cristina-fernandez-de-kirchner',
    name: 'Cristina Fernández de Kirchner',
    role: 'Expresidenta (2007–2015) · Exvicepresidenta',
    photoUrl: '/avatars/cristina-fernandez-de-kirchner.jpg',
    linkTo: '/perfiles/cristina-fernandez-de-kirchner',
    cases: [
      {
        id: 'cfk-vialidad',
        caseName: 'Causa «Vialidad» (obra pública vial en Santa Cruz)',
        status: 'condena_apelada',
        court: 'TOF N° 2 · Cámara Federal de Casación Penal · Recurso ante CSJN',
        year: '2022–2025',
        summary: 'Condenada a 6 años de prisión e inhabilitación perpetua para ejercer cargos públicos por administración fraudulenta en perjuicio de la administración pública; confirmada por Casación en noviembre de 2024 y recurrida ante la Corte Suprema.',
        source: 'TOF N° 2 (dic. 2022) · Cámara de Casación Penal (nov. 2024)',
      },
      {
        id: 'cfk-hotesur-sauces',
        caseName: 'Causas «Hotesur» y «Los Sauces»',
        status: 'en_tramite',
        court: 'TOF N° 5 · Cámara de Casación · CSJN',
        year: '2016–2025',
        summary: 'Sobreseída por el TOF N° 5 en 2021; Casación revocó el sobreseimiento en 2023 y ordenó realizar el juicio oral por presunto lavado de activos. Sin sentencia.',
        source: 'Cámara Federal de Casación Penal · CSJN',
      },
      {
        id: 'cfk-memorandum',
        caseName: 'Memorándum de Entendimiento con Irán',
        status: 'en_tramite',
        court: 'TOF N° 8 · Cámara de Casación · CSJN',
        year: '2015–2025',
        summary: 'Sobreseída por el TOF N° 8 en 2021; la Cámara de Casación revocó el sobreseimiento y ordenó la realización del juicio oral. Sin sentencia.',
        source: 'Cámara Federal de Casación Penal · CSJN',
      },
      {
        id: 'cfk-dolar-futuro',
        caseName: 'Causa «Dólar Futuro»',
        status: 'sobreseido',
        court: 'Cámara Federal de Casación Penal',
        year: '2021',
        summary: 'Sobreseimiento definitivo por inexistencia de delito dictado por unanimidad en abril de 2021.',
        source: 'Cámara Federal de Casación Penal · CIJ (2021)',
      },
    ],
  },
  {
    id: 'mauricio-macri',
    name: 'Mauricio Macri',
    role: 'Expresidente (2015–2019)',
    photoUrl: '/avatars/mauricio-macri.jpg',
    linkTo: '/perfiles/mauricio-macri',
    cases: [
      {
        id: 'mm-correo',
        caseName: 'Causa Correo Argentino (acuerdo concursal)',
        status: 'en_tramite',
        court: 'Juzgado Federal N° 4 (Lijo) · Fuero Comercial',
        year: '2017–2025',
        summary: 'Expediente penal y comercial de larga data por el acuerdo de deuda de la firma Correo Argentino S.A. con el Estado nacional. Sin condena ni procesamiento firme contra Macri.',
        source: 'Fuero Federal y Comercial · Ministerio Público Fiscal',
      },
      {
        id: 'mm-fmi-2018',
        caseName: 'Denuncia por el acuerdo Stand-By con el FMI (2018)',
        status: 'en_tramite',
        court: 'Juzgado Federal N° 5 (Capuchetti)',
        year: '2021–2025',
        summary: 'Causa penal iniciada en 2021 sobre presunta administración fraudulenta y fuga de divisas vinculada al préstamo del FMI. En etapa de instrucción, sin procesamiento ni condena.',
        source: 'Juzgado Federal N° 5 · CIJ',
      },
      {
        id: 'mm-ara-san-juan',
        caseName: 'Espionaje a familiares del ARA San Juan',
        status: 'sobreseido',
        court: 'Cámara Federal Porteña · Cámara de Casación',
        year: '2021–2023',
        summary: 'Procesado en 2021 en Dolores; la Cámara Federal porteña revocó el procesamiento y dictó su sobreseimiento en julio de 2022, luego confirmado por Casación.',
        source: 'Cámara Federal Porteña (2022) · Casación Penal',
      },
      {
        id: 'mm-escuchas-caba',
        caseName: 'Escuchas ilegales Policía Metropolitana (CABA)',
        status: 'sobreseido',
        court: 'Juzgado Federal N° 7 (Casanello)',
        year: '2015',
        summary: 'Sobreseído definitivamente en diciembre de 2015 por falta de pruebas que acreditaran su participación.',
        source: 'Juzgado Federal N° 7 · CIJ (2015)',
      },
    ],
  },
  {
    id: 'guillermo-moreno',
    name: 'Guillermo Moreno',
    role: 'Exsecretario de Comercio Interior (2006–2013)',
    photoUrl: '/avatars/guillermo-moreno.jpg',
    linkTo: '/perfiles/guillermo-moreno',
    cases: [
      {
        id: 'gm-papel-prensa',
        caseName: 'Asamblea de Papel Prensa («¿casco o guantes?»)',
        status: 'condena_firme',
        court: 'TOF N° 8 · Casación · CSJN',
        year: '2010–2024',
        summary: 'Condena firme a 2 años de prisión en suspenso e inhabilitación por amenazas coactivas durante la asamblea societaria de Papel Prensa en agosto de 2010.',
        source: 'CSJN · Cámara de Casación Penal · CIJ',
      },
      {
        id: 'gm-cotillon',
        caseName: 'Causa «Cotillón anti-Clarín» (peculado)',
        status: 'condena_firme',
        court: 'TOF N° 7 · Casación · CSJN',
        year: '2017–2024',
        summary: 'Condena firme a 2 años y 6 meses de prisión en suspenso e inhabilitación absoluta perpetua para ejercer cargos públicos por uso de fondos del Mercado Central en merchandising contra el Grupo Clarín.',
        source: 'CSJN · Cámara de Casación Penal · CIJ',
      },
      {
        id: 'gm-indec',
        caseName: 'Causa INDEC (manipulación del IPC)',
        status: 'condena_apelada',
        court: 'TOF N° 2 (condena agosto 2024, apelada)',
        year: '2024–2025',
        summary: 'Condenado en primera instancia en agosto de 2024 a 3 años de prisión en suspenso y 6 años de inhabilitación por abuso de autoridad y destrucción de registros. Sentencia apelada, sin firmeza definitiva de la Corte Suprema.',
        source: 'TOF N° 2 (agosto 2024) · CIJ',
      },
      {
        id: 'gm-multas-consultoras',
        caseName: 'Multas a consultoras privadas de inflación',
        status: 'sobreseido',
        court: 'Cámara Federal de Casación Penal',
        year: '2021',
        summary: 'Absuelto por la Justicia federal en la causa iniciada por las sanciones administrativas aplicadas a consultoras económicas privadas.',
        source: 'Cámara Federal de Casación Penal · CIJ',
      },
    ],
  },
  {
    id: 'javier-milei',
    name: 'Javier Milei',
    role: 'Presidente de la Nación (2023–2027)',
    photoUrl: '/avatars/javier-milei.jpg',
    linkTo: '/perfiles/javier-milei',
    cases: [
      {
        id: 'jm-libra',
        caseName: 'Investigación por promoción del token cripto $LIBRA',
        status: 'en_tramite',
        court: 'Justicia Federal (Comodoro Py · Fiscal Taiano)',
        year: '2025',
        summary: 'Denuncias penales en trámite iniciadas en febrero de 2025 tras la difusión en su cuenta de X del proyecto cripto $LIBRA y su posterior desplome. En etapa de investigación preliminar, sin procesamiento ni condena.',
        source: 'Fiscalía Federal N° 3 · Juzgado Federal N° 1 (Servini)',
      },
      {
        id: 'jm-oro-bcra',
        caseName: 'Pedidos de acceso a la información por envío de oro del BCRA',
        status: 'en_tramite',
        court: 'Agencia de Acceso a la Información Pública / Contencioso Administrativo',
        year: '2024–2025',
        summary: 'Reclamos administrativos y pedidos parlamentarios sobre el destino y contratos del envío de lingotes de oro al exterior por el BCRA. No existe procesamiento penal ni condena.',
        source: 'AAIP · Comunicados BCRA · HCDN',
      },
    ],
  },
  {
    id: 'carlos-menem',
    name: 'Carlos Menem',
    role: 'Expresidente (1989–1999) · Fallecido en 2021',
    photoUrl: '/avatars/carlos-menem.jpg',
    linkTo: '/gestion/1989-1999',
    cases: [
      {
        id: 'cm-sobresueldos',
        caseName: 'Causa «Sobresueldos» (peculado)',
        status: 'condena_firme',
        court: 'TOF N° 4 · Casación · CSJN (2018)',
        year: '2015–2018',
        summary: 'Condenado a 4 años y 6 meses de prisión e inhabilitación perpetua por pago sistemático de sobresueldos con fondos reservados; la condena fue confirmada por Casación en 2018.',
        source: 'TOF N° 4 · Cámara de Casación Penal · CIJ',
      },
      {
        id: 'cm-armas',
        caseName: 'Contrabando de armas a Croacia y Ecuador',
        status: 'sobreseido',
        court: 'Cámara Federal de Casación Penal (2018)',
        year: '2013–2018',
        summary: 'Condenado inicialmente a 7 años en 2013, pero en octubre de 2018 Casación lo absolvió por haberse vencido el «plazo razonable» del proceso tras más de 23 años.',
        source: 'Cámara Federal de Casación Penal (oct. 2018)',
      },
      {
        id: 'cm-amia',
        caseName: 'Encubrimiento del atentado a la AMIA',
        status: 'sobreseido',
        court: 'TOF N° 2 (2019)',
        year: '2019',
        summary: 'Absuelto en febrero de 2019 en el juicio por el presunto encubrimiento de la «pista siria».',
        source: 'TOF N° 2 · CIJ (2019)',
      },
    ],
  },
];

// Combina los expedientes auditados de los 18 dirigentes activos (NotebookLM) con los expresidentes curados,
// priorizando los datos más recientes y ordenando primero a quienes tienen condenas o causas en trámite.
function buildMergedJudicialProfiles() {
  const byId = new Map();
  for (const p of CURATED_EX_PRESIDENTS) {
    byId.set(p.id, p);
  }
  for (const [pid, gen] of Object.entries(GENERATED_JUDICIAL_PROFILES || {})) {
    if (!gen || !gen.id) continue;
    const prev = byId.get(pid);
    if (prev && (!gen.cases || gen.cases.length === 0) && prev.cases?.length > 0) {
      byId.set(pid, { ...prev, auditNote: gen.auditNote || prev.auditNote });
    } else {
      byId.set(pid, gen);
    }
  }

  const severityScore = (p) => {
    const cases = p.cases || [];
    if (cases.some((c) => c.status === 'condena_firme')) return 0;
    if (cases.some((c) => c.status === 'condena_apelada')) return 1;
    if (cases.some((c) => c.status === 'en_tramite')) return 2;
    if (cases.some((c) => c.status === 'fallo_constitucional')) return 3;
    if (cases.length > 0) return 4;
    return 5;
  };

  return Array.from(byId.values()).sort((a, b) => {
    const diff = severityScore(a) - severityScore(b);
    if (diff !== 0) return diff;
    return (b.cases?.length || 0) - (a.cases?.length || 0);
  });
}

export const JUDICIAL_PROFILES = buildMergedJudicialProfiles();
