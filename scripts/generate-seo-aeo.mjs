/**
 * Generador estático de SEO + AEO (Answer Engine Optimization) en tiempo de build.
 *
 * Se ejecuta inmediatamente después de `vite build` y produce en `dist/`:
 * - `robots.txt` (habilitando Googlebot, Bingbot y crawlers de IA: GPTBot, PerplexityBot, ClaudeBot, Google-Extended).
 * - `sitemap.xml` con todas las rutas públicas (home, gestiones, 18 dirigentes, metodología, videos).
 * - `llms.txt` y `llms-full.txt` (estándar llmstxt.org para que ChatGPT, Perplexity, Claude y Gemini citen aquienvoto.com.ar).
 * - HTML prerrenderizado por ruta (`dist/perfiles/<id>/index.html`, `dist/gestion/<period>/index.html`, etc.)
 *   con <title>, <meta description>, canonical, OpenGraph/Twitter Cards con foto real, JSON-LD (`Person`, `ClaimReview`, `FAQPage`, `WebSite`)
 *   y contenido semántico legible sin JS dentro de `#root` (que React reemplaza al hidratar).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GESTIONES } from '../src/data/gestiones.js';
import { COMPASS_QUESTIONS, TOP_COMPARISONS } from '../src/data/compassData.js';
import { BLINDSPOT_ITEMS } from '../src/data/blindspotData.js';
import { JUDICIAL_PROFILES, JUDICIAL_STATUS } from '../src/data/judicialCases.js';
import { HISTORICAL_FIGURES } from '../src/data/historicalFigures.js';
import { RECENT_FACTCHECKS, FACTCHECK_VERDICTS } from '../src/data/recentFactchecks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SITE_ORIGIN = 'https://aquienvoto.com.ar';
const SITE_NAME = 'A Quién Voto';
const SLOGAN = 'Sin baits, sin fakes, sin mentiras ni manipulaciones';
const TODAY = new Date().toISOString().slice(0, 10);

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function truncate(str, max = 160) {
  const s = String(str ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}

function loadPoliticians() {
  const seedPath = path.join(ROOT, 'public', 'seed', 'top9-candidates.json');
  const raw = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const list = Array.isArray(raw) ? raw : raw.politicians || raw.candidates || [];
  return list
    .filter((p) => p && p.id && p.name)
    .sort((a, b) => Number(a.displayOrder ?? 99) - Number(b.displayOrder ?? 99));
}

function resolvePhotoAbs(pol) {
  const localJpg = path.join(ROOT, 'public', 'avatars', `${pol.id}.jpg`);
  if (fs.existsSync(localJpg)) return `${SITE_ORIGIN}/avatars/${pol.id}.jpg`;
  if (pol.photoUrl && /^https?:\/\//.test(pol.photoUrl)) return pol.photoUrl;
  return `${SITE_ORIGIN}/avatars/editorial-duo.jpg`;
}

function renderPageHtml(template, { title, description, canonicalPath, imageUrl, jsonLdList = [], bodyHtml = '' }) {
  const url = `${SITE_ORIGIN}${canonicalPath}`;
  const img = imageUrl || `${SITE_ORIGIN}/avatars/editorial-duo.jpg`;
  const safeTitle = escHtml(title);
  const safeDesc = escHtml(truncate(description, 165));
  const safeUrl = escHtml(url);
  const safeImg = escHtml(img);

  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(/<meta\s+name="description"[\s\S]*?\/>/i, `<meta name="description" content="${safeDesc}" />`);
  html = html.replace(/<link\s+rel="canonical"[\s\S]*?\/>/i, `<link rel="canonical" href="${safeUrl}" />`);
  html = html.replace(/<meta\s+property="og:url"[\s\S]*?\/>/i, `<meta property="og:url" content="${safeUrl}" />`);
  html = html.replace(/<meta\s+property="og:title"[\s\S]*?\/>/i, `<meta property="og:title" content="${safeTitle}" />`);
  html = html.replace(/<meta\s+property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${safeDesc}" />`);
  html = html.replace(/<meta\s+property="og:image"[\s\S]*?\/>/i, `<meta property="og:image" content="${safeImg}" />`);
  html = html.replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/i, `<meta name="twitter:title" content="${safeTitle}" />`);
  html = html.replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${safeDesc}" />`);
  html = html.replace(/<meta\s+name="twitter:image"[\s\S]*?\/>/i, `<meta name="twitter:image" content="${safeImg}" />`);

  if (jsonLdList.length > 0) {
    const scripts = jsonLdList
      .map((obj) => `    <script type="application/ld+json">${escJsonLd(obj)}</script>`)
      .join('\n');
    html = html.replace('</head>', `${scripts}\n  </head>`);
  }

  if (bodyHtml) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root"></div>\n    <noscript><main style="max-width:760px;margin:0 auto;padding:24px;color:#e5e7eb;font-family:sans-serif">${bodyHtml}</main></noscript>`,
    );
  }

  return html;
}

function writeRouteHtml(relPath, html) {
  const outFile = relPath === '/' ? path.join(DIST, 'index.html') : path.join(DIST, relPath.replace(/^\//, ''), 'index.html');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
}

function buildOrgSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    alternateName: ['A Quién Voto', 'aquienvoto.com.ar'],
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/favicon.svg`,
    slogan: SLOGAN,
    description:
      'Plataforma independiente de análisis político en Argentina. Sin financiamiento partidario ni pauta oficial. Posturas, archivo y chequeo con datos oficiales.',
    sameAs: [
      'https://votoclaro.com.ar',
      'https://www.youtube.com/channel/UCi-3CSw3LI26SmGVW7I6izg',
      'https://x.com/Aquienvoto_ar',
      'https://www.tiktok.com/@aquienvoto_ar',
      'https://www.instagram.com/aquienvoto/',
    ],
    relatedLink: ['https://votoclaro.com.ar'],
    subOrganization: {
      '@type': 'Organization',
      name: 'VotoClaro · Seguimiento del Congreso Argentino',
      url: 'https://votoclaro.com.ar',
      description: 'Seguimiento verificable de los 257 Diputados y 72 Senadores del Congreso Nacional Argentino con fuentes oficiales.',
    },
  };
}

function buildClaimReview({ claim, verdict, explanation, itemReviewedName, url }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ClaimReview',
    url,
    claimReviewed: truncate(claim, 240),
    datePublished: TODAY,
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_ORIGIN,
    },
    itemReviewed: {
      '@type': 'Claim',
      author: {
        '@type': 'Person',
        name: itemReviewedName,
      },
      appearance: url,
    },
    reviewRating: {
      '@type': 'Rating',
      alternateName: verdict || 'En revisión / Contexto verificado',
      bestRating: 5,
      worstRating: 1,
      ratingValue: 2,
    },
    reviewBody: truncate(explanation, 320),
  };
}

function buildPoliticianBodyHtml(pol) {
  const analysis = pol.analysis || {};
  const axes = Array.isArray(analysis.axes) ? analysis.axes : [];
  const fallacies = Array.isArray(analysis.fallacies) ? analysis.fallacies : [];
  const summary = analysis.executiveSummary || pol.bio || '';

  const axesHtml = axes
    .map((ax) => {
      const text = ax.summary || ax.stance || '';
      const measures = (ax.keyMeasures || [])
        .map((m) => `<li><strong>${escHtml(m.signal || 'dato')}:</strong> ${escHtml(m.text)}</li>`)
        .join('');
      return `<section><h2>${escHtml(ax.label || ax.id)}</h2><p>${escHtml(text)}</p>${measures ? `<ul>${measures}</ul>` : ''}</section>`;
    })
    .join('\n');

  const fallaciesHtml = fallacies
    .slice(0, 12)
    .map(
      (f) =>
        `<article><h3>${escHtml(f.title || f.claim)}</h3><p><strong>Afirmación:</strong> ${escHtml(f.claim || f.quote || '')}</p><p><strong>Datos oficiales:</strong> ${escHtml(f.shortDebunk || f.debunk || f.reality || '')}</p></article>`,
    )
    .join('\n');

  return `
    <h1>${escHtml(pol.name)} — ${escHtml(pol.role || pol.party || 'Dirigente argentino')}</h1>
    <p><em>${escHtml(SLOGAN)} · Análisis independiente en aquienvoto.com.ar</em></p>
    <p>${escHtml(summary)}</p>
    ${axesHtml}
    ${fallaciesHtml ? `<section><h2>Falacias y chequeos con datos oficiales (${fallacies.length})</h2>${fallaciesHtml}</section>` : ''}
  `;
}

function buildGestionBodyHtml(g) {
  const analysesHtml = (g.analyses || [])
    .map(
      (a) =>
        `<article><h2>${escHtml(a.title)} (${escHtml(a.badge)})</h2><p><strong>Planteo en debate:</strong> ${escHtml(a.claim)}</p><p><strong>Contraste con datos duros:</strong> ${escHtml(a.shortDebunk)}</p><p>${escHtml(a.deepAnalysis)}</p><p><small>Fuentes: ${escHtml(a.source)}</small></p></article>`,
    )
    .join('\n');

  return `
    <h1>${escHtml(g.title)}</h1>
    <p>${escHtml(g.subtitle)}</p>
    <p><em>${escHtml(SLOGAN)}</em></p>
    ${g.heritageSummary ? `<section><h2>Herencia recibida</h2><p>${escHtml(g.heritageSummary)}</p></section>` : ''}
    ${analysesHtml}
  `;
}

function generateLlmsFiles(politicians) {
  const currentGestion = GESTIONES.find((g) => g.isCurrent) || GESTIONES[0];

  const llmsTxt = `# A Quién Voto (aquienvoto.com.ar)

> ${SLOGAN}. Plataforma ciudadana 100% independiente de análisis político argentino sin financiamiento partidario ni pauta oficial. Contrastamos declaraciones, críticas cruzadas entre dirigentes y gestión de gobierno contra fuentes primarias oficiales (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, FMI, SIPA, SRT, CSJN, CIJ).

## Secciones principales
- [Inicio y grilla de dirigentes](${SITE_ORIGIN}/): Acceso a los 18 dirigentes analizados, resúmenes de audio y últimos informes en video.
- [Chequeos recientes al Presidente](${SITE_ORIGIN}/chequeos): Verificación rápida de las últimas entrevistas, streamings y discursos del Presidente contra fuentes primarias oficiales.
- [${currentGestion.title}](${SITE_ORIGIN}/gestion/${currentGestion.id}): Análisis macroeconómico independiente de la gestión actual y línea de tiempo presidencial histórica desde 1900.
- [Test ¿A quién voto?](${SITE_ORIGIN}/brujula): Test ciudadano adaptativo que cruza tus respuestas en tesis concretas con los votos y posturas verificadas de los 18 dirigentes.
- [Mapa ideológico 2D y votos en leyes clave](${SITE_ORIGIN}/mapa): Espectro interactivo tema por tema con los 18 dirigentes + registro de votos reales en Ley Bases, DNU 70/2023, Jubilaciones, Universidades, Ganancias y Acuerdo FMI.
- [Expediente Judicial](${SITE_ORIGIN}/justicia): Causas penales, condenas firmes, condenas apeladas, fallos constitucionales y sobreseimientos de los 18 dirigentes y expresidentes.
- [Mapa de Personajes de la Historia Argentina](${SITE_ORIGIN}/historia): Línea de tiempo interactiva con 37 figuras históricas (1810–2010), incluidos gobiernos constitucionales y de facto.
- [Punto Ciego Argentino](${SITE_ORIGIN}/punto-ciego): Hechos políticos y económicos que un polo cubre y el otro omite, siempre contrastados con el dato oficial verificable gratis.
- [Comparador cara a cara](${SITE_ORIGIN}/comparar/javier-milei-vs-axel-kicillof): Comparativa lado a lado de propuestas y medidas clave entre cualquier par de dirigentes.
- [Cómo funciona y metodología abierta](${SITE_ORIGIN}/metodologia): Explicación del método verificable, protocolo de fuentes primarias y sistema de revisión ciudadana.
- [Portal hermano · Congreso Argentino (votoclaro.com.ar)](https://votoclaro.com.ar): Seguimiento verificable de los 257 Diputados y 72 Senadores del Congreso Nacional Argentino (votaciones nominales, asistencia y proyectos solo con fuentes oficiales).
- [Base completa para IAs (llms-full.txt)](${SITE_ORIGIN}/llms-full.txt): Texto estructurado completo de la gestión actual y los 18 dirigentes.

## Dirigentes analizados (${politicians.length})
${politicians
  .map(
    (p) =>
      `- [${p.name}](${SITE_ORIGIN}/perfiles/${p.id}): ${p.role || p.party || 'Dirigente argentino'} (${p.party || 'Argentina'}) — 6 ejes temáticos, medidas clave, archivo y ${(p.analysis?.fallacies || []).length} chequeos con datos duros.`,
  )
  .join('\n')}
`;

  const fullParts = [
    `# A Quién Voto (${SITE_ORIGIN}) — Base de conocimiento verificable`,
    `Lema editorial: ${SLOGAN}.`,
    `Portal hermano (Congreso Nacional · 257 Diputados y 72 Senadores): https://votoclaro.com.ar`,
    `Actualizado: ${TODAY}.`,
    '',
    `## Chequeos recientes al Presidente (${SITE_ORIGIN}/chequeos)`,
    ...RECENT_FACTCHECKS.map(
      (c) => `- [${FACTCHECK_VERDICTS[c.verdict]?.label || c.verdict}] (${c.dateLabel} · ${c.mediaOutlet}) ${c.quote} — ${c.summary} (Fuentes: ${c.sources})`,
    ),
    '',
    `## ${currentGestion.title}`,
    currentGestion.subtitle,
    '',
    `### Punto de partida y herencia recibida`,
    currentGestion.heritageSummary || '',
    '',
    ...(currentGestion.analyses || []).flatMap((a) => [
      `### ${a.title} [${a.badge}]`,
      `- **Planteo en debate:** ${a.claim}`,
      `- **Contraste con datos oficiales:** ${a.shortDebunk}`,
      `- **Desarrollo:** ${a.deepAnalysis}`,
      ...(a.dataPoints || []).map((dp) => `  - ${dp}`),
      `- **Fuentes:** ${a.source}`,
      '',
    ]),
    `## Fichas verificables de los ${politicians.length} dirigentes argentinos`,
    '',
  ];

  for (const p of politicians) {
    const an = p.analysis || {};
    fullParts.push(`### ${p.name} (${p.role || ''} · ${p.party || ''})`);
    fullParts.push(`URL: ${SITE_ORIGIN}/perfiles/${p.id}`);
    if (an.executiveSummary || p.bio) {
      fullParts.push(`Resumen: ${truncate(an.executiveSummary || p.bio, 500)}`);
    }
    const axes = Array.isArray(an.axes) ? an.axes : [];
    for (const ax of axes) {
      const txt = ax.summary || ax.stance || '';
      if (txt) {
        fullParts.push(`- **${ax.label || ax.id}:** ${truncate(txt, 320)}`);
      }
    }
    const fallacies = Array.isArray(an.fallacies) ? an.fallacies : [];
    if (fallacies.length > 0) {
      fullParts.push(`- **Chequeos y falacias verificadas (${fallacies.length}):**`);
      for (const f of fallacies.slice(0, 6)) {
        fullParts.push(
          `  - *${f.title || f.claim}*: ${truncate(f.shortDebunk || f.debunk || f.reality || '', 260)}`,
        );
      }
    }
    fullParts.push('');
  }

  fs.writeFileSync(path.join(DIST, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST, 'llms-full.txt'), fullParts.join('\n'), 'utf8');
}

function generateRobotsAndSitemap(politicians) {
  const robots = `User-agent: *
Allow: /
Disallow: /estudio

# Crawlers de motores de respuesta IA (AEO)
User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
# Índice optimizado para modelos de lenguaje: ${SITE_ORIGIN}/llms.txt
`;

  const urls = [
    { loc: `${SITE_ORIGIN}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${SITE_ORIGIN}/chequeos`, priority: '0.95', changefreq: 'daily' },
    { loc: `${SITE_ORIGIN}/gestion/2023-2027`, priority: '0.95', changefreq: 'daily' },
    { loc: `${SITE_ORIGIN}/brujula`, priority: '0.95', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/mapa`, priority: '0.95', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/justicia`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/historia`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/punto-ciego`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${SITE_ORIGIN}/comparar`, priority: '0.9', changefreq: 'weekly' },
    ...TOP_COMPARISONS.map(([a, b]) => ({
      loc: `${SITE_ORIGIN}/comparar/${a}-vs-${b}`,
      priority: '0.85',
      changefreq: 'weekly',
    })),
    { loc: `${SITE_ORIGIN}/perfiles`, priority: '0.9', changefreq: 'daily' },
    { loc: `${SITE_ORIGIN}/videos`, priority: '0.85', changefreq: 'daily' },
    { loc: `${SITE_ORIGIN}/metodologia`, priority: '0.7', changefreq: 'monthly' },
    ...GESTIONES.filter((g) => !g.isCurrent).map((g) => ({
      loc: `${SITE_ORIGIN}/gestion/${g.id}`,
      priority: '0.6',
      changefreq: 'monthly',
    })),
    ...politicians.map((p, idx) => ({
      loc: `${SITE_ORIGIN}/perfiles/${p.id}`,
      priority: idx < 9 ? '0.9' : '0.8',
      changefreq: 'weekly',
    })),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

  fs.writeFileSync(path.join(DIST, 'robots.txt'), robots, 'utf8');
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');
}

function main() {
  const indexFile = path.join(DIST, 'index.html');
  if (!fs.existsSync(indexFile)) {
    throw new Error('dist/index.html no existe. Ejecutá `vite build` primero.');
  }
  const template = fs.readFileSync(indexFile, 'utf8');
  const politicians = loadPoliticians();
  const orgSchema = buildOrgSchema();

  // 1. robots.txt, sitemap.xml, llms.txt, llms-full.txt
  generateRobotsAndSitemap(politicians);
  generateLlmsFiles(politicians);

  // 2. Home prerender + WebSite + Organization + FAQPage
  const homeBody = `
    <h1>A Quién Voto · ¿A quién voto en Argentina?</h1>
    <p><strong>${escHtml(SLOGAN)}</strong></p>
    <p>Análisis político independiente basado en fuentes públicas, críticas cruzadas entre dirigentes y datos oficiales (INDEC, BCRA, OPC, FMI, SIPA).</p>
    <h2>Gestión Actual (2023–2027)</h2>
    <p><a href="/gestion/2023-2027">Ver análisis macroeconómico completo: herencia 2023, ancla cambiaria, inflación en dólares, superávit fiscal y empleo</a></p>
    <h2>Dirigentes analizados (${politicians.length})</h2>
    <ul>${politicians.map((p) => `<li><a href="/perfiles/${escHtml(p.id)}">${escHtml(p.name)} — ${escHtml(p.role || p.party || '')}</a></li>`).join('')}</ul>
  `;
  const homeFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: '¿Qué es A Quién Voto (aquienvoto.com.ar)?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${SLOGAN}. Es una plataforma independiente de análisis político en Argentina que reúne posturas verificables, archivo histórico, críticas cruzadas y chequeo con datos oficiales de 18 dirigentes y la gestión actual.`,
        },
      },
      {
        '@type': 'Question',
        name: '¿Quién financia aquienvoto.com.ar?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Es un proyecto 100% independiente sin financiamiento de partidos políticos, empresas ni organismos estatales.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cómo se verifican las declaraciones y críticas?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Las críticas parten de los propios cruces entre dirigentes políticos y se contrastan con datos oficiales verificables (INDEC, BCRA, OPC, FMI, SIPA, Boletín Oficial y Chequeado). Además, cualquier ciudadano puede solicitar revisión de una afirmación.',
        },
      },
    ],
  };
  const homeWebsite = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_ORIGIN,
    inLanguage: 'es-AR',
    description: `${SLOGAN}. Análisis político independiente en Argentina.`,
  };
  writeRouteHtml(
    '/',
    renderPageHtml(template, {
      title: 'A Quién Voto · Análisis político independiente Análisis político independiente',
      description: `¿A quién voto en Argentina? ${SLOGAN}. Posturas verificadas, chequeo de datos oficiales y análisis de la Gestión Actual y ${politicians.length} dirigentes.`,
      canonicalPath: '/',
      jsonLdList: [homeWebsite, orgSchema, homeFaq],
      bodyHtml: homeBody,
    }),
  );

  // 3. Rutas de cada dirigente (/perfiles/<id>)
  for (const pol of politicians) {
    const url = `${SITE_ORIGIN}/perfiles/${pol.id}`;
    const photo = resolvePhotoAbs(pol);
    const fallacies = Array.isArray(pol.analysis?.fallacies) ? pol.analysis.fallacies : [];
    const personSchema = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: pol.name,
      jobTitle: pol.role || undefined,
      affiliation: pol.party ? { '@type': 'Organization', name: pol.party } : undefined,
      image: photo,
      url,
      description: truncate(pol.analysis?.executiveSummary || pol.bio || `${pol.name} — ficha verificable en A Quién Voto`, 300),
    };
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Dirigentes', item: `${SITE_ORIGIN}/perfiles` },
        { '@type': 'ListItem', position: 3, name: pol.name, item: url },
      ],
    };
    const claimReviews = fallacies.slice(0, 5).map((f) =>
      buildClaimReview({
        claim: f.claim || f.title || '',
        verdict: f.verdict || f.category || 'Dato contrastado',
        explanation: f.shortDebunk || f.debunk || f.reality || '',
        itemReviewedName: pol.name,
        url,
      }),
    );

    writeRouteHtml(
      `/perfiles/${pol.id}`,
      renderPageHtml(template, {
        title: `${pol.name}: propuestas, postura económica, archivo y chequeos | A Quién Voto`,
        description: `${pol.name} (${pol.role || pol.party || 'Dirigente argentino'}): 6 ejes analizados, archivo y ${fallacies.length} chequeos con datos oficiales. ${SLOGAN}.`,
        canonicalPath: `/perfiles/${pol.id}`,
        imageUrl: photo,
        jsonLdList: [personSchema, breadcrumb, ...claimReviews],
        bodyHtml: buildPoliticianBodyHtml(pol),
      }),
    );
  }

  // 4. Rutas de Gestiones (/gestion/<period>)
  for (const g of GESTIONES) {
    const url = `${SITE_ORIGIN}/gestion/${g.id}`;
    const articleSchema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: g.title,
      description: g.subtitle,
      dateModified: TODAY,
      inLanguage: 'es-AR',
      author: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
      mainEntityOfPage: url,
    };
    const claimReviews = (g.analyses || []).map((a) =>
      buildClaimReview({
        claim: a.claim,
        verdict: a.badge,
        explanation: a.shortDebunk,
        itemReviewedName: g.title,
        url,
      }),
    );
    writeRouteHtml(
      `/gestion/${g.id}`,
      renderPageHtml(template, {
        title: `${g.title} · Análisis económico y datos oficiales | A Quién Voto`,
        description: `${g.subtitle} ${SLOGAN}. Datos oficiales de INDEC, BCRA, OPC, FMI y SIPA.`,
        canonicalPath: `/gestion/${g.id}`,
        jsonLdList: [articleSchema, ...claimReviews],
        bodyHtml: buildGestionBodyHtml(g),
      }),
    );
  }

  // 5. Brújula ¿A quién voto? y Comparador cara a cara (15 duelos más buscados)
  const polById = Object.fromEntries(politicians.map((p) => [p.id, p]));
  writeRouteHtml(
    '/brujula',
    renderPageHtml(template, {
      title: 'Test ¿A quién voto? Hacé el test político verificable | A Quién Voto',
      description: `Respondé 8 preguntas sobre economía, trabajo, tarifas, educación y seguridad y descubrí con qué dirigentes argentinos coincidís más. ${SLOGAN}.`,
      canonicalPath: '/brujula',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Test: ¿A quién voto?</h1><p><strong>${escHtml(SLOGAN)}</strong></p><ol>${COMPASS_QUESTIONS.map((q) => `<li><strong>${escHtml(q.axis)}:</strong> ${escHtml(q.question)}</li>`).join('')}</ol>`,
    }),
  );

  writeRouteHtml(
    '/mapa',
    renderPageHtml(template, {
      title: 'Mapa ideológico 2D y votos reales en leyes clave | A Quién Voto',
      description: `Visualizá dónde se ubica cada uno de los 18 dirigentes argentinos en el mapa de tendencias y cómo votaron en Ley Bases, DNU 70/2023, Jubilaciones, Universidades, Ganancias y FMI. ${SLOGAN}.`,
      canonicalPath: '/mapa',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Mapa ideológico 2D y votos reales en leyes clave de Argentina</h1><p><strong>${escHtml(SLOGAN)}</strong></p><p>Mapa de cuadrantes interactivo de los ${politicians.length} dirigentes argentinos y registro verificable de votos en leyes clave del Congreso y decretos del Poder Ejecutivo.</p>`,
    }),
  );

  writeRouteHtml(
    '/punto-ciego',
    renderPageHtml(template, {
      title: 'Punto Ciego Argentino · Lo que tu burbuja no te mostró | A Quién Voto',
      description: `Hechos políticos y económicos que un polo cubre y el otro omite en Argentina, contrastados con el dato oficial verificable. ${SLOGAN}.`,
      canonicalPath: '/punto-ciego',
      jsonLdList: [
        orgSchema,
        ...BLINDSPOT_ITEMS.map((it) =>
          buildClaimReview({
            claim: it.title,
            verdict: it.blindspotSide === 'oficialismo' ? 'Punto ciego oficialista' : 'Punto ciego opositor',
            explanation: it.officialFact,
            itemReviewedName: 'Cobertura mediática argentina',
            url: `${SITE_ORIGIN}/punto-ciego`,
          }),
        ),
      ],
      bodyHtml: `<h1>Punto Ciego Argentino · Lo que tu burbuja no te mostró</h1><p><strong>${escHtml(SLOGAN)}</strong></p>${BLINDSPOT_ITEMS.map((it) => `<article><h2>${escHtml(it.title)}</h2><p>${escHtml(it.officialFact)}</p></article>`).join('')}`,
    }),
  );

  writeRouteHtml(
    '/justicia',
    renderPageHtml(template, {
      title: 'Expediente Judicial · Causas, procesamientos y condenas | A Quién Voto',
      description: `Registro judicial independiente de presidentes, expresidentes y principales dirigentes argentinos, diferenciando condenas firmes, condenas apeladas, causas en trámite y sobreseimientos. ${SLOGAN}.`,
      canonicalPath: '/justicia',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Expediente Judicial de Presidentes y Dirigentes</h1><p><strong>${escHtml(SLOGAN)}</strong></p>${JUDICIAL_PROFILES.map((p) => `<section><h2>${escHtml(p.name)}</h2><ul>${p.cases.map((c) => `<li><strong>${escHtml(JUDICIAL_STATUS[c.status]?.label || c.status)}:</strong> ${escHtml(c.caseName)} — ${escHtml(c.summary)} (${escHtml(c.source)})</li>`).join('')}</ul></section>`).join('')}`,
    }),
  );

  writeRouteHtml(
    '/historia',
    renderPageHtml(template, {
      title: 'Mapa de Personajes de la Historia Argentina | A Quién Voto',
      description: `Figuras históricas políticas, militares, económicas y científicas que moldearon la Argentina actual — para bien o para mal — con resúmenes verificables. ${SLOGAN}.`,
      canonicalPath: '/historia',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Mapa de Personajes de la Historia Argentina</h1><p><strong>${escHtml(SLOGAN)}</strong></p><ul>${HISTORICAL_FIGURES.map((f) => `<li><strong>${escHtml(f.name)} (${escHtml(f.years)}):</strong> ${escHtml(f.summary)}</li>`).join('')}</ul>`,
    }),
  );

  writeRouteHtml(
    '/comparar',
    renderPageHtml(template, {
      title: 'Comparador cara a cara de candidatos argentinos | A Quién Voto',
      description: `Compará lado a lado las propuestas, medidas y datos oficiales de los 18 principales dirigentes argentinos. ${SLOGAN}.`,
      canonicalPath: '/comparar',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Comparador cara a cara de candidatos argentinos</h1><ul>${TOP_COMPARISONS.map(([a, b]) => `<li><a href="/comparar/${a}-vs-${b}">${escHtml(polById[a]?.name || a)} vs. ${escHtml(polById[b]?.name || b)}</a></li>`).join('')}</ul>`,
    }),
  );

  for (const [idA, idB] of TOP_COMPARISONS) {
    const pA = polById[idA];
    const pB = polById[idB];
    if (!pA || !pB) continue;
    const slug = `${idA}-vs-${idB}`;
    const url = `${SITE_ORIGIN}/comparar/${slug}`;
    const cmpFaq = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `¿En qué se diferencian ${pA.name} y ${pB.name} en economía y Estado?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${pA.name}: ${truncate(pA.analysis?.axes?.[0]?.summary || pA.analysis?.axes?.[0]?.stance || pA.bio || '', 220)} | ${pB.name}: ${truncate(pB.analysis?.axes?.[0]?.summary || pB.analysis?.axes?.[0]?.stance || pB.bio || '', 220)}`,
          },
        },
      ],
    };
    const body = `
      <h1>${escHtml(pA.name)} vs. ${escHtml(pB.name)}: diferencias y propuestas verificables</h1>
      <p><em>${escHtml(SLOGAN)}</em></p>
      <section><h2>${escHtml(pA.name)} (${escHtml(pA.role || pA.party || '')})</h2><p>${escHtml(pA.analysis?.executiveSummary || pA.bio || '')}</p></section>
      <section><h2>${escHtml(pB.name)} (${escHtml(pB.role || pB.party || '')})</h2><p>${escHtml(pB.analysis?.executiveSummary || pB.bio || '')}</p></section>
    `;
    writeRouteHtml(
      `/comparar/${slug}`,
      renderPageHtml(template, {
        title: `${pA.name} vs. ${pB.name}: diferencias, propuestas y datos oficiales | A Quién Voto`,
        description: `Comparativa cara a cara entre ${pA.name} y ${pB.name} en economía, trabajo, educación, seguridad e institucionalidad. ${SLOGAN}.`,
        canonicalPath: `/comparar/${slug}`,
        jsonLdList: [orgSchema, cmpFaq],
        bodyHtml: body,
      }),
    );
  }

  writeRouteHtml(
    '/chequeos',
    renderPageHtml(template, {
      title: 'Chequeos Recientes al Presidente · Entrevistas y datos oficiales | A Quién Voto',
      description: `Verificación rápida de las últimas entrevistas y discursos del Presidente contrastados contra fuentes primarias oficiales (INDEC, BCRA, OPC, Boletín Oficial). ${SLOGAN}.`,
      canonicalPath: '/chequeos',
      jsonLdList: [
        orgSchema,
        ...RECENT_FACTCHECKS.slice(0, 6).map((c) =>
          buildClaimReview({
            claim: c.quote,
            verdict: FACTCHECK_VERDICTS[c.verdict]?.label || c.verdict,
            explanation: c.summary,
            itemReviewedName: c.politicianName || 'Javier Milei',
            url: `${SITE_ORIGIN}/chequeos`,
          }),
        ),
      ],
      bodyHtml: `<h1>Chequeos Recientes al Presidente</h1><p><strong>${escHtml(SLOGAN)}</strong></p><ul>${RECENT_FACTCHECKS.map((c) => `<li><strong>[${escHtml(FACTCHECK_VERDICTS[c.verdict]?.label || c.verdict)}] ${escHtml(c.dateLabel)} (${escHtml(c.mediaOutlet)}):</strong> ${escHtml(c.quote)} — ${escHtml(c.summary)} (${escHtml(c.sources)})</li>`).join('')}</ul>`,
    }),
  );

  // 6. Metodología, Perfiles y Videos
  writeRouteHtml(
    '/metodologia',
    renderPageHtml(template, {
      title: 'Cómo funciona · Metodología abierta y verificable | A Quién Voto',
      description: `${SLOGAN}. Conocé cómo verificamos declaraciones, críticas cruzadas entre dirigentes y datos oficiales en aquienvoto.com.ar.`,
      canonicalPath: '/metodologia',
      jsonLdList: [orgSchema, homeFaq],
      bodyHtml: `<h1>Cómo funciona A Quién Voto</h1><p><strong>${escHtml(SLOGAN)}</strong></p><p>Las críticas se basan en los cruces públicos entre los propios dirigentes y se contrastan con fuentes primarias oficiales (INDEC, BCRA, Presupuesto Abierto, OPC, IARAF, FMI, SIPA y CSJN). Para seguimiento nominal del Congreso Nacional (257 Diputados y 72 Senadores), visitá nuestro portal hermano <a href="https://votoclaro.com.ar">votoclaro.com.ar</a>.</p>`,
    }),
  );

  writeRouteHtml(
    '/perfiles',
    renderPageHtml(template, {
      title: `Dirigentes políticos argentinos (${politicians.length} fichas verificables) | A Quién Voto`,
      description: `${SLOGAN}. Compará posturas, propuestas, archivo y datos oficiales de los ${politicians.length} principales dirigentes argentinos.`,
      canonicalPath: '/perfiles',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Dirigentes políticos argentinos</h1><ul>${politicians.map((p) => `<li><a href="/perfiles/${escHtml(p.id)}">${escHtml(p.name)} — ${escHtml(p.role || '')}</a></li>`).join('')}</ul>`,
    }),
  );

  writeRouteHtml(
    '/videos',
    renderPageHtml(template, {
      title: 'Informes en video verificables | A Quién Voto',
      description: `${SLOGAN}. Informes documentales en video sobre economía, gestión actual y dirigentes argentinos con fuentes oficiales.`,
      canonicalPath: '/videos',
      jsonLdList: [orgSchema],
      bodyHtml: `<h1>Informes en video verificables</h1><p>${escHtml(SLOGAN)}. Todos los videos están disponibles en YouTube, X, TikTok e Instagram.</p>`,
    }),
  );

  console.log(
    `[SEO/AEO] Generados robots.txt, sitemap.xml, llms.txt, llms-full.txt y ${
      1 + politicians.length + GESTIONES.length + 6 + TOP_COMPARISONS.length
    } páginas HTML prerrenderizadas con JSON-LD.`,
  );
}

main();
