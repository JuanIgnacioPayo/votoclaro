import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HardDrive, KeyRound, Loader2, LogOut, Mail, ShieldAlert, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useData } from '../lib/DataContext';
import Logo from '../components/Logo';
import ClipsTab from './studio/ClipsTab';
import ProfilesTab from './studio/ProfilesTab';
import AttributesTab from './studio/AttributesTab';
import QueueTab from './studio/QueueTab';
import NotebookLMTab from './studio/NotebookLMTab';

const TABS = [
  { id: 'notebooklm', label: 'NotebookLM' },
  { id: 'clips', label: 'Clips' },
  { id: 'perfiles', label: 'Perfiles' },
  { id: 'atributos', label: 'Atributos' },
  { id: 'cola', label: 'Cola' },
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
    <div className="mx-4 mt-6 space-y-4">
      <div className="card border-brand-400/25 bg-brand-400/[0.06] p-4">
        <div className="flex items-start gap-3">
          <HardDrive size={18} className="mt-0.5 shrink-0 text-brand-300" />
          <div className="flex-1">
            <p className="text-sm font-bold text-white">Cargar datos ahora (modo local)</p>
            <p className="mt-0.5 text-xs text-white/60">
              Mientras configurás Firebase Auth, podés cargar tus perfiles, análisis de NotebookLM y clips reales en este navegador sin escribir todavía en Firestore.
            </p>
            <button type="button" onClick={onEnterLocal} className="btn-primary mt-3 w-full py-2 text-xs">
              Abrir Estudio en modo local
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="card animate-fade-up space-y-4 p-5">
        <div>
          <h2 className="text-base font-bold text-white">Acceso a producción (Firebase)</h2>
          <p className="text-xs text-white/50">Sólo editores autorizados en Firestore pueden escribir en producción.</p>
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
        <button type="submit" disabled={busy} className="btn-ghost w-full">
          {busy && <Loader2 size={16} className="animate-spin" />} Ingresar con Firebase
        </button>
        <button type="button" onClick={onReset} className="w-full text-center text-xs text-white/50 underline">
          Olvidé / quiero cambiar mi contraseña
        </button>
      </form>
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

  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-24">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/85 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur-xl">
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
              <LogOut size={14} /> Cambiar a login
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

      {loading && (
        <div className="grid place-items-center py-20">
          <Loader2 className="animate-spin text-white/50" />
        </div>
      )}

      {!loading && !user && !isLocalMode && <LoginCard onEnterLocal={() => setLocalStudio(true)} />}

      {!loading && user && !isAdmin && !isLocalMode && (
        <div className="card mx-4 mt-6 space-y-3 p-5">
          <ShieldAlert className="text-amber-300" />
          <p className="font-bold text-white">Tu cuenta no tiene permisos de edición</p>
          <p className="text-sm text-white/55">
            Creá el documento <code className="text-brand-300">admins/{user.uid}</code> en Firestore y recargá la página:
          </p>
          <code className="block break-all rounded-lg bg-black/40 p-2 text-xs text-white/80">{user.uid}</code>
          <button type="button" onClick={() => setLocalStudio(true)} className="btn-ghost w-full text-xs">
            <HardDrive size={14} /> Mientras tanto, usar modo local
          </button>
        </div>
      )}

      {!loading && canEdit && (
        <div className="animate-fade-up px-4 pt-4">
          {isLocalMode && (
            <div className="card mb-4 flex items-center justify-between gap-3 border-brand-400/20 bg-brand-400/[0.05] px-3.5 py-2.5">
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
                  title="Vaciar datos locales"
                >
                  <Trash2 size={12} /> Vaciar
                </button>
              )}
            </div>
          )}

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
  );
}
