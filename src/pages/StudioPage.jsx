import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  PlaySquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useData } from '../lib/DataContext';
import { db } from '../lib/firebase';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import QuotaStatusCard from './studio/QuotaStatusCard';

const STATUS_META = {
  pendiente: { label: 'En cola', icon: Clock, cls: 'border-amber-400/35 bg-amber-400/15 text-amber-200' },
  investigando: { label: 'Investigando…', icon: Loader2, spin: true, cls: 'border-sky-400/35 bg-sky-400/15 text-sky-200' },
  generando_videos: { label: 'Generando videos…', icon: Loader2, spin: true, cls: 'border-violet-400/35 bg-violet-400/15 text-violet-200' },
  completado: { label: 'Completado', icon: CheckCircle2, cls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200' },
  error: { label: 'Error', icon: AlertCircle, cls: 'border-rose-400/35 bg-rose-500/15 text-rose-200' },
};

function AdminLoginCard() {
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
            : err?.message ?? 'No se pudo iniciar sesión.',
      });
    } finally {
      setBusy(false);
    }
  };

  const onReset = async () => {
    if (!email) return setMsg({ type: 'error', text: 'Ingresá tu email para restablecer la contraseña.' });
    try {
      await resetPassword(email);
      setMsg({ type: 'ok', text: 'Si el email existe, te enviamos un enlace para restablecer tu contraseña.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message });
    }
    return null;
  };

  return (
    <div className="mx-auto mt-10 max-w-md px-4">
      <form onSubmit={onSubmit} className="card animate-fade-up space-y-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck size={12} /> Solo administrador
          </span>
          <h1 className="mt-2.5 text-xl font-extrabold text-white">Panel VotoClaro</h1>
          <p className="mt-1 text-sm text-white/55">
            Iniciá sesión para agregar candidatos y monitorear los cupos en vivo.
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
          {busy && <Loader2 size={16} className="animate-spin" />} Ingresar
        </button>

        <button type="button" onClick={onReset} className="w-full text-center text-xs text-white/45 underline hover:text-white/75">
          Restablecer contraseña
        </button>
      </form>
    </div>
  );
}

export default function StudioPage() {
  const { user, loading, isAdmin, logout } = useAuth();
  const { real, firestoreActions } = useData();

  const [candidateName, setCandidateName] = useState('');
  const [party, setParty] = useState('');
  const [youtubeUrls, setYoutubeUrls] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    if (!db || !user || !isAdmin) return undefined;
    const q = query(collection(db, 'ingest_requests'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {},
    );
  }, [user, isAdmin]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = candidateName.trim();
    if (cleanName.length < 2 || !db) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      await addDoc(collection(db, 'ingest_requests'), {
        candidateName: cleanName,
        party: party.trim(),
        youtubeUrls: youtubeUrls.trim(),
        status: 'pendiente',
        requestedBy: user?.uid ?? '',
        createdAt: serverTimestamp(),
      });
      setCandidateName('');
      setParty('');
      setYoutubeUrls('');
      setFeedback({
        type: 'ok',
        text: `“${cleanName}” quedó en cola. El sistema automático investigará sus fuentes, creará su ficha y generará los videos.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo enviar la solicitud.' });
    } finally {
      setSubmitting(false);
    }
  };

  const removeRequest = async (reqId) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'ingest_requests', reqId));
    } catch {
      // Silencioso
    }
  };

  const removePolitician = async (pol) => {
    if (!window.confirm(`¿Eliminar a ${pol.name} de VotoClaro?`)) return;
    try {
      await firestoreActions.deletePolitician(pol.id);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo eliminar el perfil.' });
    }
  };

  const politicians = real?.politicians ?? [];
  const statements = real?.statements ?? [];

  return (
    <div className="min-h-[100dvh] w-full bg-ink-950 text-white">
      {/* Cabecera minimalista de Admin */}
      <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-ink-950/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Logo />
            </Link>
            <span className="rounded-md border border-brand-400/30 bg-brand-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-300">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/" className="btn-ghost py-1.5 text-xs">
              <Users size={14} /> <span className="hidden sm:inline">Candidatos</span>
            </Link>
            <Link to="/videos" className="btn-ghost py-1.5 text-xs">
              <PlaySquare size={14} /> <span className="hidden sm:inline">Videos</span>
            </Link>
            {user && (
              <button type="button" onClick={logout} className="btn-ghost py-1.5 text-xs">
                <LogOut size={14} /> <span className="hidden sm:inline">Salir</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        {loading && (
          <div className="grid py-24 place-items-center">
            <Loader2 className="animate-spin text-white/50" size={28} />
          </div>
        )}

        {!loading && !user && <AdminLoginCard />}

        {!loading && user && !isAdmin && (
          <div className="mx-auto mt-10 max-w-md">
            <div className="card space-y-3 p-6">
              <ShieldAlert className="text-amber-300" />
              <p className="text-lg font-bold text-white">Acceso restringido</p>
              <p className="text-sm text-white/55">
                Esta cuenta no tiene permisos de administrador en <code className="text-brand-300">admins/{user.uid}</code>.
              </p>
              <Link to="/" className="btn-ghost w-full text-xs">
                Volver a VotoClaro
              </Link>
            </div>
          </div>
        )}

        {!loading && user && isAdmin && (
          <div className="animate-fade-up space-y-6">
            {/* 1. Medidor de Consumo y Cupos en vivo */}
            <QuotaStatusCard isAdmin={isAdmin} isLocalMode={false} />

            {/* 2. Campo único automatizado para agregar candidato */}
            <section className="card p-5 md:p-6">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-white">Agregar candidato</h1>
                  <p className="text-xs text-white/50">
                    Ingresá solo el nombre: el sistema investiga fuentes reales, arma el análisis y genera los videos automáticamente.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Nombre y apellido (ej.: Guillermo Moreno)"
                    className="input flex-1 text-base"
                    aria-label="Nombre del candidato"
                  />
                  <button type="submit" disabled={submitting || candidateName.trim().length < 2} className="btn-primary shrink-0 px-6">
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    Investigar y crear videos
                  </button>
                </div>

                <details className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs text-white/55">
                  <summary className="cursor-pointer select-none font-semibold text-white/65 hover:text-white">
                    Opciones avanzadas (opcional)
                  </summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="label">Partido / espacio</span>
                      <input
                        type="text"
                        value={party}
                        onChange={(e) => setParty(e.target.value)}
                        placeholder="Ej.: Principios y Valores"
                        className="input"
                      />
                    </label>
                    <label className="block">
                      <span className="label">Links de YouTube puntuales (separados por coma)</span>
                      <input
                        type="text"
                        value={youtubeUrls}
                        onChange={(e) => setYoutubeUrls(e.target.value)}
                        placeholder="Vacío = búsqueda automática"
                        className="input"
                      />
                    </label>
                  </div>
                </details>

                {feedback && (
                  <p
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      feedback.type === 'ok'
                        ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                        : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}
              </form>
            </section>

            {/* 3. Cola automática en curso */}
            {requests.length > 0 && (
              <section className="card p-5">
                <h2 className="text-sm font-extrabold text-white">Procesamiento automático ({requests.length})</h2>
                <ul className="mt-3 space-y-2">
                  {requests.map((r) => {
                    const meta = STATUS_META[r.status] ?? STATUS_META.pendiente;
                    const Icon = meta.icon;
                    return (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-white">{r.candidateName}</p>
                          {r.errorMessage && <p className="mt-0.5 text-xs text-rose-300">{r.errorMessage}</p>}
                          {r.status === 'completado' && r.politicianId && (
                            <Link
                              to={`/perfiles/${r.politicianId}`}
                              className="mt-0.5 inline-flex items-center gap-1 text-xs text-brand-300 hover:underline"
                            >
                              Ver ficha publicada <ExternalLink size={11} />
                            </Link>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${meta.cls}`}>
                            <Icon size={12} className={meta.spin ? 'animate-spin' : ''} />
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeRequest(r.id)}
                            aria-label="Eliminar solicitud"
                            className="rounded-lg p-1.5 text-white/35 transition hover:bg-white/10 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* 4. Candidatos publicados */}
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-white">Candidatos publicados ({politicians.length})</h2>
              </div>
              {politicians.length === 0 ? (
                <p className="mt-3 text-xs text-white/45">Todavía no hay candidatos publicados.</p>
              ) : (
                <ul className="mt-3 divide-y divide-white/[0.06]">
                  {politicians.map((p) => {
                    const vCount = statements.filter((s) => s.politicianId === p.id).length;
                    const axes = (p?.analysis?.axes ?? []).filter((a) => a?.clarity && a.clarity !== 'Sin datos').length;
                    return (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                        <Link to={`/perfiles/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 group">
                          <Avatar name={p.name} src={p.photoUrl} size={40} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-white group-hover:text-brand-300 transition">{p.name}</p>
                            <p className="truncate text-xs text-white/50">
                              {[p.party, `${axes}/6 ejes`, `${vCount} videos`].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </Link>
                        <button
                          type="button"
                          onClick={() => removePolitician(p)}
                          aria-label={`Eliminar a ${p.name}`}
                          className="rounded-lg p-2 text-white/35 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 size={15} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
