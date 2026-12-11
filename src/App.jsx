import { Component, lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './lib/AuthContext';
import { DataProvider } from './lib/DataContext';
import BottomNav from './components/BottomNav';
import FeedPage from './pages/FeedPage';
import ProfilesPage from './pages/ProfilesPage';
import ProfileDetailPage from './pages/ProfileDetailPage';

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
        <main className="grid h-full place-items-center bg-ink-950 p-6 text-center text-white">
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
  const isFeed = pathname === '/';
  const isStudio = pathname.startsWith('/estudio');

  return (
    <div
      className={
        isStudio
          ? 'h-[100dvh] w-full bg-ink-950'
          : 'flex h-[100dvh] w-full items-center justify-center bg-[#03050a] sm:p-4'
      }
    >
      <div
        className={
          isStudio
            ? 'relative h-full w-full overflow-hidden bg-ink-950'
            : 'relative h-full w-full overflow-hidden bg-ink-950 sm:h-[min(92dvh,860px)] sm:aspect-[9/16] sm:w-auto sm:max-w-[440px] sm:rounded-[32px] sm:border sm:border-white/10 sm:shadow-[0_24px_90px_rgba(0,0,0,.75)]'
        }
      >
        <Routes>
          <Route path="/" element={<FeedPage />} />
          <Route path="/perfiles" element={<ProfilesPage />} />
          <Route path="/perfiles/:id" element={<ProfileDetailPage />} />
          <Route
            path="/estudio"
            element={
              <Suspense
                fallback={
                  <div className="grid h-full place-items-center">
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
        <BottomNav overlay={isFeed} className={isStudio ? 'md:hidden' : ''} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <AppShell />
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
