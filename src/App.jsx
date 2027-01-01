import { Component, lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './lib/AuthContext';
import { DataProvider } from './lib/DataContext';
import { SiteStatsProvider } from './lib/SiteStatsContext';
import TopNav from './components/TopNav';
import BottomNav from './components/BottomNav';
import SiteFooter from './components/SiteFooter';
import HomePage from './pages/HomePage';
import FeedPage from './pages/FeedPage';
import ProfilesPage from './pages/ProfilesPage';
import ProfileDetailPage from './pages/ProfileDetailPage';
import MethodologyPage from './pages/MethodologyPage';
import GestionPage from './pages/GestionPage';
import CompassPage from './pages/CompassPage';
import ComparePage from './pages/ComparePage';
import IdeologyMapPage from './pages/IdeologyMapPage';
import BlindspotPage from './pages/BlindspotPage';
import JudicialPage from './pages/JudicialPage';
import HistoricalFiguresPage from './pages/HistoricalFiguresPage';
import RecentFactchecksPage from './pages/RecentFactchecksPage';

const StudioPage = lazy(() => import('./pages/StudioPage'));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="grid min-h-[100dvh] place-items-center bg-ink-950 p-6 text-center text-white">
          <div className="card max-w-sm space-y-3 p-5">
            <p className="text-lg font-bold">Algo salió mal</p>
            <p className="text-xs text-white/60">{this.state.error?.message ?? 'Error inesperado.'}</p>
            <button type="button" onClick={() => window.location.reload()} className="btn-primary w-full">
              Recargar
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isVideos = pathname.startsWith('/videos') || pathname.startsWith('/feed');
  const isStudio = pathname.startsWith('/estudio');

  // Subir al inicio al cambiar de ruta
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  // En PC, `Esc` en páginas secundarias (/metodologia, /perfiles, /videos) vuelve atrás si no hay modal abierto
  useEffect(() => {
    if (pathname === '/' || pathname.startsWith('/estudio') || pathname.startsWith('/perfiles/')) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (window.history.length > 1) navigate(-1);
      else navigate('/');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pathname, navigate]);

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-ink-950 text-white">
      {!isStudio && <TopNav />}
      <main className={isVideos ? 'relative flex-1' : 'flex-1'}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/perfiles" element={<ProfilesPage />} />
          <Route path="/perfiles/:id" element={<ProfileDetailPage />} />
          <Route path="/videos" element={<FeedPage />} />
          <Route path="/feed" element={<Navigate to="/videos" replace />} />
          <Route path="/metodologia" element={<MethodologyPage />} />
          <Route path="/gestion" element={<GestionPage />} />
          <Route path="/gestion/:period" element={<GestionPage />} />
          <Route path="/brujula" element={<CompassPage />} />
          <Route path="/test" element={<CompassPage />} />
          <Route path="/mapa" element={<IdeologyMapPage />} />
          <Route path="/punto-ciego" element={<BlindspotPage />} />
          <Route path="/justicia" element={<JudicialPage />} />
          <Route path="/historia" element={<HistoricalFiguresPage />} />
          <Route path="/chequeos" element={<RecentFactchecksPage />} />
          <Route path="/comparar" element={<ComparePage />} />
          <Route path="/comparar/:slug" element={<ComparePage />} />
          <Route
            path="/estudio"
            element={
              <Suspense
                fallback={
                  <div className="grid min-h-[100dvh] place-items-center">
                    <Loader2 className="animate-spin text-white/50" size={28} />
                  </div>
                }
              >
                <StudioPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isStudio && !isVideos && <SiteFooter />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <SiteStatsProvider>
            <AppShell />
          </SiteStatsProvider>
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
