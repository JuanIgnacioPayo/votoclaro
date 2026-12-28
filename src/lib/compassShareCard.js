/**
 * Genera una tarjeta editorial PNG (1080×1350 — formato Instagram / WhatsApp)
 * con el resultado del usuario en la Brújula «¿A quién voto?».
 * 100% del lado del cliente ($0 de servidor).
 */

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateCompassCardBlob({
  matches = [],
  answeredCount = 8,
  axisLabels = {},
  archetype = null,
}) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fondo degradado oscuro editorial
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#05070d');
  bg.addColorStop(0.5, '#0b1222');
  bg.addColorStop(1, '#070a14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Halo sutil superior
  const glow = ctx.createRadialGradient(W * 0.5, 160, 40, W * 0.5, 160, 520);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 680);

  // Badge superior
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, 290, 74, 500, 52, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A QUIÉN VOTO · AQUIENVOTO.COM.AR', W / 2, 108);

  // Título principal
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(archetype ? `${archetype.emoji} ${archetype.title}` : 'Mi Brújula ¿A quién voto?', W / 2, 204);

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    archetype ? archetype.tagline : 'Sin baits, sin fakes, sin mentiras ni manipulaciones',
    W / 2,
    252,
  );

  // Subtítulo
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`TOP 3 COINCIDENCIAS (${answeredCount}/8 EJES VERIFICADOS)`, W / 2, 326);

  // Tarjetas Top 3
  const top3 = matches.slice(0, 3);
  const avatars = await Promise.all(top3.map((m) => loadImage(`/avatars/${m.id}.jpg?v=2`)));

  let y = 368;
  for (let i = 0; i < top3.length; i += 1) {
    const m = top3[i];
    const cardH = 232;
    const cardX = 72;
    const cardW = W - 144;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.strokeStyle = i === 0 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = i === 0 ? 3 : 2;
    roundRect(ctx, cardX, y, cardW, cardH, 28);
    ctx.fill();
    ctx.stroke();

    // Foto circular
    const img = avatars[i];
    const cx = cardX + 102;
    const cy = y + cardH / 2;
    const r = 68;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (img) {
      const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, cx - dw / 2, cy - r, dw, dh);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.strokeStyle = i === 0 ? '#38bdf8' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Texto del candidato
    const tx = cardX + 200;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`#${i + 1}`, tx, y + 60);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    const displayName = (m.pol?.name || m.id).slice(0, 26);
    ctx.fillText(displayName, tx + 44, y + 60);

    // Porcentaje a la derecha
    ctx.textAlign = 'right';
    ctx.fillStyle = i === 0 ? '#38bdf8' : '#e2e8f0';
    ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${m.pct}%`, cardX + cardW - 36, y + 68);

    // Barra de progreso
    const barX = tx;
    const barY = y + 92;
    const barW = cardW - 236;
    const barH = 18;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, barX, barY, barW, barH, 9);
    ctx.fill();

    ctx.fillStyle = i === 0 ? '#38bdf8' : '#7dd3fc';
    roundRect(ctx, barX, barY, Math.max(18, (barW * m.pct) / 100), barH, 9);
    ctx.fill();

    // Ejes de coincidencia
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    const axesStr = (m.closestAxes || [])
      .slice(0, 2)
      .map((a) => axisLabels[a] || a)
      .join(' · ');
    ctx.fillText(`Mayor coincidencia: ${axesStr}`, tx, y + 154);

    if (m.sourcesCount > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`Respaldado en ${m.sourcesCount} fuentes públicas + votos en leyes clave`, tx, y + 190);
    }

    y += cardH + 26;
  }

  // Pie viral
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Hacé tu propio diagnóstico gratis en 1 minuto:', W / 2, 1216);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('aquienvoto.com.ar/brujula', W / 2, 1268);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
