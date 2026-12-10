export default function AttributeChip({ attribute, active = false, count, onClick, size = 'md', className = '' }) {
  const color = attribute?.color ?? '#38bdf8';
  const pad = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs';
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={{
        borderColor: active ? color : `${color}55`,
        background: active ? color : `${color}1f`,
        color: active ? '#05070d' : '#fff',
      }}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold backdrop-blur-md transition active:scale-95 ${pad} ${className}`}
    >
      {!active && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />}
      {attribute?.label ?? '—'}
      {typeof count === 'number' && (
        <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-black/20' : 'bg-white/15'}`}>{count}</span>
      )}
    </Tag>
  );
}
