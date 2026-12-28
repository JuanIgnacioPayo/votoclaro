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
  setDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  PlaySquare,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useData } from '../lib/DataContext';
import { db } from '../lib/firebase';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import EditorialInboxCard from './studio/EditorialInboxCard';
import QuotaStatusCard from './studio/QuotaStatusCard';
import AssistantChatTab from './studio/AssistantChatTab';
import SocialHubTab from './studio/SocialHubTab';

const STATUS_META = {
  pendiente: { label: 'En cola', icon: Clock, cls: 'border-amber-400/35 bg-amber-400/15 text-amber-200' },
  investigando: { label: 'Investigando…', icon: Loader2, spin: true, cls: 'border-sky-400/35 bg-sky-400/15 text-sky-200' },
  generando_videos: { label: 'Generando videos…', icon: Loader2, spin: true, cls: 'border-violet-400/35 bg-violet-400/15 text-violet-200' },
  completado: { label: 'Completado', icon: CheckCircle2, cls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200' },
  error: { label: 'Error', icon: AlertCircle, cls: 'border-rose-400/35 bg-rose-500/15 text-rose-200' },
};

function AdminLoginCard() {
  const { login, loginWithGoogle, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const onGoogleLogin = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setMsg({
          type: 'error',
          text:
            err?.code === 'auth/operation-not-allowed'
              ? 'Activá el proveedor Google en Firebase Console → Authentication → Sign-in method.'
              : err?.message ?? 'No se pudo iniciar sesión con Google.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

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
          <h1 className="mt-2.5 text-xl font-extrabold text-white">Panel A Quién Voto</h1>
          <p className="mt-1 text-sm text-white/55">
            Iniciá sesión para chatear con Gemini + NotebookLM, agregar candidatos y ver cupos.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoogleLogin}
          disabled={busy}
          className="btn w-full border border-white/15 bg-white text-ink-950 hover:bg-white/90"
        >
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
          )}
          Continuar con Google
        </button>

        <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-white/30">
          <span className="h-px flex-1 bg-white/10" />
          o con email
          <span className="h-px flex-1 bg-white/10" />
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
  const [publishMode, setPublishMode] = useState('confirm');
  const [savingMode, setSavingMode] = useState(false);
  const [seedingMilei, setSeedingMilei] = useState(false);
  const [pendingVideos, setPendingVideos] = useState([]);
  const [videoRequests, setVideoRequests] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [adminTab, setAdminTab] = useState('assistant');

  useEffect(() => {
    if (!db || !user || !isAdmin) return undefined;
    const q = query(collection(db, 'ingest_requests'), orderBy('createdAt', 'desc'));
    const unsubReq = onSnapshot(
      q,
      (snap) => setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {},
    );
    const qVidReq = query(collection(db, 'video_requests'), orderBy('createdAt', 'desc'));
    const unsubVidReq = onSnapshot(
      qVidReq,
      (snap) => setVideoRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {},
    );
    const unsubSettings = onSnapshot(
      doc(db, 'system_config', 'publish_settings'),
      (snap) => {
        const m = snap.exists() ? snap.data()?.mode : 'confirm';
        setPublishMode(m === 'turbo' ? 'turbo' : 'confirm');
      },
      () => {},
    );
    const unsubQueue = onSnapshot(
      collection(db, 'video_jobs'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((v) => v.pending_youtube_approval && v.status !== 'publicado');
        setPendingVideos(list);
      },
      () => {},
    );
    const qRev = query(collection(db, 'revision_requests'), orderBy('createdAt', 'desc'));
    const unsubRev = onSnapshot(
      qRev,
      (snap) => setRevisions(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {},
    );
    return () => {
      unsubReq();
      unsubVidReq();
      unsubSettings();
      unsubQueue();
      unsubRev();
    };
  }, [user, isAdmin]);

  const pendingHumanRevisions = revisions.filter((r) => r.status === 'needs_human_review');

  const updateRevisionStatus = async (revId, nextStatus) => {
    if (!db || !revId) return;
    try {
      await setDoc(
        doc(db, 'revision_requests', revId),
        { status: nextStatus, humanReviewedAt: serverTimestamp() },
        { merge: true },
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo actualizar la revisión.' });
    }
  };

  const requestVideoForPolitician = async (pol) => {
    if (!db || !pol?.id) return;
    const msg =
      publishMode === 'turbo'
        ? `¿Mandar a generar un Short 9:16 + portada para ${pol.name}? (En Modo Turbo se subirá directo a YouTube).`
        : `¿Mandar a generar un Short 9:16 + portada 1280×720 para ${pol.name}? Cuando termine quedará esperando tu aprobación antes de subir a YouTube.`;
    if (!window.confirm(msg)) return;
    try {
      await addDoc(collection(db, 'video_requests'), {
        politicianId: pol.id,
        politicianName: pol.name ?? pol.id,
        status: 'pendiente',
        requestedBy: user?.uid ?? '',
        createdAt: serverTimestamp(),
      });
      setFeedback({
        type: 'ok',
        text: `Solicitud de video creada para ${pol.name}. El sistema lo producirá y te avisará aquí antes de subirlo a YouTube.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo solicitar el video.' });
    }
  };

  const removeVideoRequest = async (reqId) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'video_requests', reqId));
    } catch {
      /* noop */
    }
  };

  const updatePublishMode = async (nextMode) => {
    if (!db || savingMode) return;
    setSavingMode(true);
    try {
      await setDoc(
        doc(db, 'system_config', 'publish_settings'),
        { mode: nextMode, updatedAt: serverTimestamp(), updatedBy: user?.uid ?? '' },
        { merge: true },
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo cambiar el modo de publicación.' });
    } finally {
      setSavingMode(false);
    }
  };

  const approveVideoForYouTube = async (jobId) => {
    if (!db) return;
    try {
      await setDoc(
        doc(db, 'video_jobs', jobId),
        { approved_for_youtube: true, pending_youtube_approval: false, approvedAt: serverTimestamp() },
        { merge: true },
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo aprobar el video.' });
    }
  };

  const discardPendingVideo = async (jobId) => {
    if (!db) return;
    if (!window.confirm('¿Descartar este video de la cola de YouTube?')) return;
    try {
      await deleteDoc(doc(db, 'video_jobs', jobId));
    } catch {
      /* noop */
    }
  };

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

  const publishTop9GridSeed = async () => {
    if (!db || seedingMilei) return;
    setSeedingMilei(true);
    setFeedback(null);
    try {
      const resp = await fetch('/seed/top9-candidates.json', { cache: 'no-store' });
      if (!resp.ok) throw new Error('No se encontró /seed/top9-candidates.json');
      const payload = await resp.json();
      for (const rawPol of payload.politicians || []) {
        const { preserveExistingAnalysis, crossAccusationsPatch, ...pol } = rawPol;
        if (preserveExistingAnalysis) {
          // Solo actualiza orden/foto y suma cruces sin pisar los 6 ejes existentes de Guillermo Moreno
          await setDoc(
            doc(db, 'politicians', pol.id),
            {
              displayOrder: pol.displayOrder,
              ...(pol.photoUrl ? { photoUrl: pol.photoUrl } : {}),
              ...(Array.isArray(crossAccusationsPatch) && crossAccusationsPatch.length > 0
                ? { analysis: { crossAccusations: crossAccusationsPatch } }
                : {}),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } else {
          await setDoc(
            doc(db, 'politicians', pol.id),
            { ...pol, updatedAt: serverTimestamp(), createdAt: serverTimestamp() },
            { merge: true },
          );
        }
      }
      for (const st of payload.statements || []) {
        await setDoc(
          doc(db, 'statements', st.id),
          { ...st, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
          { merge: true },
        );
      }
      setFeedback({
        type: 'ok',
        text: '¡Grilla 3×3 publicada! Quedaron cargados los 9 dirigentes ordenados (Javier Milei #1 con 50 fuentes, 5 Shorts y 7 audios + Guillermo Moreno intacto).',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo publicar la grilla de 9 dirigentes.' });
    } finally {
      setSeedingMilei(false);
    }
  };

  const askAssistantFromHub = async (promptText) => {
    if (!db || !promptText?.trim()) return;
    try {
      await addDoc(collection(db, 'assistant_messages'), {
        role: 'user',
        text: promptText.trim(),
        status: 'pending',
        createdBy: user?.uid ?? '',
        createdAt: serverTimestamp(),
      });
      setAdminTab('assistant');
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo enviar la consulta a Gemini.' });
    }
  };

  const removePolitician = async (pol) => {
    if (!window.confirm(`¿Eliminar a ${pol.name} de A Quién Voto?`)) return;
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
                Volver a A Quién Voto
              </Link>
            </div>
          </div>
        )}

        {!loading && user && isAdmin && (
          <div className="animate-fade-up space-y-6">
            {/* Selector de pestaña Admin: siempre visible arriba (sticky) */}
            <div className="sticky top-16 z-10 -mx-2 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-ink-950/90 px-2 py-2 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setAdminTab('assistant')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  adminTab === 'assistant'
                    ? 'bg-brand-400 text-ink-950 shadow-sm'
                    : 'border border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Bot size={15} /> Asistente Gemini + NotebookLM
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('social')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  adminTab === 'social'
                    ? 'bg-brand-400 text-ink-950 shadow-sm'
                    : 'border border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Share2 size={15} /> Redes y Métricas
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('revisions')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  adminTab === 'revisions'
                    ? 'bg-brand-400 text-ink-950 shadow-sm'
                    : 'border border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <ShieldCheck size={15} /> Revisiones
                {pendingHumanRevisions.length > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {pendingHumanRevisions.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('panel')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  adminTab === 'panel'
                    ? 'bg-brand-400 text-ink-950 shadow-sm'
                    : 'border border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <LayoutDashboard size={15} /> Panel y Cupos
                {pendingVideos.length > 0 && (
                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-950">
                    {pendingVideos.length}
                  </span>
                )}
              </button>
            </div>

            {adminTab === 'assistant' ? (
              <AssistantChatTab user={user} />
            ) : adminTab === 'social' ? (
              <SocialHubTab user={user} politicians={politicians} onAskAssistant={askAssistantFromHub} />
            ) : adminTab === 'revisions' ? (
              <section className="space-y-4">
                <div className="card p-5">
                  <h2 className="text-base font-extrabold text-white">
                    Solicitudes de revisión validadas por la IA ({pendingHumanRevisions.length} pendientes)
                  </h2>
                  <p className="mt-1 text-xs text-white/55">
                    El filtro automático del VPS evalúa cada objeción contra el cuaderno oficial del dirigente.
                    Aquí aparecen las que superaron el filtro técnico para tu revisión humana.
                  </p>
                </div>

                {revisions.length === 0 ? (
                  <div className="card p-8 text-center text-sm text-white/50">
                    Todavía no hay solicitudes de revisión registradas.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {revisions.map((r) => (
                      <article
                        key={r.id}
                        className={`card space-y-2.5 p-4 ${
                          r.status === 'needs_human_review' ? 'border-rose-400/35 bg-rose-500/[0.04]' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">
                              {r.politicianName || r.politicianId} · {r.claimTitle}
                            </p>
                            <p className="text-[11px] text-white/45">Sección: {r.kind || 'análisis'}</p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              r.status === 'needs_human_review'
                                ? 'border-rose-400/40 bg-rose-500/20 text-rose-200'
                                : r.status === 'resolved'
                                  ? 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
                                  : r.status === 'pending_ai'
                                    ? 'border-sky-400/35 bg-sky-400/15 text-sky-200'
                                    : 'border-white/15 bg-white/5 text-white/55'
                            }`}
                          >
                            {r.status === 'needs_human_review'
                              ? 'Requiere revisión humana'
                              : r.status === 'pending_ai'
                                ? 'Analizando IA…'
                                : r.status === 'resolved'
                                  ? 'Revisada'
                                  : r.status === 'rejected_ai'
                                    ? 'Desestimada por IA'
                                    : 'Descartada'}
                          </span>
                        </div>

                        <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-white/85">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            Argumento del usuario
                          </p>
                          <p className="mt-1 whitespace-pre-line leading-relaxed">{r.argument}</p>
                          {r.sourceUrl && (
                            <a
                              href={r.sourceUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="mt-1.5 inline-block text-[11px] text-brand-300 underline hover:text-brand-200"
                            >
                              {r.sourceUrl}
                            </a>
                          )}
                        </div>

                        {r.aiReason && (
                          <div className="rounded-xl border border-brand-400/20 bg-brand-400/[0.06] p-2.5 text-xs text-brand-100/90">
                            <strong>Filtro IA (NotebookLM):</strong> {r.aiReason}
                            {r.webResearchNote && (
                              <p className="mt-1 text-[11px] text-emerald-300/90">✓ {r.webResearchNote}</p>
                            )}
                          </div>
                        )}

                        {r.status === 'needs_human_review' && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => updateRevisionStatus(r.id, 'pending_ai')}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/40 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-brand-400/25"
                            >
                              Re-analizar buscando fuentes nuevas (NotebookLM)
                            </button>
                            <button
                              type="button"
                              onClick={() => updateRevisionStatus(r.id, 'resolved')}
                              className="btn-primary py-1.5 text-xs"
                            >
                              Marcar como revisada
                            </button>
                            <button
                              type="button"
                              onClick={() => updateRevisionStatus(r.id, 'dismissed')}
                              className="btn-ghost py-1.5 text-xs"
                            >
                              Descartar
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <>
            {/* 0. Publicación en 1 clic de la grilla 3×3 (9 dirigentes + Milei 50 fuentes + 5 Shorts) */}
            <section className="card border-brand-400/25 bg-brand-400/[0.05] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-extrabold text-white">Grilla 3×3 lista: 9 dirigentes + Javier Milei (50 fuentes · 5 Shorts)</p>
                  <p className="mt-0.5 text-xs text-white/60">
                    Carga los 9 perfiles ordenados con fotos oficiales, el análisis completo de Milei, los 5 Shorts de hoy y mantiene intacto a Guillermo Moreno.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={seedingMilei}
                  onClick={publishTop9GridSeed}
                  className="btn-primary shrink-0 py-2 text-xs"
                >
                  {seedingMilei ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  {seedingMilei ? 'Publicando…' : 'Publicar grilla 3×3 en la web'}
                </button>
              </div>
              {feedback && (
                <p className={`mt-3 text-xs font-semibold ${feedback.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {feedback.text}
                </p>
              )}
            </section>

            <section className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                      publishMode === 'turbo'
                        ? 'bg-amber-400/15 text-amber-300'
                        : 'bg-emerald-400/15 text-emerald-300'
                    }`}
                  >
                    {publishMode === 'turbo' ? <Zap size={18} /> : <UploadCloud size={18} />}
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-white">Publicación en YouTube</h2>
                    <p className="mt-0.5 text-xs text-white/50">
                      {publishMode === 'turbo'
                        ? 'Modo Turbo activo: los Shorts y portadas se suben automáticamente apenas se generan.'
                        : 'Modo Confirmación activo: los videos y portadas se frenan aquí para que los apruebes antes de subir a YouTube.'}
                    </p>
                  </div>
                </div>

                <div className="inline-flex shrink-0 rounded-xl border border-white/10 bg-black/30 p-1">
                  <button
                    type="button"
                    disabled={savingMode}
                    onClick={() => updatePublishMode('confirm')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      publishMode === 'confirm'
                        ? 'bg-emerald-400 text-ink-950'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    <ShieldCheck size={13} /> Confirmar antes
                  </button>
                  <button
                    type="button"
                    disabled={savingMode}
                    onClick={() => updatePublishMode('turbo')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      publishMode === 'turbo'
                        ? 'bg-amber-400 text-ink-950'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    <Zap size={13} /> Modo Turbo
                  </button>
                </div>
              </div>

              {videoRequests.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-4">
                  <p className="text-xs font-bold text-sky-200">
                    Paso 1 · Producción de videos solicitados ({videoRequests.length}):
                  </p>
                  <ul className="space-y-2">
                    {videoRequests.map((vr) => (
                      <li
                        key={vr.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black/25 px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-white">{vr.politicianName || vr.politicianId}</p>
                          {vr.errorMessage && <p className="mt-0.5 text-xs text-rose-300">{vr.errorMessage}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-sky-400/30 bg-sky-400/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                            {vr.status === 'pendiente'
                              ? 'En cola de producción'
                              : vr.status === 'generando'
                                ? 'Generando video y portada…'
                                : vr.status === 'listo_para_aprobar'
                                  ? 'Listo para aprobar abajo'
                                  : vr.status === 'publicado'
                                    ? 'Publicado'
                                    : vr.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeVideoRequest(vr.id)}
                            aria-label="Eliminar solicitud de video"
                            className="rounded-lg p-1.5 text-white/35 transition hover:bg-white/10 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {pendingVideos.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-4">
                  <p className="text-xs font-bold text-amber-200">
                    Paso 2 · Esperando tu confirmación para subir a YouTube ({pendingVideos.length}):
                  </p>
                  <ul className="space-y-2">
                    {pendingVideos.map((v) => (
                      <li
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-white">{v.titulo_yt || v.id}</p>
                          <p className="truncate text-xs text-white/55">
                            {v.personaje_nombre || 'Candidato'} · {v.has_thumbnail ? 'Portada 1280×720 lista' : 'Video listo'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => approveVideoForYouTube(v.id)}
                            className="btn-primary py-1.5 text-xs"
                          >
                            <CheckCircle2 size={14} /> Aprobar para YouTube
                          </button>
                          <button
                            type="button"
                            onClick={() => discardPendingVideo(v.id)}
                            aria-label="Descartar video"
                            className="rounded-lg p-1.5 text-white/40 transition hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* 1. Medidor de Consumo y Cupos en vivo */}
            <QuotaStatusCard isAdmin={isAdmin} isLocalMode={false} />

            {/* 1b. Buzón editorial "Vistos por Juan" conectado 24/7 al VPS + NotebookLM */}
            <EditorialInboxCard />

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
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => requestVideoForPolitician(p)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-400/35 bg-brand-400/15 px-3 py-1.5 text-xs font-bold text-brand-200 transition hover:bg-brand-400/25"
                          >
                            <Film size={13} /> Generar video
                          </button>
                          <button
                            type="button"
                            onClick={() => removePolitician(p)}
                            aria-label={`Eliminar a ${p.name}`}
                            className="rounded-lg p-2 text-white/35 transition hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
