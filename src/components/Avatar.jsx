import { useState } from 'react';

const GRADIENTS = [
  'from-sky-400 to-violet-500',
  'from-amber-400 to-rose-500',
  'from-emerald-400 to-cyan-500',
  'from-fuchsia-400 to-indigo-500',
  'from-lime-300 to-emerald-500',
];

function hash(text = '') {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export default function Avatar({ name = '', src = '', size = 40, ring = false, className = '' }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.36) };
  const ringCls = ring ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-black/40' : '';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        style={style}
        className={`shrink-0 rounded-full object-cover ${ringCls} ${className}`}
      />
    );
  }
  return (
    <div
      style={style}
      aria-label={name}
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-bold text-ink-950 ${GRADIENTS[hash(name) % GRADIENTS.length]} ${ringCls} ${className}`}
    >
      {initials || '?'}
    </div>
  );
}
