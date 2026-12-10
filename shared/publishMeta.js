/**
 * Generación automática de metadatos para YouTube Shorts / redes.
 * Módulo puro (sin dependencias de navegador ni Node) compartido por
 * el frontend (Estudio) y el publicador (scripts/youtube-publisher.mjs).
 */

export const QUEUE_STATUSES = ['Pendiente', 'Programado', 'Publicado'];
export const PLATFORMS = [
  { id: 'youtube', label: 'YouTube Shorts', auto: true },
  { id: 'tiktok', label: 'TikTok', auto: false },
  { id: 'instagram', label: 'Instagram Reels', auto: false },
  { id: 'x', label: 'X / Twitter', auto: false },
];

const YT_TITLE_MAX = 100;
const YT_DESCRIPTION_MAX = 5000;
const YT_TAGS_MAX_CHARS = 480;

export function stripAccents(text = '') {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** "Partido de la Ciudad" -> "#PartidoDeLaCiudad" */
export function toHashtag(text = '') {
  const clean = stripAccents(text)
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return clean ? `#${clean}` : '';
}

export function truncate(text = '', max = 100) {
  const t = String(text).trim();
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function formatDateEs(value) {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * @param {object} params
 * @param {object} params.statement  { quote, date, sourceName, sourceUrl, attributeIds }
 * @param {object} params.politician { id, name, party, role }
 * @param {Array}  params.attributes [{ id, label }]
 * @param {string} [params.siteUrl]
 */
export function generatePublishMeta({ statement = {}, politician = {}, attributes = [], siteUrl = '' }) {
  const name = politician?.name ?? 'Figura política';
  const quote = (statement?.quote ?? '').replace(/\s+/g, ' ').trim();
  const attrLabels = (statement?.attributeIds ?? [])
    .map((id) => attributes.find((a) => a.id === id)?.label)
    .filter(Boolean);

  // Título: si NotebookLM sugirió un hook, priorizarlo; si no, <Nombre>: "<cita>" #Shorts (máx. 100 chars)
  const hook = (statement?.hook ?? '').replace(/\s+/g, ' ').trim();
  const suffix = ' #Shorts';
  const prefix = `${name}: `;
  const room = YT_TITLE_MAX - prefix.length - suffix.length;
  const title = hook
    ? `${prefix}${truncate(hook, Math.max(20, room))}${suffix}`
    : quote
      ? `${prefix}"${truncate(quote, Math.max(20, room - 2))}"${suffix}`
      : truncate(`${name} — declaración verificada${suffix}`, YT_TITLE_MAX);

  const hashtags = Array.from(
    new Set(
      ['#Shorts', '#VotoClaro', toHashtag(name), toHashtag(politician?.party ?? ''), ...attrLabels.map(toHashtag), '#Política']
        .filter(Boolean),
    ),
  ).slice(0, 10);

  const profileUrl = siteUrl && politician?.id ? `${siteUrl.replace(/\/$/, '')}/perfiles/${politician.id}` : '';

  const lines = [
    `🗣️ "${quote}"`,
    '',
    `👤 ${name}${politician?.role ? ` · ${politician.role}` : ''}${politician?.party ? ` (${politician.party})` : ''}`,
    statement?.date ? `📅 ${formatDateEs(statement.date)}` : null,
    statement?.sourceName || statement?.sourceUrl
      ? `🔎 Fuente: ${[statement?.sourceName, statement?.sourceUrl].filter(Boolean).join(' — ')}`
      : null,
    attrLabels.length ? `🏷️ Atributos: ${attrLabels.join(', ')}` : null,
    profileUrl ? `\n✅ Perfil verificable y todas las declaraciones: ${profileUrl}` : null,
    '',
    'VotoClaro: lo que dicen, en video. Declaraciones con fecha, cita textual y fuente.',
    '',
    hashtags.join(' '),
  ];

  // Omite los campos opcionales ausentes.
  const compact = lines.filter((l) => l !== null);
  const description = truncate(compact.join('\n'), YT_DESCRIPTION_MAX);

  const tagCandidates = ['VotoClaro', 'Shorts', name, politician?.party, ...attrLabels, 'política', 'declaraciones', 'chequeo']
    .filter(Boolean)
    .map((t) => stripAccents(t).replace(/[<>]/g, '').trim());
  const tags = [];
  let total = 0;
  for (const t of Array.from(new Set(tagCandidates))) {
    if (total + t.length + 1 > YT_TAGS_MAX_CHARS) break;
    tags.push(t);
    total += t.length + 1;
  }

  return { title, description, hashtags, tags };
}
