import { Component, lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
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
  const isVideos = pathname.startsWith('/videos') || pathname.startsWith('/feed');
  const isStudio = pathname.startsWith('/estudio');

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
      {!isStudio && !isVideos && (
        <footer className="py-6 text-center text-[11px] text-white/30">
          VotoClaro · Fuentes oficiales y archivo verificable
        </footer>
      )}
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
