---
name: votoclaro-collage-motion
description: >-
  Crea y mejora Shorts verticales 9:16 de periodismo político verificable para VotoClaro
  con estética Documentary Collage Motion (HyperFrames + GSAP Speed-Graph, entradas físicas,
  Speed-Blur Seam Law, recortes de prensa y subrayado verificable, Foley procedural y acabado
  analógico Look A 10fps CRT o Look B 12fps Archivo/Pergamino). Usar al crear piezas insignia
  (ej. Guillermo Moreno) o mejorar el motor automático de video en `automation/`.
---

# VotoClaro — Documentary Collage Motion Studio

Adaptación especializada para **VotoClaro** del estándar *Documentary Collage Motion* (*Vox / EarnEdits / 99phx/documentary-collage-motion*), optimizada para **periodismo cívico argentino verificable a costo $0** (tanto en piezas insignia desde Antigravity como en el pipeline automático de GitHub Actions).

## 1. Principios Editoriales + Visuales No Negociables

1. **Cero "Slide Slop" de PowerPoint:**
   - Prohibido usar tarjetas UI estáticas (`border-left`, badges pill, muros de párrafos de 20 segundos o fondos lisos monocromáticos).
   - Prohibido usar fade-ins planos (`opacity: 0 → 1`) como entrada por defecto.
2. **Ritmo de Retención (Shorts 9:16):**
   - Cada Short de **25–45 segundos** debe dividirse en **8–12 beats visuales distintos** (`1.8s–3.5s` por beat), alternando mundos táctiles (nunca repetir la misma superficie dos beats seguidos).
   - **Tipografía hero ultra-concisa:** `1–4 palabras` de alto impacto por beat (`Oswald` Condensed All-Caps, `Playfair Display` Italic, `Inter` Bold, `Space Mono`), más las **citas textuales verificables** destacadas con subrayado marcador en vivo sobre recorte de diario/expediente.
   - **Trazabilidad cívica limpia:** citar siempre el medio/fuente real en tipografía de archivo (`Space Mono`, etiqueta de expediente o pie de recorte), jamás inventar citas ni fechas.
3. **Entradas Físicas y Ley Speed-Blur Seam:**
   - Alternar **Rise Snap** (`power4.out`), **Heavy Drop + 3f `#cam` Shake** (`power3.in` + `bounce.out`), **3D Perspective Toss**, **Brush / Highlighter Clip-Path Reveal** (`expo.out`), **Stop-Motion Broadsheet Swap** (`steps(1)` cada `0.38s`) y **Stamp Pop** (`back.out(1.8)`).
   - Cada corte respeta **Speed-Blur Seam Law**: salida acelerada (`power3.in` + `blur(14px)` en `0.20s`) emparejada con llegada desacelerada (`power4.out` + `blur(14px→0)` en `0.24s`).
   - **Movimiento vivo continuo:** nunca congelar una escena después de `0.4s`; continuar con drift sutil de cámara (`scale 1.00 → 1.06` o `1.08 → 1.01`).
4. **Diseño Sonoro Foley ($0) + Mix `-14 LUFS`:**
   - Mezclar la locución argentina (`edge-tts` `es-AR-TomasNeural` / `es-AR-ElenaNeural`) con efectos Foley procedurales (`automation/foley_synth.py`: `whoosh`, `paper_rip`, `stamp_slam`, `marker_slash`, `typewriter`, `page_flip`, `thud`, `crinkle`) y una cama documental sutil con *ducking* automático bajo la voz.
5. **Acabado Analógico Forense (`automation/style_grade.py`):**
   - **Look A (Default VotoClaro — Editorial Archival CRT, 10fps):** micro-suavizado óptico `0.38px`, aberración cromática RGB sutil, scanlines sinusoidales 240p (`depth=0.132`), halation suave y grano 35mm (`σ=3.4`). Ideal para política actual, economía, datos y archivo televisivo.
   - **Look B (Archivo Histórico / Pergamino, 12fps):** cálido sepia-ámbar, vinheta radial acentuada, textura de papel en `Multiply`, cero scanlines. Ideal para piezas de *Archivo vs Presente* o historia política.

## 2. Arquitectura Automática en `automation/`

| Módulo | Función |
| --- | --- |
| `automation/script_gen.py` | Genera `guion_locucion`, `citas_verificables` y `visual_beats` (8–12 beats estructurados con `archetype`, `hero_text`, `sub_text`, `highlight_phrase`, `stamp_text`, `sfx`). |
| `automation/tactile_assets.py` | Genera proceduralmente texturas reales (4 hojas *broadsheet/ledger* rotadas para Stop-Motion Swap, papel prensa, papel oscuro texturizado, pergamino y polaroids de archivo). |
| `automation/foley_synth.py` | Sintetiza WAV procedural de Foley + cama sutil y mezcla con la locución usando FFmpeg (`loudnorm` a `-14 LUFS`, *sidechain ducking*). |
| `automation/collage_renderer.py` | Construye un proyecto **HyperFrames (`720×1280`, `30fps`, `data-motion-blur="on"`)** con GSAP 3 + tipografías bundled (`Oswald`, `Playfair Display`, `Inter`, `Space Mono`), ejecuta `hyperframes lint` + `hyperframes render` y aplica `style_grade.py` + subtítulos `.ass` quemados en zona segura. |
| `automation/style_grade.py` | Aplica acabado analógico calibrado **Look A (10fps CRT)** o **Look B (12fps Archivo)** manteniendo duración exacta sincronizada al audio. |

## 3. Reglas Técnicas HyperFrames (Cero Errores de Lint)

- Siempre `data-motion-blur="on"`, `data-fps="30"`, `data-width="720"`, `data-height="1280"`.
- Animar exclusivamente propiedades GPU (`x`, `y`, `scale`, `rotation`, `rotationX`, `rotationY`, `opacity`, `clipPath`, `filter`) — nunca `top`/`left`.
- Evitar duplicar `<img src="...">` idénticos en la misma composición: usar CSS `background: url(...)`.
- Si un elemento comienza oculto (`opacity: 0`), incluir `opacity: 1` explícitamente tanto en `from` como en `to` (o `tl.set(el, { opacity: 1 }, t)`) para evitar bugs de *cold-seek* multi-worker.
- Alinear cortes a múltiplos limpios (`10fps` → `0.10s` / `12fps` → `0.0833s`) y redondear hacia abajo `0.005s` en sub-cortes internos.
- Validar siempre con `npx hyperframes lint` (`0 errors, 0 warnings`) y revisar visualmente el `.mp4` final antes de publicar.
