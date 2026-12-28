import { useEffect, useMemo, useState } from 'react';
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
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import {
  downloadProfileAvatarPng,
  downloadXBannerPng,
  downloadYouTubeBannerPng,
} from './brandAssets';

const RECOMMENDED_BIO =
  'Periodismo político verificable en Argentina. El dato oficial vs. la película completa. Todas las fuentes 👇 https://votoclaro-app.web.app';

const PLATFORMS = [
  {
    id: 'youtube',
    name: 'YouTube Shorts',
    shortName: 'YouTube',
    badgeCls: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
    accentText: 'text-rose-300',
    ringCls: 'border-rose-500/25',
    dotCls: 'bg-rose-400',
    supportsApiSync: true,
    studioUrl: 'https://studio.youtube.com',
    uploadUrl: 'https://studio.youtube.com',
    summary: 'Canal principal para Shorts 9:16 (hasta 3 min), portadas 1280×720 y sincronización automática de métricas.',
    steps: [
      {
        id: 'yt_channel',
        title: 'Crear o verificar el canal de A Quién Voto en YouTube',
        detail: 'Usá una cuenta de marca o tu cuenta de Google dedicada para el canal.',
        linkLabel: 'Abrir YouTube Studio',
        linkUrl: 'https://studio.youtube.com',
      },
      {
        id: 'yt_branding',
        title: 'Configurar foto de perfil, banner y bio con link a la app',
        detail: 'En YouTube Studio → Personalización, subí el avatar 1080×1080, el banner 2560×1440 y pegá la descripción oficial.',
        linkLabel: 'Ir a Personalización',
        linkUrl: 'https://studio.youtube.com/channel/UC/editing/details',
        copyLabel: 'Copiar descripción YouTube',
        copyText:
          'A Quién Voto · Periodismo político verificable en Argentina.\n\nAnalizamos el dato oficial vs. la película completa usando exclusivamente fuentes públicas (INDEC, SIPA, BCRA, OPC, Congreso y archivo verificado).\n\n🔎 Consultá todas las fuentes y perfiles en: https://votoclaro-app.web.app',
        assetAction: 'yt_pack',
        geminiPrompt:
          'Estoy configurando el paso 2 de YouTube (foto de perfil, banner, descripción y palabras clave del canal de A Quién Voto). Guíame paso a paso dónde hacer clic en YouTube Studio y dame 3 variantes de descripción + las mejores palabras clave del canal.',
      },
      {
        id: 'yt_verify_phone',
        title: 'Activar funciones intermedias (portadas personalizadas y Shorts > 1 min)',
        detail: 'En Configuración → Canal → Elegibilidad de funciones, verificá tu número de teléfono.',
        linkLabel: 'Verificación YouTube',
        linkUrl: 'https://www.youtube.com/verify',
      },
      {
        id: 'yt_api',
        title: 'Conectar API de subida y métricas (ya integrado en A Quién Voto)',
        detail: 'Una vez autorizado OAuth en tu VPS, las vistas, likes y comentarios de YouTube se sincronizan automáticamente cada hora.',
        linkLabel: 'Google Cloud Console',
        linkUrl: 'https://console.cloud.google.com/apis/dashboard',
      },
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    shortName: 'TikTok',
    badgeCls: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
    accentText: 'text-cyan-300',
    ringCls: 'border-cyan-500/25',
    dotCls: 'bg-cyan-400',
    supportsApiSync: false,
    studioUrl: 'https://www.tiktok.com/tiktokstudio',
    uploadUrl: 'https://www.tiktok.com/tiktokstudio/upload',
    summary: 'Motor principal de descubrimiento orgánico para videos verticales de 1:30 a 2:45 min con subtítulos.',
    steps: [
      {
        id: 'tt_signup',
        title: 'Crear la cuenta @votoclaro.ar (o @votoclaro_ok)',
        detail: 'Registrate con el mismo correo institucional de A Quién Voto para centralizar accesos.',
        linkLabel: 'Crear cuenta TikTok',
        linkUrl: 'https://www.tiktok.com/signup',
      },
      {
        id: 'tt_creator',
        title: 'Cambiar a Cuenta de Creador / Empresa y completar perfil',
        detail: 'Subí el logo de A Quién Voto (1080×1080), pegá la bio corta (máx. 80 caracteres) y activá las estadísticas.',
        linkLabel: 'Abrir TikTok Studio',
        linkUrl: 'https://www.tiktok.com/tiktokstudio',
        copyLabel: 'Copiar bio TikTok (74 chars)',
        copyText: 'Datos oficiales vs. discurso político 🇦🇷 Fuentes 👇 votoclaro-app.web.app',
        assetAction: 'avatar',
        geminiPrompt:
          'Estoy en el paso 2 de TikTok para A Quién Voto: cambiar a cuenta profesional/creador, elegir categoría y poner la bio (máximo 80 caracteres). Guíame paso a paso y dame 3 opciones de bio corta con gancho.',
      },
      {
        id: 'tt_upload_pc',
        title: 'Probar subida desde la PC (sin comprimir por WhatsApp)',
        detail: 'Subí el .mp4 directo desde TikTok Studio web para mantener la máxima nitidez.',
        linkLabel: 'Subir en TikTok Studio',
        linkUrl: 'https://www.tiktok.com/tiktokstudio/upload',
      },
      {
        id: 'tt_api_opt',
        title: 'Opcional futuro: solicitar acceso a TikTok Content Posting API',
        detail: 'Para publicar automático desde A Quién Voto en el futuro, podés registrar la app en TikTok Developers.',
        linkLabel: 'TikTok Developers',
        linkUrl: 'https://developers.tiktok.com/',
      },
    ],
  },
  {
    id: 'instagram',
    name: 'Instagram Reels',
    shortName: 'Instagram',
    badgeCls: 'border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-200',
    accentText: 'text-fuchsia-300',
    ringCls: 'border-fuchsia-500/25',
    dotCls: 'bg-fuchsia-400',
    supportsApiSync: false,
    studioUrl: 'https://business.facebook.com',
    uploadUrl: 'https://business.facebook.com/latest/composer',
    summary: 'Reels 9:16 hasta 3 minutos y comunidad fiel. Se gestiona y programa cómodo desde Meta Business Suite.',
    steps: [
      {
        id: 'ig_signup',
        title: 'Crear cuenta de Instagram con el mismo @usuario',
        detail: 'Elegí un nombre consistente con YouTube y TikTok para que la audiencia te encuentre fácil.',
        linkLabel: 'Crear cuenta Instagram',
        linkUrl: 'https://www.instagram.com/accounts/emailsignup/',
      },
      {
        id: 'ig_pro',
        title: 'Pasar a Cuenta Profesional (Creador o Medios de comunicación)',
        detail: 'En Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional (habilita métricas y API).',
        linkLabel: 'Abrir Instagram',
        linkUrl: 'https://www.instagram.com/',
      },
      {
        id: 'ig_meta_suite',
        title: 'Vincular con Meta Business Suite para subir y programar desde PC',
        detail: 'Te permite subir Reels desde el escritorio, ver alcances y programar publicaciones.',
        linkLabel: 'Abrir Meta Business Suite',
        linkUrl: 'https://business.facebook.com/',
      },
      {
        id: 'ig_bio',
        title: 'Subir foto de perfil, bio y enlace de A Quién Voto',
        detail: 'Subí el avatar 1080×1080, elegí categoría "Medios de comunicación / Noticias" y pegá la bio (máx. 150 chars).',
        linkLabel: 'Editar perfil IG',
        linkUrl: 'https://www.instagram.com/accounts/edit/',
        copyLabel: 'Copiar bio Instagram (128 chars)',
        copyText:
          'Periodismo político verificable 🇦🇷\nEl dato oficial vs. la película completa.\n📊 INDEC · SIPA · BCRA · Archivo\n👇 Todas las fuentes:',
        assetAction: 'avatar',
        geminiPrompt:
          'Estoy en Instagram configurando el perfil profesional de A Quién Voto (foto, categoría, bio de hasta 150 caracteres y link). Guíame paso a paso y sugerime 3 bios claras y atractivas.',
      },
    ],
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    shortName: 'X',
    badgeCls: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
    accentText: 'text-sky-300',
    ringCls: 'border-sky-500/25',
    dotCls: 'bg-sky-400',
    supportsApiSync: false,
    studioUrl: 'https://x.com/home',
    uploadUrl: 'https://x.com/compose/post',
    summary: 'Clave para debate político argentino: video vertical + hilo corto con las fuentes oficiales verificables.',
    steps: [
      {
        id: 'x_signup',
        title: 'Crear cuenta de X para A Quién Voto',
        detail: 'Reservá el mismo handle (@votoclaro_ar o similar) y verificá tu email.',
        linkLabel: 'Crear cuenta X',
        linkUrl: 'https://x.com/i/flow/signup',
      },
      {
        id: 'x_profile',
        title: 'Cargar logo, portada editorial y bio con link a A Quién Voto',
        detail: 'Subí el avatar 1080×1080, la portada 1500×500 y pegá la bio optimizada para X (máx. 160 caracteres).',
        linkLabel: 'Abrir perfil en X',
        linkUrl: 'https://x.com/settings/profile',
        copyLabel: 'Copiar bio X (142 chars)',
        copyText:
          'Periodismo político verificable en Argentina 🇦🇷 El dato oficial vs. la película completa (INDEC, SIPA, BCRA, OPC). Fuentes: votoclaro-app.web.app',
        assetAction: 'x_pack',
        geminiPrompt:
          'Estoy configurando la cuenta de X (Twitter) de A Quién Voto (foto, portada, bio de 160 caracteres y primer post fijado). Dame el paso a paso y un texto de bienvenida listo para fijar en el perfil.',
      },
      {
        id: 'x_post_format',
        title: 'Definir formato: Video + respuesta con fuentes oficiales',
        detail: 'En X conviene subir el video en el primer post y responder con el link a la ficha en A Quién Voto.',
        linkLabel: 'Publicar en X',
        linkUrl: 'https://x.com/compose/post',
      },
    ],
  },
];

const STATUS_BADGE = {
  not_configured: { label: 'Sin configurar', cls: 'border-white/15 bg-white/5 text-white/55' },
  in_progress: { label: 'En configuración', cls: 'border-amber-400/35 bg-amber-400/15 text-amber-200' },
  connected: { label: 'Conectada', cls: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200' },
};

function formatCompact(n) {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

function formatDate(ts) {
  if (!ts) return '—';
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
}

export default function SocialHubTab({ user, politicians = [], onAskAssistant }) {
  const [accounts, setAccounts] = useState({});
  const [posts, setPosts] = useState([]);
  const [syncRequests, setSyncRequests] = useState([]);
  const [openGuideId, setOpenGuideId] = useState(null);
  const [platformFilter, setPlatformFilter] = useState('all');
  const [copiedId, setCopiedId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [savingAccount, setSavingAccount] = useState(null);

  // Formulario inline de cada cuenta
  const [drafts, setDrafts] = useState({});

  // Modal / panel para registrar una subida manual o ver/editar métricas
  const [showNewPost, setShowNewPost] = useState(false);
  const [newPost, setNewPost] = useState({
    platform: 'youtube',
    title: '',
    politicianName: '',
    postUrl: '',
    caption: '',
    views: 0,
    likes: 0,
    comments: 0,
  });
  const [savingPost, setSavingPost] = useState(false);

  // Edición rápida de métricas inline
  const [editingMetricsId, setEditingMetricsId] = useState(null);
  const [metricsDraft, setMetricsDraft] = useState({ views: 0, likes: 0, comments: 0 });

  useEffect(() => {
    if (!db || !user) return undefined;

    const unsubAcc = onSnapshot(
      collection(db, 'social_accounts'),
      (snap) => {
        const map = {};
        snap.docs.forEach((d) => {
          map[d.id] = { id: d.id, ...d.data() };
        });
        setAccounts(map);
      },
      (err) => {
        setFeedback({ type: 'error', text: `No se pudieron leer las cuentas: ${err?.message ?? 'permiso denegado'}` });
      },
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'social_posts'), orderBy('createdAt', 'desc')),
      (snap) => setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {},
    );

    const unsubSync = onSnapshot(
      query(collection(db, 'social_sync_requests'), orderBy('createdAt', 'desc')),
      (snap) => setSyncRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {},
    );

    return () => {
      unsubAcc();
      unsubPosts();
      unsubSync();
    };
  }, [user]);

  const copyText = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      /* noop */
    }
  };

  const getAccount = (platformId) => {
    const raw = accounts[platformId] ?? {};
    return {
      status: raw.status ?? 'not_configured',
      handle: raw.handle ?? '',
      profileUrl: raw.profileUrl ?? '',
      completedSteps: Array.isArray(raw.completedSteps) ? raw.completedSteps : [],
      followers: Number(raw.followers) || 0,
      totalViews: Number(raw.totalViews) || 0,
      videoCount: Number(raw.videoCount) || 0,
      apiConnected: Boolean(raw.apiConnected),
      lastSyncedAt: raw.lastSyncedAt ?? null,
    };
  };

  const openGuide = (platformId) => {
    if (openGuideId === platformId) {
      setOpenGuideId(null);
      return;
    }
    const acc = getAccount(platformId);
    setDrafts((prev) => ({
      ...prev,
      [platformId]: {
        handle: acc.handle,
        profileUrl: acc.profileUrl,
        status: acc.status,
      },
    }));
    setOpenGuideId(platformId);
  };

  const toggleStep = async (platformId, stepId, totalSteps) => {
    if (!db) return;
    const acc = getAccount(platformId);
    const exists = acc.completedSteps.includes(stepId);
    const nextSteps = exists
      ? acc.completedSteps.filter((s) => s !== stepId)
      : [...acc.completedSteps, stepId];
    const autoStatus =
      acc.status === 'connected'
        ? 'connected'
        : nextSteps.length === 0
          ? 'not_configured'
          : nextSteps.length >= totalSteps
            ? 'connected'
            : 'in_progress';
    // Actualización optimista inmediata para respuesta instantánea al clic
    setAccounts((prev) => ({
      ...prev,
      [platformId]: {
        ...(prev[platformId] ?? {}),
        platform: platformId,
        completedSteps: nextSteps,
        status: autoStatus,
      },
    }));
    try {
      await setDoc(
        doc(db, 'social_accounts', platformId),
        {
          platform: platformId,
          completedSteps: nextSteps,
          status: autoStatus,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo guardar el paso.' });
    }
  };

  const saveAccountProfile = async (platformId) => {
    if (!db) return;
    const draft = drafts[platformId] ?? {};
    setSavingAccount(platformId);
    setFeedback(null);
    try {
      const handle = String(draft.handle ?? '').trim();
      const profileUrl = String(draft.profileUrl ?? '').trim();
      const nextStatus =
        draft.status && draft.status !== 'not_configured'
          ? draft.status
          : handle || profileUrl
            ? 'connected'
            : 'not_configured';
      await setDoc(
        doc(db, 'social_accounts', platformId),
        {
          platform: platformId,
          handle,
          profileUrl,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setFeedback({ type: 'ok', text: `Configuración de ${platformId.toUpperCase()} guardada.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo guardar la cuenta.' });
    } finally {
      setSavingAccount(null);
    }
  };

  const requestYouTubeSync = async () => {
    if (!db) return;
    setFeedback(null);
    try {
      await addDoc(collection(db, 'social_sync_requests'), {
        action: 'sync_youtube_metrics',
        platform: 'youtube',
        status: 'pending',
        requestedBy: user?.uid ?? '',
        createdAt: serverTimestamp(),
      });
      setFeedback({
        type: 'ok',
        text: 'Sincronización de YouTube solicitada. Ejecutá `python -m automation.social_sync` (o dejá el worker activo) para traer vistas, likes y comentarios en vivo.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo pedir la sincronización.' });
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!db || !newPost.title.trim()) return;
    setSavingPost(true);
    setFeedback(null);
    try {
      await addDoc(collection(db, 'social_posts'), {
        platform: newPost.platform,
        title: newPost.title.trim(),
        politicianName: newPost.politicianName.trim(),
        postUrl: newPost.postUrl.trim(),
        caption: newPost.caption.trim(),
        status: 'published',
        views: Number(newPost.views) || 0,
        likes: Number(newPost.likes) || 0,
        comments: Number(newPost.comments) || 0,
        createdAt: serverTimestamp(),
        publishedAt: serverTimestamp(),
        lastMetricsAt: serverTimestamp(),
      });
      setNewPost({
        platform: newPost.platform,
        title: '',
        politicianName: '',
        postUrl: '',
        caption: '',
        views: 0,
        likes: 0,
        comments: 0,
      });
      setShowNewPost(false);
      setFeedback({ type: 'ok', text: 'Publicación registrada en el Hub de Redes.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo registrar la publicación.' });
    } finally {
      setSavingPost(false);
    }
  };

  const saveInlineMetrics = async (postId) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'social_posts', postId), {
        views: Number(metricsDraft.views) || 0,
        likes: Number(metricsDraft.likes) || 0,
        comments: Number(metricsDraft.comments) || 0,
        lastMetricsAt: serverTimestamp(),
      });
      setEditingMetricsId(null);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudieron actualizar las métricas.' });
    }
  };

  const handleDeletePost = async (post, alsoDeleteRemote = false) => {
    if (!db) return;
    const msg = alsoDeleteRemote
      ? `¿Eliminar "${post.title}" de A Quién Voto Y solicitar su borrado definitivo en YouTube? Esta acción no se puede deshacer.`
      : `¿Quitar "${post.title}" del registro de publicaciones de A Quién Voto?`;
    if (!window.confirm(msg)) return;
    try {
      if (alsoDeleteRemote && post.platform === 'youtube' && post.externalId) {
        await addDoc(collection(db, 'social_sync_requests'), {
          action: 'delete_youtube_video',
          platform: 'youtube',
          externalId: post.externalId,
          postTitle: post.title,
          status: 'pending',
          requestedBy: user?.uid ?? '',
          createdAt: serverTimestamp(),
        });
      }
      await deleteDoc(doc(db, 'social_posts', post.id));
      setFeedback({
        type: 'ok',
        text: alsoDeleteRemote
          ? 'Eliminado del panel y enviado el pedido de borrado a YouTube.'
          : 'Publicación eliminada del panel.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message ?? 'No se pudo eliminar la publicación.' });
    }
  };

  const connectedCount = useMemo(
    () => PLATFORMS.filter((p) => getAccount(p.id).status === 'connected').length,
    [accounts],
  );

  const totals = useMemo(() => {
    return posts.reduce(
      (acc, p) => {
        acc.views += Number(p.views) || 0;
        acc.likes += Number(p.likes) || 0;
        acc.comments += Number(p.comments) || 0;
        return acc;
      },
      { views: 0, likes: 0, comments: 0 },
    );
  }, [posts]);

  const filteredPosts = useMemo(
    () => (platformFilter === 'all' ? posts : posts.filter((p) => p.platform === platformFilter)),
    [posts, platformFilter],
  );

  const pendingSyncCount = useMemo(
    () => syncRequests.filter((r) => r.status === 'pending').length,
    [syncRequests],
  );

  return (
    <div className="space-y-6">
      {/* 1. Cabecera y KPIs globales */}
      <section className="card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 px-2.5 py-0.5 text-[11px] font-bold text-brand-300">
              <Share2 size={12} /> Centro de Redes · A Quién Voto
            </div>
            <h2 className="mt-2 text-lg font-extrabold text-white">Estado, guías de alta y métricas</h2>
            <p className="mt-0.5 text-xs text-white/55">
              Configurá tus cuentas paso a paso, controlá tus subidas y seguí el rendimiento de cada video desde un solo lugar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText('bio', RECOMMENDED_BIO)}
              className="btn-ghost py-2 text-xs"
              title="Copiar bio oficial recomendada para todas tus redes"
            >
              {copiedId === 'bio' ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
              {copiedId === 'bio' ? 'Bio copiada' : 'Copiar bio oficial'}
            </button>
            <span
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200"
              title="Las vistas, likes y comentarios de YouTube se sincronizan automáticamente cada hora desde el VPS"
            >
              <RefreshCw size={13} className="text-emerald-300" /> Sync automático cada hora
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <p className="text-[11px] font-semibold text-white/45">Redes listas</p>
            <p className="mt-1 text-2xl font-extrabold text-white">
              {connectedCount}
              <span className="text-sm font-semibold text-white/40"> / {PLATFORMS.length}</span>
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <p className="text-[11px] font-semibold text-white/45">Publicaciones</p>
            <p className="mt-1 text-2xl font-extrabold text-white">{posts.length}</p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <p className="text-[11px] font-semibold text-white/45">Vistas acumuladas</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-300">{formatCompact(totals.views)}</p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <p className="text-[11px] font-semibold text-white/45">Interacciones (likes + com.)</p>
            <p className="mt-1 text-2xl font-extrabold text-brand-300">
              {formatCompact(totals.likes + totals.comments)}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              feedback.type === 'error'
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-white/50 hover:text-white">
              <X size={14} />
            </button>
          </div>
        )}
      </section>

      {/* 2. Kit de Marca listo para descargar + ayuda directa con Gemini */}
      <section className="card border-brand-400/20 bg-gradient-to-br from-brand-400/[0.06] to-transparent p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-400/15 text-brand-300">
              <ImageIcon size={18} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Kit de Marca listo para subir (1 clic)</h3>
              <p className="mt-0.5 text-xs text-white/60">
                Descargá las imágenes oficiales en la medida exacta de cada red para completar los pasos de foto y portada sin diseñar nada.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadProfileAvatarPng}
              className="btn-ghost py-2 text-xs"
              title="Foto de perfil cuadrada 1080×1080 para YouTube, TikTok, Instagram y X"
            >
              <Download size={14} className="text-brand-300" /> Foto Perfil (1080×1080)
            </button>
            <button
              type="button"
              onClick={downloadYouTubeBannerPng}
              className="btn-ghost py-2 text-xs"
              title="Banner YouTube 2560×1440 con zona segura centrada"
            >
              <Download size={14} className="text-rose-300" /> Banner YouTube
            </button>
            <button
              type="button"
              onClick={downloadXBannerPng}
              className="btn-ghost py-2 text-xs"
              title="Portada X / Twitter 1500×500"
            >
              <Download size={14} className="text-sky-300" /> Portada X
            </button>
            {onAskAssistant && (
              <button
                type="button"
                onClick={() =>
                  onAskAssistant(
                    'Ayudame a configurar desde cero las cuentas de YouTube, TikTok, Instagram y X de A Quién Voto. Dame una lista rápida de handles disponibles sugeridos, categorías recomendadas para cada red y un primer post fijado de presentación.',
                  )
                }
                className="btn-primary py-2 text-xs"
              >
                <Bot size={14} /> Pedir guía personalizada a Gemini
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. Tarjetas de las 4 redes con guía paso a paso integrada */}
      <section className="grid gap-4 md:grid-cols-2">
        {PLATFORMS.map((plat) => {
          const acc = getAccount(plat.id);
          const meta = STATUS_BADGE[acc.status] ?? STATUS_BADGE.not_configured;
          const doneCount = acc.completedSteps.length;
          const totalSteps = plat.steps.length;
          const pct = Math.round((doneCount / totalSteps) * 100);
          const isOpen = openGuideId === plat.id;
          const draft = drafts[plat.id] ?? {
            handle: acc.handle,
            profileUrl: acc.profileUrl,
            status: acc.status,
          };

          return (
            <div key={plat.id} className={`card flex flex-col justify-between p-5 ${plat.ringCls}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${plat.dotCls}`} />
                      <h3 className="text-sm font-extrabold text-white">{plat.name}</h3>
                    </div>
                    <p className="mt-1 text-xs text-white/55">{plat.summary}</p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.cls}`}>
                    {meta.label}
                  </span>
                </div>

                {/* Datos de cuenta + barra de progreso */}
                <div className="mt-4 space-y-2.5 rounded-xl border border-white/[0.06] bg-black/25 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white/80">
                      {acc.handle ? acc.handle : <span className="text-white/35">Sin @usuario cargado</span>}
                    </span>
                    {acc.followers > 0 && (
                      <span className="text-[11px] font-semibold text-emerald-300">
                        {formatCompact(acc.followers)} seguidores
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-white/50">
                      <span>Checklist de configuración</span>
                      <span className="font-bold text-white/75">
                        {doneCount}/{totalSteps} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-brand-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Acciones de tarjeta */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openGuide(plat.id)}
                  className="btn-ghost flex-1 justify-center py-2 text-xs"
                >
                  <Settings2 size={14} />
                  {acc.status === 'connected' ? 'Configuración y guía' : 'Guía de alta paso a paso'}
                  {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                <a
                  href={acc.profileUrl || plat.uploadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost py-2 text-xs"
                  title={acc.profileUrl ? 'Abrir perfil' : 'Abrir estudio de subida'}
                >
                  <UploadCloud size={14} />
                  {acc.profileUrl ? 'Perfil' : 'Subir'}
                  <ExternalLink size={12} />
                </a>
              </div>

              {/* Drawer expandible: Guía paso a paso + formulario de cuenta */}
              {isOpen && (
                <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                      Pasos para dejar {plat.shortName} listo
                    </p>
                    {plat.steps.map((step, idx) => {
                      const checked = acc.completedSteps.includes(step.id);
                      return (
                        <div
                          key={step.id}
                          className={`rounded-xl border p-3 transition ${
                            checked
                              ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                              : 'border-white/[0.08] bg-white/[0.02]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleStep(plat.id, step.id, totalSteps)}
                              className="mt-0.5 shrink-0 text-white/75 hover:text-brand-300"
                              aria-label="Marcar paso"
                            >
                              {checked ? (
                                <CheckCircle2 size={17} className="text-emerald-400" />
                              ) : (
                                <Circle size={17} className="text-white/30" />
                              )}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-xs font-bold ${
                                  checked ? 'text-emerald-200 line-through decoration-emerald-400/50' : 'text-white'
                                }`}
                              >
                                {idx + 1}. {step.title}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-white/55">{step.detail}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {step.linkUrl && (
                                  <a
                                    href={step.linkUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-bold hover:bg-white/10 ${plat.accentText}`}
                                  >
                                    {step.linkLabel} <ExternalLink size={11} />
                                  </a>
                                )}
                                {step.copyText && (
                                  <button
                                    type="button"
                                    onClick={() => copyText(`step-${step.id}`, step.copyText)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white/80 hover:bg-white/10"
                                  >
                                    {copiedId === `step-${step.id}` ? (
                                      <Check size={11} className="text-emerald-300" />
                                    ) : (
                                      <Copy size={11} />
                                    )}
                                    {copiedId === `step-${step.id}` ? '¡Copiado!' : step.copyLabel || 'Copiar texto'}
                                  </button>
                                )}
                                {step.assetAction === 'avatar' && (
                                  <button
                                    type="button"
                                    onClick={downloadProfileAvatarPng}
                                    className="inline-flex items-center gap-1 rounded-lg border border-brand-400/25 bg-brand-400/10 px-2 py-1 text-[11px] font-semibold text-brand-200 hover:bg-brand-400/20"
                                  >
                                    <Download size={11} /> Bajar foto
                                  </button>
                                )}
                                {step.assetAction === 'yt_pack' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={downloadProfileAvatarPng}
                                      className="inline-flex items-center gap-1 rounded-lg border border-brand-400/25 bg-brand-400/10 px-2 py-1 text-[11px] font-semibold text-brand-200 hover:bg-brand-400/20"
                                    >
                                      <Download size={11} /> Foto
                                    </button>
                                    <button
                                      type="button"
                                      onClick={downloadYouTubeBannerPng}
                                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/25 bg-rose-400/10 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-400/20"
                                    >
                                      <Download size={11} /> Banner YT
                                    </button>
                                  </>
                                )}
                                {step.assetAction === 'x_pack' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={downloadProfileAvatarPng}
                                      className="inline-flex items-center gap-1 rounded-lg border border-brand-400/25 bg-brand-400/10 px-2 py-1 text-[11px] font-semibold text-brand-200 hover:bg-brand-400/20"
                                    >
                                      <Download size={11} /> Foto
                                    </button>
                                    <button
                                      type="button"
                                      onClick={downloadXBannerPng}
                                      className="inline-flex items-center gap-1 rounded-lg border border-sky-400/25 bg-sky-400/10 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-400/20"
                                    >
                                      <Download size={11} /> Portada X
                                    </button>
                                  </>
                                )}
                                {onAskAssistant && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAskAssistant(
                                        step.geminiPrompt ||
                                          `Estoy configurando ${plat.name} para A Quién Voto y necesito ayuda con el paso "${step.title}". Explicame exactamente dónde hacer clic paso a paso y qué completar.`,
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-violet-400/25 bg-violet-500/10 px-2 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20"
                                    title="Enviar este paso a Gemini para que te guíe"
                                  >
                                    <Bot size={11} /> Ayuda con Gemini
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Guardar @handle, URL y estado */}
                  <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                      Datos de tu cuenta {plat.shortName}
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="block">
                        <span className="label text-[11px]">Usuario (@handle)</span>
                        <input
                          className="input py-2 text-xs"
                          placeholder="@votoclaro.ar"
                          value={draft.handle}
                          onChange={(e) =>
                            setDrafts((p) => ({
                              ...p,
                              [plat.id]: { ...draft, handle: e.target.value },
                            }))
                          }
                        />
                      </label>
                      <label className="block">
                        <span className="label text-[11px]">Estado</span>
                        <select
                          className="input py-2 text-xs"
                          value={draft.status}
                          onChange={(e) =>
                            setDrafts((p) => ({
                              ...p,
                              [plat.id]: { ...draft, status: e.target.value },
                            }))
                          }
                        >
                          <option value="not_configured">Sin configurar</option>
                          <option value="in_progress">En configuración</option>
                          <option value="connected">Conectada</option>
                        </select>
                      </label>
                    </div>
                    <label className="block">
                      <span className="label text-[11px]">URL del perfil / canal</span>
                      <input
                        className="input py-2 text-xs"
                        placeholder={`https://${plat.id === 'x' ? 'x.com' : plat.id + '.com'}/@votoclaro.ar`}
                        value={draft.profileUrl}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [plat.id]: { ...draft, profileUrl: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <button
                      type="button"
                      disabled={savingAccount === plat.id}
                      onClick={() => saveAccountProfile(plat.id)}
                      className="btn-primary w-full py-2 text-xs"
                    >
                      {savingAccount === plat.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      Guardar datos de {plat.shortName}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* 4. Gestor de Publicaciones y Métricas */}
      <section className="card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
              <BarChart3 size={17} className="text-brand-300" /> Publicaciones y métricas
            </h3>
            <p className="mt-0.5 text-xs text-white/50">
              Chequeá tus subidas en todas las redes, editá métricas o eliminá publicaciones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewPost((v) => !v)}
            className="btn-primary py-2 text-xs"
          >
            {showNewPost ? <X size={14} /> : <Plus size={14} />}
            {showNewPost ? 'Cerrar formulario' : 'Registrar subida'}
          </button>
        </div>

        {/* Formulario para registrar una nueva subida */}
        {showNewPost && (
          <form onSubmit={handleCreatePost} className="mt-4 space-y-3 rounded-xl border border-brand-400/25 bg-black/30 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="label text-[11px]">Red social</span>
                <select
                  className="input py-2 text-xs"
                  value={newPost.platform}
                  onChange={(e) => setNewPost((p) => ({ ...p, platform: e.target.value }))}
                >
                  {PLATFORMS.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="label text-[11px]">Título del video / publicación *</span>
                <input
                  required
                  className="input py-2 text-xs"
                  placeholder="Ej: ¿Por qué no alcanza si baja el IPC? (Canasta INDEC)"
                  value={newPost.title}
                  onChange={(e) => setNewPost((p) => ({ ...p, title: e.target.value }))}
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label text-[11px]">Candidato / Tema</span>
                <input
                  list="vc-politicians-list"
                  className="input py-2 text-xs"
                  placeholder="Ej: Javier Milei"
                  value={newPost.politicianName}
                  onChange={(e) => setNewPost((p) => ({ ...p, politicianName: e.target.value }))}
                />
                <datalist id="vc-politicians-list">
                  {politicians.map((pol) => (
                    <option key={pol.id} value={pol.name} />
                  ))}
                </datalist>
              </label>
              <label className="block">
                <span className="label text-[11px]">Link de la publicación</span>
                <input
                  type="url"
                  className="input py-2 text-xs"
                  placeholder="https://youtube.com/shorts/..."
                  value={newPost.postUrl}
                  onChange={(e) => setNewPost((p) => ({ ...p, postUrl: e.target.value }))}
                />
              </label>
            </div>

            <label className="block">
              <span className="label text-[11px]">Descripción / Hashtags (para copiar rápido entre redes)</span>
              <textarea
                rows={2}
                className="input py-2 text-xs"
                placeholder="Fuentes oficiales completas en https://votoclaro-app.web.app #A Quién Voto #Argentina"
                value={newPost.caption}
                onChange={(e) => setNewPost((p) => ({ ...p, caption: e.target.value }))}
              />
            </label>

            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="label text-[11px]">Vistas</span>
                <input
                  type="number"
                  min={0}
                  className="input py-2 text-xs"
                  value={newPost.views}
                  onChange={(e) => setNewPost((p) => ({ ...p, views: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="label text-[11px]">Likes</span>
                <input
                  type="number"
                  min={0}
                  className="input py-2 text-xs"
                  value={newPost.likes}
                  onChange={(e) => setNewPost((p) => ({ ...p, likes: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="label text-[11px]">Comentarios</span>
                <input
                  type="number"
                  min={0}
                  className="input py-2 text-xs"
                  value={newPost.comments}
                  onChange={(e) => setNewPost((p) => ({ ...p, comments: e.target.value }))}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewPost(false)} className="btn-ghost py-2 text-xs">
                Cancelar
              </button>
              <button type="submit" disabled={savingPost} className="btn-primary py-2 text-xs">
                {savingPost && <Loader2 size={14} className="animate-spin" />} Guardar publicación
              </button>
            </div>
          </form>
        )}

        {/* Filtros por red */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setPlatformFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              platformFilter === 'all'
                ? 'bg-brand-400 text-ink-950'
                : 'border border-white/10 bg-white/5 text-white/65 hover:text-white'
            }`}
          >
            Todas ({posts.length})
          </button>
          {PLATFORMS.map((pl) => {
            const count = posts.filter((p) => p.platform === pl.id).length;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => setPlatformFilter(pl.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  platformFilter === pl.id
                    ? 'bg-brand-400 text-ink-950'
                    : 'border border-white/10 bg-white/5 text-white/65 hover:text-white'
                }`}
              >
                {pl.shortName} ({count})
              </button>
            );
          })}
        </div>

        {/* Lista de publicaciones */}
        {filteredPosts.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-white/10 p-8 text-center">
            <Video size={26} className="mx-auto text-white/25" />
            <p className="mt-2 text-sm font-bold text-white/75">Todavía no hay publicaciones registradas aquí</p>
            <p className="mt-1 text-xs text-white/45">
              Los videos de YouTube se importan y sincronizan automáticamente cada hora desde el VPS, o podés tocar{' '}
              <strong>“Registrar subida”</strong> para seguir tus posts de TikTok, Instagram y X.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredPosts.map((post) => {
              const plat = PLATFORMS.find((p) => p.id === post.platform) ?? PLATFORMS[0];
              const isEditing = editingMetricsId === post.id;

              return (
                <div
                  key={post.id}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 transition hover:border-white/15"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${plat.badgeCls}`}>
                          {plat.shortName}
                        </span>
                        {post.politicianName && (
                          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/70">
                            {post.politicianName}
                          </span>
                        )}
                        <span className="text-[11px] text-white/40">{formatDate(post.publishedAt || post.createdAt)}</span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-bold text-white">{post.title}</h4>
                      {post.caption && <p className="mt-1 line-clamp-2 text-xs text-white/50">{post.caption}</p>}
                    </div>

                    {/* Acciones */}
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {post.postUrl && (
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-ghost px-2.5 py-1.5 text-xs"
                          title="Abrir publicación"
                        >
                          <ExternalLink size={13} /> Ver
                        </a>
                      )}
                      {post.caption && (
                        <button
                          type="button"
                          onClick={() => copyText(`cap-${post.id}`, `${post.title}\n\n${post.caption}`)}
                          className="btn-ghost px-2.5 py-1.5 text-xs"
                          title="Copiar título + descripción para otra red"
                        >
                          {copiedId === `cap-${post.id}` ? (
                            <Check size={13} className="text-emerald-300" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingMetricsId(null);
                          } else {
                            setEditingMetricsId(post.id);
                            setMetricsDraft({
                              views: Number(post.views) || 0,
                              likes: Number(post.likes) || 0,
                              comments: Number(post.comments) || 0,
                            });
                          }
                        }}
                        className="btn-ghost px-2.5 py-1.5 text-xs"
                        title="Actualizar métricas"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post, false)}
                        className="btn-ghost px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/15"
                        title="Eliminar registro del panel"
                      >
                        <Trash2 size={13} />
                      </button>
                      {post.platform === 'youtube' && post.externalId && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post, true)}
                          className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500/20"
                          title="Solicitar borrado también en YouTube"
                        >
                          Borrar en YT
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Métricas */}
                  {isEditing ? (
                    <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-white/10 pt-3">
                      <label className="w-24">
                        <span className="text-[10px] text-white/45">Vistas</span>
                        <input
                          type="number"
                          min={0}
                          className="input mt-0.5 py-1 text-xs"
                          value={metricsDraft.views}
                          onChange={(e) => setMetricsDraft((d) => ({ ...d, views: e.target.value }))}
                        />
                      </label>
                      <label className="w-24">
                        <span className="text-[10px] text-white/45">Likes</span>
                        <input
                          type="number"
                          min={0}
                          className="input mt-0.5 py-1 text-xs"
                          value={metricsDraft.likes}
                          onChange={(e) => setMetricsDraft((d) => ({ ...d, likes: e.target.value }))}
                        />
                      </label>
                      <label className="w-24">
                        <span className="text-[10px] text-white/45">Comentarios</span>
                        <input
                          type="number"
                          min={0}
                          className="input mt-0.5 py-1 text-xs"
                          value={metricsDraft.comments}
                          onChange={(e) => setMetricsDraft((d) => ({ ...d, comments: e.target.value }))}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => saveInlineMetrics(post.id)}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <Save size={13} /> Guardar
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-2.5 text-xs text-white/65">
                      <span className="inline-flex items-center gap-1.5">
                        <Eye size={13} className="text-white/40" />
                        <strong className="text-white">{formatCompact(post.views)}</strong> vistas
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Heart size={13} className="text-rose-300/75" />
                        <strong className="text-white">{formatCompact(post.likes)}</strong> likes
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MessageCircle size={13} className="text-sky-300/75" />
                        <strong className="text-white">{formatCompact(post.comments)}</strong> comentarios
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
