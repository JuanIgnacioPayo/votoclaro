import { FlaskConical } from 'lucide-react';

/**
 * Aviso visible y honesto para herramientas interactivas / analíticas en entrenamiento Beta.
 */
export default function BetaTrainingNotice({ compact = false, featureName = 'Esta herramienta', className = '' }) {
  if (compact) {
    return (
      <div
        role="note"
        className={`flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-100/85 ${className}`}
      >
        <FlaskConical size={13} className="mt-0.5 shrink-0 text-amber-300" />
        <p>
          <strong className="font-bold text-amber-200">Beta en entrenamiento:</strong> {featureName} puede fallar o presentar imprecisiones mientras seguimos sumando fuentes y calibrando resultados. Te pedimos paciencia.
        </p>
      </div>
    );
  }

  return (
    <div
      role="note"
      className={`mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] px-3.5 py-2.5 text-left text-xs leading-relaxed text-amber-100/85 ${className}`}
    >
      <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
        <FlaskConical size={11} /> Beta
      </span>
      <p>
        <strong className="font-bold text-amber-200">En estado beta de entrenamiento:</strong> {featureName} todavía está en ajuste y puede fallar o tener imprecisiones mientras incorporamos más fuentes y declaraciones verificadas. Te pedimos paciencia; si encontrás un error, podés avisarnos con <em>Solicitar revisión</em>.
      </p>
    </div>
  );
}
