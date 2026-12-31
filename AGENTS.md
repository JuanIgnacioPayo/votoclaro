---
description: Reglas editoriales, de verificación de fuentes, marca pública, seguridad y UX obligatorias para A Quién Voto (aquienvoto.com.ar).
---

# Reglas Editoriales y de Calidad — A Quién Voto (`aquienvoto.com.ar`)

Aplicar estas invariantes en cualquier creación o edición de contenido, expedientes, datos, UI o pipelines de este repositorio (ver detalle ampliado en `docs/EDITORIAL_QUALITY_GATES.md`).

## 1. Atribución estricta y fuentes verificables
- **Alertas (`signal: "alerta"`):** solo pueden señalar contradicciones propias, causas judiciales propias, promesas incumplidas de su propia gestión o críticas documentadas a sus propuestas. **Nunca** etiquetar como `alerta` de un dirigente opositor cifras negativas del gobierno nacional o local actual (esas van en `src/data/gestiones.js` o redactadas como crítica suya con señal `mixto`).
- **Cero afirmaciones sin fuente y cero meta-texto interno:** no publicar tarjetas sin respaldo verificable ni filtrar frases internas como *"en el cuaderno"*, *"el cuaderno carece"*, *"dato oficial faltante"* o *"faltan series oficiales"* hacia la interfaz pública.
- **Cero duplicados y emparejamiento exacto:** cada eje en `src/data/compassEvidence.js` debe tener texto único. Al cruzar tarjetas con evidencia, exigir coherencia de años y coincidencia exacta de tokens (nunca subcadenas numéricas como `3%` en `98,3%`).
- **Equilibrio 50/50 y acento rioplatense en resúmenes de audio:** ningún resumen puede ser benevolente ni sesgado hacia un solo lado; debe sostener un balance aproximado **50% logros/argumentos a favor y 50% críticas/deudas/controversias verificables**. Si faltan fuentes en cualquiera de los dos lados, buscar fuentes nuevas antes de grabar. Usar siempre voces en **español rioplatense (`es-AR`)**, nunca español de España ni mexicano.
- **Protocolo de fuentes primarias (desintermediación de Chequeado y fact-checkers similares):** ante cualquier dato originado en Chequeado o plataformas de verificación similares (`Reverso`, `Factchequeado`, `AFP Factual`, `Verificado`), **no citarlo directamente como primera opción**: (1) rastrear las **fuentes primarias** que cita (INDEC, BCRA, Presupuesto Abierto / Secretaría de Hacienda, OPC, IARAF, CIJ, CSJN, Boletín Oficial, Congreso, SRT, CIN, Oficina Anticorrupción) y replicar/verificar el análisis de forma independiente; (2) si se confirma el resultado, citar exclusivamente esas fuentes primarias; (3) si no aparecen las mismas fuentes, buscar fuentes independientes alternativas; (4) solo citar a Chequeado o fact-checkers como **último recurso** si no existe ninguna otra fuente primaria o alternativa disponible.

## 2. Test «¿A quién voto?» (`thesesBank.js` + `akinatorEngine.js`)
- Basado en **tesis atómicas concretas** (*A favor / En contra / Matizado*) ancladas en agenda ciudadana real (encuestas públicas como UdeSA / Zuban Córdoba) y votos/fuentes verificables.
- Si un dirigente no tiene postura o voto documentado en una tesis/eje, marcar `null` / `hasEvidence: false` — **nunca** sumar coincidencia falsa ni permitir que 1–2 datos sueltos superen a dirigentes con alta cobertura (mantener suavizado bayesiano).
- Toda funcionalidad analítica en ajuste debe mostrar `<BetaTrainingNotice />`.

## 3. Marca pública, privacidad y seguridad
- **Marca visible:** usar siempre **«A Quién Voto»** (`aquienvoto.com.ar`) en toda UI, metadatos SEO/AEO y tarjetas compartibles. Nunca mostrar `VotoClaro` en texto público.
- **Privacidad:** nunca exponer nombre personal, alias ni correo del administrador en `src/`, `public/` o `dist/`.
- **Firestore:** validar en `firestore.rules` cualquier colección o campo público nuevo y sincronizar `public/seed/top9-candidates.json` con Firestore cuando se corrijan expedientes.

## 4. Estándares de UX y Responsive
- Aprovechar el ancho real en escritorio (`max-w-6xl` / `max-w-7xl`) y evitar textos truncados o botones asimétricos en móvil.
- En `/perfiles/:id`, mantener el nombre y foto del candidato visible en `TopNav.jsx` y resaltar con scroll suave el fragmento relevante al profundizar desde una tarjeta.
- Mantener **«Solicitar revisión»** automatizado en 1 solo clic (`ClaimFeedbackBar.jsx`).

## 5. Verificación obligatoria antes de publicar
- Correr siempre `npm run build` (que ejecuta automáticamente `npm run qa` → `scripts/quality-gate.mjs`) y verificar `0 errores bloqueantes` antes de commitear y pushear (`git -c http.sslBackend=openssl push origin main` en Windows).
