import { useState } from 'react';
import { Database, FlaskConical, KeyRound, Loader2, LogOut, Mail, RotateCcw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useData } from '../lib/DataContext';
import { importDemoData } from '../lib/api';
import { DEMO_ATTRIBUTES, DEMO_POLITICIANS, DEMO_STATEMENTS } from '../lib/demoData';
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

function LoginCard({ onEnterDemo }) {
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
      <form onSubmit={onSubmit} className="card animate-fade-up space-y-4 p-5">
        <div>
          <h2 className="text-lg font-bold text-white">Acceso al Estudio</h2>
          <p className="text-sm text-white/50">Sólo editores autorizados pueden escribir en Firestore.</p>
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

      <div className="card border-brand-400/20 bg-brand-400/[0.06] p-4">
        <div className="flex items-start gap-3">
          <FlaskConical size={18} className="mt-0.5 shrink-0 text-brand-300" />
          <div className="flex-1">
            <p className="text-sm font-bold text-white">¿Querés probar el Estudio ahora?</p>
            <p className="mt-0.5 text-xs text-white/60">
              Probá el alta de perfiles, carga de clips y la cola de YouTube Shorts en modo demo local (se guarda sólo en este navegador).
            </p>
            <button type="button" onClick={onEnterDemo} className="btn-ghost mt-3 w-full py-2 text-xs">
              Explorar Estudio en modo demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudioPage() {
  const { user, loading, isAdmin, logout } = useAuth();
  const { hasFirestoreData, demoStudio, setDemoStudio, resetDemo, real, demo, demoActions, firestoreActions } = useData();
  const [tab, setTab] = useState('notebooklm');
  const [importing, setImporting] = useState(false);

  const isLocalDemo = !isAdmin && demoStudio;
  const canEdit = Boolean((user && isAdmin) || isLocalDemo);

  const studioData = isLocalDemo ? demo : real;
  const studioActions = isLocalDemo ? demoActions : firestoreActions;

  const onImportDemo = async () => {
    if (!window.confirm('¿Importar los perfiles y clips FICTICIOS de demostración a Firestore? Podés borrarlos después.')) return;
    setImporting(true);
    try {
      await importDemoData({ politicians: DEMO_POLITICIANS, attributes: DEMO_ATTRIBUTES, statements: DEMO_STATEMENTS });
    } catch (e) {
      window.alert(e?.message ?? 'Error al importar');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-24">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/85 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <Logo />
          {user ? (
            <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white">
              <LogOut size={14} /> Salir
            </button>
          ) : isLocalDemo ? (
            <button
              type="button"
              onClick={() => setDemoStudio(false)}
              className="inline-flex items-center gap-1.5 text-xs text-amber-200/80 hover:text-white"
            >
              <LogOut size={14} /> Salir de demo
            </button>
          ) : null}
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-white">Estudio</h1>
        <p className="text-sm text-white/50">Perfiles, clips y cola de publicación a YouTube Shorts y redes.</p>

        {canEdit && (
          <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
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

      {!loading && !user && !isLocalDemo && <LoginCard onEnterDemo={() => setDemoStudio(true)} />}

      {!loading && user && !isAdmin && !isLocalDemo && (
        <div className="card mx-4 mt-6 space-y-3 p-5">
          <ShieldAlert className="text-amber-300" />
          <p className="font-bold text-white">Tu cuenta no tiene permisos de edición</p>
          <p className="text-sm text-white/55">
            Creá el documento <code className="text-brand-300">admins/{user.uid}</code> en Firestore (con cualquier campo, p. ej.{' '}
            <code className="text-brand-300">role: &quot;admin&quot;</code>) y recargá la página:
          </p>
          <code className="block break-all rounded-lg bg-black/40 p-2 text-xs text-white/80">{user.uid}</code>
          <button type="button" onClick={() => setDemoStudio(true)} className="btn-ghost w-full text-xs">
            <FlaskConical size={14} /> Mientras tanto, probar en modo demo local
          </button>
        </div>
      )}

      {!loading && canEdit && (
        <div className="animate-fade-up px-4 pt-4">
          {isLocalDemo && (
            <div className="card mb-4 flex items-start gap-3 border-brand-400/25 bg-brand-400/[0.06] p-3.5">
              <FlaskConical size={18} className="mt-0.5 shrink-0 text-brand-300" />
              <div className="flex-1">
                <p className="text-xs font-bold text-white">Modo demo local activo</p>
                <p className="mt-0.5 text-[11px] text-white/60">
                  Los cambios se guardan sólo en este navegador y se ven al instante en Feed y Perfiles. Iniciá sesión con una cuenta admin de Firebase para escribir en producción.
                </p>
                <button
                  type="button"
                  onClick={() => window.confirm('¿Restaurar los datos iniciales de demostración?') && resetDemo()}
                  className="btn-ghost mt-2 px-2.5 py-1.5 text-[11px]"
                >
                  <RotateCcw size={12} /> Restaurar demo
                </button>
              </div>
            </div>
          )}

          {!isLocalDemo && !hasFirestoreData && (
            <div className="card mb-4 flex items-start gap-3 border-amber-300/20 bg-amber-400/[0.06] p-4">
              <Database size={18} className="mt-0.5 shrink-0 text-amber-300" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-100">Firestore está vacío: el sitio muestra datos ficticios de demo.</p>
                <p className="mt-0.5 text-xs text-amber-100/60">Cargá tu primer perfil o importá la demo para probar el flujo completo.</p>
                <button type="button" onClick={onImportDemo} disabled={importing} className="btn-ghost mt-3 py-2 text-xs">
                  {importing && <Loader2 size={14} className="animate-spin" />} Importar demo a Firestore
                </button>
              </div>
            </div>
          )}

          {tab === 'notebooklm' && <NotebookLMTab data={studioData} actions={studioActions} />}
          {tab === 'clips' && <ClipsTab data={studioData} actions={studioActions} />}
          {tab === 'perfiles' && <ProfilesTab data={studioData} actions={studioActions} />}
          {tab === 'atributos' && <AttributesTab data={studioData} actions={studioActions} />}
          {tab === 'cola' && <QueueTab data={studioData} actions={studioActions} isLocalDemo={isLocalDemo} />}
        </div>
      )}
    </div>
  );
}
