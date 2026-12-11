import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  Film,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  PlaySquare,
  ShieldAlert,
  ShieldCheck,
  Tags,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useData } from '../lib/DataContext';
import Logo from '../components/Logo';
import ClipsTab from './studio/ClipsTab';
import ProfilesTab from './studio/ProfilesTab';
import AttributesTab from './studio/AttributesTab';
import QueueTab from './studio/QueueTab';
import NotebookLMTab from './studio/NotebookLMTab';
import QuotaStatusCard from './studio/QuotaStatusCard';

const TABS = [
  { id: 'notebooklm', label: 'NotebookLM', desc: 'Prompt maestro e importación de análisis', icon: BookOpen },
  { id: 'clips', label: 'Clips', desc: 'Declaraciones en video vinculadas a atributos', icon: Film },
  { id: 'perfiles', label: 'Perfiles', desc: 'Alta y edición de figuras políticas', icon: Users },
  { id: 'atributos', label: 'Atributos', desc: 'Categorías verificables del catálogo', icon: Tags },
  { id: 'cola', label: 'Cola YouTube', desc: 'Programación y metadatos #Shorts', icon: CalendarClock },
];
const TAB_IDS = new Set(TABS.map((t) => t.id));

function LoginCard({ onEnterLocal }) {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await login(email, password);
    } catch (err) {
      setMsg({
        type: 'error',
        text:
          err?.code === 'auth/invalid-credential'
            ? 'Email o contraseña incorrectos.'
            : err?.code === 'auth/operation-not-allowed'
              ? 'Activá Email/Password en Firebase Authentication primero.'
              : err?.message ?? 'No se pudo iniciar sesión.',
      });
    } finally {
      setBusy(false);
    }
  };

  const onReset = async () => {
    if (!email) return setMsg({ type: 'error', text: 'Ingresá tu email para recibir el enlace.' });
    try {
      await resetPassword(email);
      setMsg({ type: 'ok', text: 'Si el email existe, te enviamos un enlace para restablecer la contraseña.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message });
    }
    return null;
  };

  return (
    <div className="mx-auto mt-6 max-w-4xl px-4 md:mt-12 md:px-8">
      <div className="grid gap-6 md:grid-cols-12">
        <form onSubmit={onSubmit} className="card animate-fade-up space-y-4 p-6 md:col-span-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <ShieldCheck size={12} /> Producción · Firestore
            </span>
            <h2 className="mt-2.5 text-xl font-extrabold text-white">Acceso de Administrador</h2>
            <p className="mt-1 text-sm text-white/55">
              Iniciá sesión con tu usuario habilitado en <code className="text-brand-300">admins/{'{uid}'}</code> para publicar directo en producción.
            </p>
          </div>
          <label className="block">
            <span className="label">Email</span>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
              <input
                className="input pl-10"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>
          <label className="block">
            <span className="label">Contraseña</span>
            <div className="relative">
              <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
              <input
                className="input pl-10"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>
          {msg && <p className={`text-sm ${msg.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>{msg.text}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy && <Loader2 size={16} className="animate-spin" />} Ingresar con Firebase
          </button>
          <button type="button" onClick={onReset} className="w-full text-center text-xs text-white/50 underline">
            Olvidé / quiero cambiar mi contraseña
          </button>
        </form>

        <div className="card flex flex-col justify-between border-brand-400/25 bg-brand-400/[0.06] p-6 md:col-span-5">
          <div className="space-y-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
              <HardDrive size={20} />
            </div>
            <h3 className="text-lg font-bold text-white">Modo local (este navegador)</h3>
            <p className="text-sm leading-relaxed text-white/60">
              Si todavía no activaste Firebase Auth, podés usar el panel completo en modo local para probar el importador de NotebookLM, armar borradores y ver cómo quedan en el Feed 9:16.
            </p>
          </div>
          <button type="button" onClick={onEnterLocal} className="btn-ghost mt-6 w-full">
            Abrir Estudio en modo local
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudioPage() {
  const { user, loading, isAdmin, logout } = useAuth();
  const { localStudio, setLocalStudio, clearLocalStore, real, local, localActions, firestoreActions } = useData();
  const [params, setParams] = useSearchParams();

  const tabParam = params.get('tab');
  const initialPolId = params.get('p') ?? '';
  const initialAxisId = params.get('axis') ?? '';

  const [tab, setTab] = useState(TAB_IDS.has(tabParam) ? tabParam : 'notebooklm');

  useEffect(() => {
    if (tabParam && TAB_IDS.has(tabParam)) setTab(tabParam);
  }, [tabParam]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    const next = new URLSearchParams(params);
    next.set('tab', nextTab);
    setParams(next, { replace: true });
  };

  const isLocalMode = !isAdmin && localStudio;
  const canEdit = Boolean((user && isAdmin) || isLocalMode);

  const studioData = isLocalMode ? local : real;
  const studioActions = isLocalMode ? localActions : firestoreActions;
  const activeTabMeta = TABS.find((t) => t.id === tab) ?? TABS[0];

  const counts = {
    clips: studioData.statements?.length ?? 0,
    perfiles: studioData.politicians?.length ?? 0,
    atributos: studioData.attributes?.length ?? 0,
    cola: isLocalMode ? studioData.queue?.length ?? 0 : null,
  };

  return (
    <div className="flex h-full w-full flex-col bg-ink-950 md:flex-row">
      {/* ───────── Sidebar PC (visible en md+) ───────── */}
      <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col border-r border-white/[0.08] bg-[#070b14]">
        <div className="border-b border-white/[0.06] px-5 py-5">
          <div className="flex items-center justify-between gap-2">
            <Logo />
            <span className="rounded-md border border-brand-400/30 bg-brand-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-300">
              Admin
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-xs">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                user && isAdmin ? 'bg-emerald-400' : isLocalMode ? 'bg-brand-400' : 'bg-white/30'
              }`}
            />
            <span className="truncate font-medium text-white/80">
              {user && isAdmin
                ? 'Firebase Producción'
                : isLocalMode
                  ? 'Modo local (navegador)'
                  : 'Sin sesión iniciada'}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {canEdit && (
            <>
              <p className="px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-white/35">
                Panel de gestión
              </p>
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                const count = counts[t.id];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => switchTab(t.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                      active
                        ? 'bg-brand-400/15 text-white ring-1 ring-brand-400/30'
                        : 'text-white/60 hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <Icon size={18} className={active ? 'text-brand-300' : 'text-white/45'} />
                    <span className="flex-1 truncate">{t.label}</span>
                    {typeof count === 'number' && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active ? 'bg-brand-400/25 text-brand-200' : 'bg-white/10 text-white/55'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </>
          )}

          <p className="px-3 pb-1.5 pt-5 text-[10px] font-bold uppercase tracking-wider text-white/35">
            Vista pública (9:16)
          </p>
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/[0.04] hover:text-white"
          >
            <PlaySquare size={18} className="text-white/45" />
            Feed vertical 9:16
          </Link>
          <Link
            to="/perfiles"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/[0.04] hover:text-white"
          >
            <Users size={18} className="text-white/45" />
            Directorio de perfiles
          </Link>
        </nav>

        <div className="border-t border-white/[0.06] p-3 space-y-2">
          {user && (
            <div className="px-2 text-xs text-white/50">
              <p className="truncate font-semibold text-white/80">{user.email}</p>
            </div>
          )}
          {isLocalMode && (local.politicians.length > 0 || local.statements.length > 0 || local.attributes.length > 0) && (
            <button
              type="button"
              onClick={() => window.confirm('¿Vaciar todos los datos locales de este navegador?') && clearLocalStore()}
              className="btn-danger w-full py-2 text-xs"
            >
              <Trash2 size={14} /> Vaciar datos locales
            </button>
          )}
          {user ? (
            <button type="button" onClick={logout} className="btn-ghost w-full py-2 text-xs">
              <LogOut size={14} /> Cerrar sesión
            </button>
          ) : isLocalMode ? (
            <button type="button" onClick={() => setLocalStudio(false)} className="btn-ghost w-full py-2 text-xs">
              <LogOut size={14} /> Cambiar a login Firebase
            </button>
          ) : null}
        </div>
      </aside>

      {/* ───────── Área principal (scroll independiente) ───────── */}
      <div className="no-scrollbar flex-1 overflow-y-auto pb-24 md:pb-12">
        {/* Cabecera móvil (< md) */}
        <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/90 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur-xl md:hidden">
          <div className="flex items-center justify-between">
            <Logo />
            {user ? (
              <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white">
                <LogOut size={14} /> Salir
              </button>
            ) : isLocalMode ? (
              <button
                type="button"
                onClick={() => setLocalStudio(false)}
                className="inline-flex items-center gap-1.5 text-xs text-brand-300 hover:text-white"
              >
                <LogOut size={14} /> Login
              </button>
            ) : null}
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-white">Estudio</h1>
          <p className="text-sm text-white/50">Perfiles, análisis NotebookLM, clips y cola de publicación.</p>

          {canEdit && (
            <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`shrink-0 flex-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                    tab === t.id ? 'bg-white text-ink-950 shadow' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Cabecera PC (md+) */}
        <header className="sticky top-0 z-20 hidden border-b border-white/[0.06] bg-ink-950/85 px-8 py-5 backdrop-blur-xl md:flex md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {canEdit ? activeTabMeta.label : 'Estudio de Administración'}
            </h1>
            <p className="mt-0.5 text-sm text-white/50">
              {canEdit ? activeTabMeta.desc : 'Administrá perfiles verificables, análisis de NotebookLM, clips y YouTube Shorts.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/perfiles" className="btn-ghost py-2 text-xs">
              <Users size={14} /> Ver perfiles
            </Link>
            <Link to="/" className="btn-ghost py-2 text-xs">
              <PlaySquare size={14} /> Abrir Feed 9:16
            </Link>
          </div>
        </header>

        {loading && (
          <div className="grid place-items-center py-24">
            <Loader2 className="animate-spin text-white/50" size={28} />
          </div>
        )}

        {!loading && !user && !isLocalMode && <LoginCard onEnterLocal={() => setLocalStudio(true)} />}

        {!loading && user && !isAdmin && !isLocalMode && (
          <div className="mx-auto mt-8 max-w-lg px-4">
            <div className="card space-y-3 p-6">
              <ShieldAlert className="text-amber-300" />
              <p className="text-lg font-bold text-white">Tu cuenta no tiene permisos de edición</p>
              <p className="text-sm text-white/55">
                Creá el documento <code className="text-brand-300">admins/{user.uid}</code> en Firestore y recargá la página:
              </p>
              <code className="block break-all rounded-lg bg-black/40 p-2.5 text-xs text-white/80">{user.uid}</code>
              <button type="button" onClick={() => setLocalStudio(true)} className="btn-ghost w-full text-xs">
                <HardDrive size={14} /> Mientras tanto, usar modo local
              </button>
            </div>
          </div>
        )}

        {!loading && canEdit && (
          <div className="animate-fade-up mx-auto max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
            {isLocalMode && (
              <div className="card mb-5 flex items-center justify-between gap-3 border-brand-400/20 bg-brand-400/[0.05] px-4 py-3 md:hidden">
                <div className="flex min-w-0 items-center gap-2.5">
                  <HardDrive size={15} className="shrink-0 text-brand-300" />
                  <p className="text-[11px] text-white/70">
                    <b className="text-white">Modo local:</b> se guarda sólo en este navegador hasta conectar Firebase Auth.
                  </p>
                </div>
                {(local.politicians.length > 0 || local.statements.length > 0 || local.attributes.length > 0) && (
                  <button
                    type="button"
                    onClick={() => window.confirm('¿Vaciar todos los datos locales de este navegador?') && clearLocalStore()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-400/25 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20"
                  >
                    <Trash2 size={12} /> Vaciar
                  </button>
                )}
              </div>
            )}

            <QuotaStatusCard isAdmin={isAdmin} isLocalMode={isLocalMode} />

            {tab === 'notebooklm' && (
              <NotebookLMTab data={studioData} actions={studioActions} initialPoliticianId={initialPolId} />
            )}
            {tab === 'clips' && (
              <ClipsTab
                data={studioData}
                actions={studioActions}
                initialPoliticianId={initialPolId}
                initialAxisId={initialAxisId}
                onSwitchTab={switchTab}
              />
            )}
            {tab === 'perfiles' && (
              <ProfilesTab
                data={studioData}
                actions={studioActions}
                initialPoliticianId={initialPolId}
                onSwitchTab={switchTab}
              />
            )}
            {tab === 'atributos' && <AttributesTab data={studioData} actions={studioActions} />}
            {tab === 'cola' && (
              <QueueTab data={studioData} actions={studioActions} isLocalMode={isLocalMode} onSwitchTab={switchTab} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
