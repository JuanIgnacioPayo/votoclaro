import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Escucha en vivo las curaciones manuales del administrador en `ideology_overrides/{politicianId}`.
 * Formato de cada doc: { estado: 1.5, industria: -1, ..., notes: { estado: "..." } }
 */
export function useIdeologyOverrides() {
  const [overrides, setOverrides] = useState({});

  useEffect(() => {
    if (!db) return undefined;
    const unsub = onSnapshot(
      collection(db, 'ideology_overrides'),
      (snap) => {
        const next = {};
        snap.forEach((d) => {
          next[d.id] = d.data() || {};
        });
        setOverrides(next);
      },
      () => {},
    );
    return () => unsub();
  }, []);

  return overrides;
}
