/**
 * Datos de DEMOSTRACIÓN — personajes y citas FICTICIOS.
 * Se muestran sólo mientras Firestore no tenga perfiles cargados.
 * Los videos son clips de muestra públicos de Google (no corresponden a las citas).
 */

import { generatePublishMeta } from '../../shared/publishMeta';

const SAMPLE = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample';

export const DEMO_ATTRIBUTES = [
  { id: 'promesa', label: 'Promesa de campaña', color: '#f59e0b', description: 'Compromisos explícitos asumidos en público.' },
  { id: 'cambio-postura', label: 'Cambio de postura', color: '#f43f5e', description: 'Declaraciones que contradicen posiciones previas.' },
  { id: 'educacion', label: 'Educación', color: '#38bdf8', description: 'Posiciones sobre el sistema educativo.' },
  { id: 'seguridad', label: 'Seguridad', color: '#818cf8', description: 'Posiciones sobre seguridad ciudadana.' },
  { id: 'economia', label: 'Economía', color: '#34d399', description: 'Inflación, empleo, impuestos y gasto público.' },
  { id: 'transparencia', label: 'Transparencia', color: '#a78bfa', description: 'Acceso a la información y rendición de cuentas.' },
];

export const DEMO_POLITICIANS = [
  {
    id: 'demo-valeria-rios',
    name: 'Valeria Ríos',
    party: 'Frente Ciudadano',
    role: 'Candidata a diputada',
    district: 'Distrito Capital',
    photoUrl: '',
    bio: 'Perfil ficticio de demostración. Abogada, ex concejala.',
    attributeIds: ['promesa', 'educacion', 'transparencia'],
  },
  {
    id: 'demo-martin-quiroga',
    name: 'Martín Quiroga',
    party: 'Alianza Renovación',
    role: 'Intendente',
    district: 'Ciudad del Norte',
    photoUrl: '',
    bio: 'Perfil ficticio de demostración. Economista, segundo mandato.',
    attributeIds: ['economia', 'cambio-postura', 'seguridad'],
  },
  {
    id: 'demo-lucia-ferreyra',
    name: 'Lucía Ferreyra',
    party: 'Movimiento Federal',
    role: 'Senadora',
    district: 'Provincia del Sur',
    photoUrl: '',
    bio: 'Perfil ficticio de demostración. Docente y sindicalista.',
    attributeIds: ['educacion', 'promesa', 'economia'],
  },
];

export const DEMO_STATEMENTS = [
  {
    id: 'demo-s1',
    politicianId: 'demo-valeria-rios',
    attributeIds: ['promesa', 'educacion'],
    videoType: 'mp4',
    videoUrl: `${SAMPLE}/ForBiggerBlazes.mp4`,
    quote: 'En el primer año vamos a garantizar jornada extendida en todas las escuelas públicas del distrito.',
    date: '2026-03-14',
    sourceName: 'Entrevista radial (demo)',
    sourceUrl: 'https://example.com/fuente-demo-1',
  },
  {
    id: 'demo-s2',
    politicianId: 'demo-martin-quiroga',
    attributeIds: ['economia'],
    videoType: 'mp4',
    videoUrl: `${SAMPLE}/ForBiggerEscapes.mp4`,
    quote: 'No vamos a subir ninguna tasa municipal mientras dure esta gestión.',
    date: '2025-11-02',
    sourceName: 'Conferencia de prensa (demo)',
    sourceUrl: 'https://example.com/fuente-demo-2',
  },
  {
    id: 'demo-s3',
    politicianId: 'demo-martin-quiroga',
    attributeIds: ['cambio-postura', 'economia'],
    videoType: 'mp4',
    videoUrl: `${SAMPLE}/ForBiggerFun.mp4`,
    quote: 'La actualización de tasas es necesaria y responsable para sostener los servicios.',
    date: '2026-06-20',
    sourceName: 'Sesión del Concejo (demo)',
    sourceUrl: 'https://example.com/fuente-demo-3',
  },
  {
    id: 'demo-s4',
    politicianId: 'demo-lucia-ferreyra',
    attributeIds: ['educacion', 'promesa'],
    videoType: 'mp4',
    videoUrl: `${SAMPLE}/ForBiggerJoyrides.mp4`,
    quote: 'Voy a presentar una ley de financiamiento educativo con un piso del 6% del presupuesto.',
    date: '2026-04-08',
    sourceName: 'Acto de campaña (demo)',
    sourceUrl: 'https://example.com/fuente-demo-4',
  },
  {
    id: 'demo-s5',
    politicianId: 'demo-valeria-rios',
    attributeIds: ['transparencia'],
    videoType: 'mp4',
    videoUrl: `${SAMPLE}/ForBiggerMeltdowns.mp4`,
    quote: 'Todas las contrataciones del bloque van a estar publicadas en datos abiertos, sin excepción.',
    date: '2026-05-30',
    sourceName: 'Debate televisivo (demo)',
    sourceUrl: 'https://example.com/fuente-demo-5',
  },
  {
    id: 'demo-s6',
    politicianId: 'demo-martin-quiroga',
    attributeIds: ['seguridad'],
    videoType: 'mp4',
    videoUrl: `${SAMPLE}/SubaruOutbackOnStreetAndDirt.mp4`,
    quote: 'Vamos a duplicar las cámaras de monitoreo en los barrios antes de fin de año.',
    date: '2026-02-11',
    sourceName: 'Red social oficial (demo)',
    sourceUrl: 'https://example.com/fuente-demo-6',
  },
];

export function createDemoQueue(siteUrl = 'https://votoclaro-app.web.app') {
  const polById = Object.fromEntries(DEMO_POLITICIANS.map((p) => [p.id, p]));
  const makeItem = (id, stmt, status, extra = {}) => {
    const meta = generatePublishMeta({
      statement: stmt,
      politician: polById[stmt.politicianId],
      attributes: DEMO_ATTRIBUTES,
      siteUrl,
    });
    return {
      id,
      statementId: stmt.id,
      politicianId: stmt.politicianId,
      videoUrl: stmt.videoUrl,
      videoType: stmt.videoType,
      status,
      platforms: ['youtube', 'instagram'],
      title: meta.title,
      description: meta.description,
      hashtags: meta.hashtags,
      tags: meta.tags,
      scheduledAt: null,
      publishedAt: null,
      results: {},
      error: null,
      createdAt: new Date().toISOString(),
      ...extra,
    };
  };

  return [
    makeItem('demo-q1', DEMO_STATEMENTS[0], 'Pendiente'),
    makeItem('demo-q2', DEMO_STATEMENTS[2], 'Programado', {
      scheduledAt: new Date(Date.now() + 3 * 3600_000).toISOString(),
      platforms: ['youtube', 'tiktok', 'x'],
    }),
    makeItem('demo-q3', DEMO_STATEMENTS[3], 'Publicado', {
      publishedAt: new Date(Date.now() - 24 * 3600_000).toISOString(),
      platforms: ['youtube'],
    }),
  ];
}
