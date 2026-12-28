# Reglas de Calidad Editorial y Técnica — A Quién Voto (`aquienvoto.com.ar`)

Este documento registra los errores reales detectados en producción durante el desarrollo de **A Quién Voto** para evitar que vuelvan a repetirse al generar nuevos contenidos, incorporar dirigentes o actualizar análisis desde NotebookLM / automatizaciones.

> **Ejecución automática:** corré `npm run qa` (ejecuta `scripts/quality-gate.mjs`) antes de publicar cualquier cambio o actualización de expedientes.

---

## 1. Atribución estricta de alertas (`keyMeasures` con `signal: "alerta"`)
- **Error histórico:** Al analizar a un dirigente opositor (ej. Guillermo Moreno, Martín Lousteau, Juan Grabois, Nicolás del Caño, César Biondini), el generador incluía cifras negativas de la gestión nacional actual (caída SIPA/CEPA 2023–2025, deuda flotante de salud, pobreza INDEC 2026, vetos del Ejecutivo) marcadas con etiqueta roja `ALERTA`, haciendo parecer que eran faltas del dirigente opositor.
- **Regla obligatoria:**
  - Una tarjeta `ALERTA` en la ficha de un dirigente **solo** puede señalar contradicciones propias, causas judiciales propias, promesas incumplidas de su propia gestión o críticas documentadas hacia su propia propuesta/actuación.
  - Los datos negativos de la gestión nacional actual van en **Gestión Actual (2023–2027)** (`src/data/gestiones.js`). Si un opositor los cita para criticar al Gobierno, debe redactarse explícitamente como postura/crítica suya (`"Cuestiona..."`, `"Denuncia..."`) con señal `mixto` o `favorable`, nunca `alerta`.

## 2. Cero afirmaciones sin fuente y cero meta-texto interno
- **Error histórico:** Aparecían tarjetas y líneas de evidencia con textos internos como *"faltan series oficiales en cuaderno"*, *"Dato oficial faltante en el cuaderno"*, *"el cuaderno carece de..."* o alertas editoriales redactadas sin una fuente que las sostenga.
- **Regla obligatoria:**
  - **Nunca publicar** afirmaciones o alertas sin respaldo documental verificable.
  - **Prohibido** filtrar jerga interna del pipeline (*"en el cuaderno"*, *"en el archivo consultado"*, *"dato oficial faltante"*) hacia la interfaz pública.
  - Cuando un dirigente genuinamente no tiene definiciones propias en un eje/tesis, se marca `hasEvidence: false` (o `null` en `THESES_MATRIX`) para bloquear coincidencias falsas, sin inventar contenido de relleno.

## 3. Emparejamiento preciso de fuentes y cero duplicados
- **Error histórico:**
  - Un mismo resumen económico se repetía en 3 o 4 ejes distintos (ej. Llaryora, Villarruel).
  - Al emparejar fuentes por palabra clave suelta (`"déficit"` o `"3%"` dentro de `"98,3%"`), una tarjeta de 2009 mostraba evidencia de OPC 2025 o una alerta de meta `60/40` mostraba datos de CSIRA.
- **Regla obligatoria:**
  - Cada uno de los ejes en `src/data/compassEvidence.js` debe tener texto **100% único** (cero duplicados dentro del mismo dirigente).
  - El emparejamiento de fuentes en tarjetas exige **coherencia de años** (si la tarjeta menciona un año, se descarta evidencia de otros años) y **al menos 2 coincidencias exactas de tokens** (nunca subcadenas numéricas).
  - Ninguna línea de `evidence[]` puede duplicarse en dos tarjetas del mismo eje.

## 4. Rigor matemático del Test «¿A quién voto?» (`thesesBank.js` + `akinatorEngine.js`)
- **Errores históricos:**
  - Preguntas demasiado abstractas con opciones `+1` redactadas como "sentido común universal" (ej. *"universidad gratuita con auditorías"*) empujaban a votantes no-liberales hacia candidatos liberales.
  - Dirigentes con 1 o 2 tesis documentadas podían empatar o superar a dirigentes con 10 coincidencias verificadas.
- **Reglas obligatorias:**
  - Usar **tesis atómicas concretas** (*A favor / En contra / Matizado*) calibradas con encuestas públicas de agenda ciudadana argentina (UdeSA ESPOP / Zuban Córdoba) y votos nominales reales del Congreso.
  - Ejecutar `node scripts/audit-theses.mjs`: solo activar tesis con **cobertura suficiente** y **división real (`+1` y `-1`)** entre los dirigentes.
  - Mantener **suavizado bayesiano por cobertura** y **exclusión de celdas `null`** para que la falta de fuentes jamás genere falsos positivos.
  - Toda herramienta analítica en ajuste debe mostrar el aviso visible **`<BetaTrainingNotice />`**.

## 5. Marca pública, privacidad y seguridad
- **Regla de marca:** Toda la interfaz pública, metadatos SEO/AEO y tarjetas compartibles deben decir **«A Quién Voto»** (`aquienvoto.com.ar`), nunca el nombre interno del repo (`VotoClaro`).
- **Privacidad:** Jamás exponer nombre personal, alias ni correo personal del administrador en `src/`, `public/` ni `dist/`.
- **Seguridad:** Todo nuevo campo en colecciones públicas de Firestore (`revision_requests`, `newsletter_subscribers`, `claim_feedback`, `ideology_overrides`) debe validarse estrictamente en `firestore.rules`.

## 6. Estándares de UX y Responsive (PC + Móvil)
- Aprovechar el ancho real en escritorio (`max-w-6xl` / `max-w-7xl`), evitar columnas angostas con espacio negro muerto a los costados.
- En móvil, evitar textos truncados en botones principales y usar grillas simétricas (`grid-cols-2`) para controles de navegación.
- En `/perfiles/:id`, mostrar el candidato activo en el navbar superior fijo (`TopNav.jsx`) para no perder contexto al scrollear.
- Al profundizar desde una tarjeta, hacer scroll suave automático y resaltar (`<mark>`) el fragmento relevante.
- El botón **«Solicitar revisión»** debe funcionar en **1 solo clic** sin fricción, enviando al filtro automático en el VPS y mostrando feedback inmediato.
