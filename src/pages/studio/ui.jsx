import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-white/40">{hint}</span>}
    </label>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 mt-6 flex items-center justify-between first:mt-0">
      <h2 className="text-sm font-bold uppercase tracking-wider text-white/70">{children}</h2>
      {action}
    </div>
  );
}

export function useFlash() {
  const [flash, setFlash] = useState(null);
  const timer = useRef(null);
  const show = useCallback((text, type = 'ok') => {
    setFlash({ text, type });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(null), 3500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [flash, show];
}

export function Flash({ flash }) {
  if (!flash) return null;
  const ok = flash.type === 'ok';
  return (
    <div
      className={`animate-pop fixed bottom-20 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-xl md:bottom-6 md:left-auto md:right-6 md:translate-x-0 ${
        ok ? 'bg-emerald-400 text-ink-950' : 'bg-rose-500 text-white'
      }`}
    >
      {ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
      {flash.text}
    </div>
  );
}

export function MultiSelectChips({ options, value = [], onChange, emptyText = 'Sin opciones' }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  if (!options?.length) return <p className="text-xs text-white/40">{emptyText}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value.includes(o.id);
        const color = o.color ?? '#38bdf8';
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => toggle(o.id)}
            style={{ borderColor: active ? color : 'rgba(255,255,255,.1)', background: active ? `${color}33` : 'transparent' }}
            className="rounded-full border px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95"
          >
            {active ? '✓ ' : ''}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
