/**
 * Generador cliente (HTML5 Canvas) de activos gráficos HD oficiales de A Quién Voto
 * listos para subir como foto de perfil y portadas en YouTube, TikTok, Instagram y X.
 */

function downloadCanvas(canvas, filename) {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function drawEditorialBackground(ctx, w, h) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#070B14');
  grad.addColorStop(0.55, '#0F172A');
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Grilla sutil editorial
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const step = Math.max(32, Math.round(w / 28));
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Halo dorado sutil
  const radial = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.52);
  radial.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
  radial.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);
}

/** Foto de perfil cuadrada 1080×1080 (YouTube, TikTok, Instagram, X) */
export function downloadProfileAvatarPng() {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  drawEditorialBackground(ctx, size, size);

  // Borde circular seguro (las 4 redes recortan en círculo)
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  // Badge superior
  ctx.fillStyle = '#FACC15';
  const pillW = 340;
  const pillH = 58;
  const pillX = (size - pillW) / 2;
  const pillY = 235;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 29);
  ctx.fill();

  ctx.fillStyle = '#070B14';
  ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DATOS OFICIALES', size / 2, pillY + pillH / 2 + 1);

  // Monograma VC grande
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 310px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('VC', size / 2, 540);

  // Marca completa abajo
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 84px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('VOTOCLARO', size / 2, 745);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 34px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('PERIODISMO VERIFICABLE', size / 2, 815);

  downloadCanvas(canvas, 'votoclaro-perfil-1080x1080.png');
}

/** Banner YouTube 2560×1440 (contenido principal centrado en la zona segura 1546×423) */
export function downloadYouTubeBannerPng() {
  const w = 2560;
  const h = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  drawEditorialBackground(ctx, w, h);

  // Franjas amarillas editoriales en la zona segura
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(540, 560, 14, 320);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // Badge superior
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.roundRect(590, 562, 470, 54, 27);
  ctx.fill();
  ctx.fillStyle = '#070B14';
  ctx.font = '800 26px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('PERIODISMO DE DATOS · ARGENTINA', 622, 590);

  // Título principal
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 132px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('VOTOCLARO', 588, 705);

  // Subtítulo editorial
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 44px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('El dato oficial vs. la película completa · Todas las fuentes en votoclaro-app.web.app', 590, 815);

  downloadCanvas(canvas, 'votoclaro-youtube-banner-2560x1440.png');
}

/** Portada X / Twitter 1500×500 */
export function downloadXBannerPng() {
  const w = 1500;
  const h = 500;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  drawEditorialBackground(ctx, w, h);

  // Barra lateral dorada
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(140, 120, 12, 260);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.roundRect(185, 122, 430, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#070B14';
  ctx.font = '800 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('PERIODISMO VERIFICABLE · ARGENTINA', 210, 145);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 112px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('VOTOCLARO', 182, 248);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '600 32px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('El dato oficial vs. la película completa · votoclaro-app.web.app', 185, 342);

  downloadCanvas(canvas, 'votoclaro-x-portada-1500x500.png');
}
