import { useEffect, useRef } from 'react';

/**
 * Mejora la UX de modales/reproductores en móvil y PC:
 * - Al abrir, agrega un estado liviano en `window.history` para que el botón Atrás del celular
 *   cierre el modal en vez de abandonar la página.
 * - En PC, `Escape` cierra el modal.
 * - Al cerrar con X / fondo / Esc, limpia la entrada de historial para no ensuciar la navegación.
 * - Bloquea el scroll del fondo mientras el modal está abierto.
 */
export function useModalBackClose(isOpen, onClose) {
  const onCloseRef = useRef(onClose);
  const pushedRef = useRef(false);
  const closedByPopRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    closedByPopRef.current = false;
    const modalToken = `vc-modal-${Date.now()}`;
    try {
      window.history.pushState({ ...(window.history.state || {}), __vcModal: modalToken }, '');
      pushedRef.current = true;
    } catch {
      pushedRef.current = false;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handlePopState = () => {
      if (pushedRef.current) {
        pushedRef.current = false;
        closedByPopRef.current = true;
        onCloseRef.current?.();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown, true);
      if (pushedRef.current && !closedByPopRef.current) {
        pushedRef.current = false;
        if (window.history.state?.__vcModal === modalToken) {
          window.history.back();
        }
      }
    };
  }, [isOpen]);
}
