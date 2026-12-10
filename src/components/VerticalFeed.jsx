import { useEffect, useRef, useState } from 'react';
import FeedCard from './FeedCard';

/**
 * Lista vertical con scroll-snap tipo Reels/Shorts.
 * Detecta el ítem visible con IntersectionObserver y sólo reproduce ése.
 */
export default function VerticalFeed({
  items,
  politiciansById,
  attributesById,
  onAttributeClick,
  activeAttributeId,
  bottomOffset = 64,
  resetKey,
  initialIndex = 0,
}) {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [muted, setMuted] = useState(true);

  // Al cambiar filtros, volver al inicio (o al índice inicial)
  useEffect(() => {
    setActiveIndex(initialIndex);
    const root = containerRef.current;
    root?.scrollTo({ top: initialIndex * (root?.clientHeight ?? 0) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) {
            const idx = Number(e.target.dataset.index);
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        });
      },
      { root, threshold: [0.6] },
    );
    root.querySelectorAll('[data-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  // Navegación con teclado (desktop)
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const root = containerRef.current;
      if (!root) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        root.scrollBy({ top: root.clientHeight, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        root.scrollBy({ top: -root.clientHeight, behavior: 'smooth' });
      } else if (e.key === 'm') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div ref={containerRef} className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll overscroll-contain">
      {items.map((s, i) => (
        <div key={s.id} data-index={i} className="h-full w-full snap-start snap-always">
          <FeedCard
            statement={s}
            politician={politiciansById?.[s.politicianId]}
            attributesById={attributesById}
            active={i === activeIndex}
            near={Math.abs(i - activeIndex) <= 1}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onAttributeClick={onAttributeClick}
            activeAttributeId={activeAttributeId}
            bottomOffset={bottomOffset}
          />
        </div>
      ))}
    </div>
  );
}
