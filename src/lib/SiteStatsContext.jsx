import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { doc, getDoc, increment, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { useAuth } from './AuthContext';

export const SITE_LAUNCH_DATE = '2026-12-26';
export const SITE_LAUNCH_LABEL = '26 de diciembre de 2026';
export const SITE_LAUNCH_SHORT = '26 dic 2026';

const DEV_FLAG_KEY = 'vc_ignore_visits';
const SESSION_COUNTED_KEY = 'vc_visit_counted';
const STATS_DOC_PATH = ['site_stats', 'visits'];

function safeLocalGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors (private mode / blocked storage)
  }
}

function safeLocalRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function safeSessionGet(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

function isLocalHostname() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.local');
}

function syncDevExclusionFromUrl() {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const devParam = params.get('dev');
    if (devParam === '1') {
      safeLocalSet(DEV_FLAG_KEY, '1');
    } else if (devParam === '0') {
      safeLocalRemove(DEV_FLAG_KEY);
    }
  } catch {
    // ignore
  }
}

export function isDeveloperExcluded(isAdmin) {
  if (isAdmin) return true;
  if (import.meta.env.DEV) return true;
  if (isLocalHostname()) return true;
  if (typeof window !== 'undefined' && safeLocalGet(DEV_FLAG_KEY) === '1') return true;
  return false;
}

const SiteStatsContext = createContext(null);

export function SiteStatsProvider({ children }) {
  const { loading: authLoading, isAdmin } = useAuth();
  const { pathname } = useLocation();
  const [visits, setVisits] = useState(null);
  const [launchedAt, setLaunchedAt] = useState(SITE_LAUNCH_DATE);
  const [loading, setLoading] = useState(true);
  const countedRef = useRef(false);

  // Permite marcar/desmarcar el dispositivo del desarrollador con ?dev=1 / ?dev=0
  useEffect(() => {
    syncDevExclusionFromUrl();
  }, [pathname]);

  // Si inicia sesión un admin, recordamos este navegador para no contarlo nunca (ni deslogueado)
  useEffect(() => {
    if (isAdmin) {
      safeLocalSet(DEV_FLAG_KEY, '1');
    }
  }, [isAdmin]);

  const isExcluded = useMemo(() => isDeveloperExcluded(isAdmin), [isAdmin]);

  // Suscripción en tiempo real al contador público
  useEffect(() => {
    if (!db) {
      setLoading(false);
      return undefined;
    }
    const ref = doc(db, STATS_DOC_PATH[0], STATS_DOC_PATH[1]);
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setVisits(typeof data.count === 'number' ? data.count : 0);
          if (typeof data.launchedAt === 'string' && data.launchedAt) {
            setLaunchedAt(data.launchedAt);
          }
        } else {
          setVisits(0);
        }
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
  }, []);

  // Incremento único por sesión para visitantes reales (excluye admin, dev y /estudio)
  useEffect(() => {
    if (!db || authLoading) return;
    if (pathname.startsWith('/estudio')) return;
    if (isExcluded) return;
    if (countedRef.current) return;
    if (safeSessionGet(SESSION_COUNTED_KEY) === '1') {
      countedRef.current = true;
      return;
    }

    countedRef.current = true;
    safeSessionSet(SESSION_COUNTED_KEY, '1');

    const ref = doc(db, STATS_DOC_PATH[0], STATS_DOC_PATH[1]);
    (async () => {
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            count: increment(1),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            count: 1,
            launchedAt: SITE_LAUNCH_DATE,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Si falla la escritura (ej. reglas aún no desplegadas o sin red), no rompemos la UI.
        countedRef.current = false;
      }
    })();
  }, [authLoading, isExcluded, pathname]);

  const value = useMemo(
    () => ({
      visits,
      launchedAt,
      launchedLabel: SITE_LAUNCH_LABEL,
      launchedShort: SITE_LAUNCH_SHORT,
      loading,
      isExcluded,
    }),
    [visits, launchedAt, loading, isExcluded],
  );

  return <SiteStatsContext.Provider value={value}>{children}</SiteStatsContext.Provider>;
}

export function useSiteStats() {
  const ctx = useContext(SiteStatsContext);
  if (!ctx) {
    return {
      visits: null,
      launchedAt: SITE_LAUNCH_DATE,
      launchedLabel: SITE_LAUNCH_LABEL,
      launchedShort: SITE_LAUNCH_SHORT,
      loading: false,
      isExcluded: false,
    };
  }
  return ctx;
}
