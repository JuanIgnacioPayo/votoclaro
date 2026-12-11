import { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Gauge,
  Lock,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import { db } from '../../lib/firebase';

const PACIFIC_TZ = 'America/Los_Angeles';
const ARG_TZ = 'America/Argentina/Buenos_Aires';

function formatNum(n) {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num)) return '0';
  try {
    return new Intl.NumberFormat('es-AR').format(Math.round(num));
  } catch {
    return String(Math.round(num));
  }
}

function getPacificDateKey(now) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: PACIFIC_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback UTC-8 aproximado
  }
  const approx = new Date(now.getTime() - 8 * 3600 * 1000);
  return approx.toISOString().slice(0, 10);
}

function getPacificIsoWeekKey(now) {
  const key = getPacificDateKey(now);
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt - yearStart) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function computeNextResets(now) {
  let hours = 0;
  let minutes = 0;
  let weekdayIdx = 1; // 1=Mon .. 7=Sun
  let artResetHour = '05:00 ART';

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: PACIFIC_TZ,
      hour12: false,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(now);
    const hRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
    hours = hRaw === 24 ? 0 : hRaw;
    minutes = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const wdMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
    weekdayIdx = wdMap[parts.find((p) => p.type === 'weekday')?.value] ?? 1;
  } catch {
    hours = (now.getUTCHours() + 16) % 24;
    minutes = now.getUTCMinutes();
  }

  const minsLeftDaily = Math.max(1, 24 * 60 - (hours * 60 + minutes));
  const nextDailyDate = new Date(now.getTime() + minsLeftDaily * 60 * 1000);

  try {
    const artTime = new Intl.DateTimeFormat('es-AR', {
      timeZone: ARG_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(nextDailyDate);
    artResetHour = `${artTime} ART`;
  } catch {
    artResetHour = '05:00 ART';
  }

  const daysUntilNextMonday = 7 - weekdayIdx; // 0 si es domingo (freno hoy a la medianoche), 6 si es lunes
  const minsLeftWeekly = daysUntilNextMonday * 24 * 60 + minsLeftDaily;

  const fmtDuration = (totalMins) => {
    const d = Math.floor(totalMins / (24 * 60));
    const h = Math.floor((totalMins % (24 * 60)) / 60);
    const m = totalMins % 60;
    if (d > 0) return `${d}d ${h}h`;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  return {
    dailyCountdown: fmtDuration(minsLeftDaily),
    weeklyCountdown: fmtDuration(minsLeftWeekly),
    artResetHour,
  };
}

function MeterTile({ icon: Icon, title, used, effectiveLimit, hardLimit, unit, resetLabel, accent = 'brand' }) {
  const safeHard = Math.max(1, Number(hardLimit) || 1);
  const safeEffective = Math.max(1, Number(effectiveLimit) || safeHard);
  const safeUsed = Math.max(0, Number(used) || 0);
  const remaining = Math.max(0, safeEffective - safeUsed);
  const pctHard = Math.min(100, Math.round((safeUsed / safeHard) * 100));
  const pctEffective = Math.min(100, Math.round((safeUsed / safeEffective) * 100));
  const brakeMarkerPct = Math.min(100, Math.round((safeEffective / safeHard) * 100));

  let barTone = 'bg-emerald-400';
  let statusBadge = 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300';
  let statusText = `${Math.max(0, 100 - pctEffective)}% libre`;

  if (safeUsed >= safeEffective) {
    barTone = 'bg-rose-400';
    statusBadge = 'border-rose-400/35 bg-rose-500/15 text-rose-200';
    statusText = 'Freno activo';
  } else if (pctEffective >= 70) {
    barTone = 'bg-amber-400';
    statusBadge = 'border-amber-400/35 bg-amber-400/15 text-amber-200';
  } else if (accent === 'violet') {
    barTone = 'bg-violet-400';
  } else if (accent === 'sky') {
    barTone = 'bg-sky-400';
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon size={15} className="shrink-0 text-white/55" />
          <span className="truncate text-xs font-bold text-white/85">{title}</span>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadge}`}>
          {statusText}
        </span>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Gastado</p>
          <p className="text-base font-extrabold tabular-nums text-white">
            {formatNum(safeUsed)}
            <span className="ml-1 text-[11px] font-medium text-white/45">/ {formatNum(safeEffective)}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Disponible</p>
          <p className={`text-base font-extrabold tabular-nums ${safeUsed >= safeEffective ? 'text-rose-300' : 'text-emerald-300'}`}>
            {formatNum(remaining)}
            {unit ? <span className="ml-1 text-[11px] font-medium text-white/45">{unit}</span> : null}
          </p>
        </div>
      </div>

      <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barTone}`}
          style={{ width: `${pctHard}%` }}
        />
        {brakeMarkerPct < 100 && (
          <div
            title={`Freno preventivo (${brakeMarkerPct}%)`}
            className="absolute inset-y-0 w-0.5 bg-white/65"
            style={{ left: `${brakeMarkerPct}%` }}
          />
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/45">
        <span>Tope total: {formatNum(safeHard)}</span>
        <span className="inline-flex items-center gap-1 text-white/55">
          <Clock size={10} /> {resetLabel}
        </span>
      </div>
    </div>
  );
}

export default function QuotaStatusCard({ isAdmin, isLocalMode }) {
  const [quota, setQuota] = useState(null);
  const [lock, setLock] = useState(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!db || !isAdmin || isLocalMode) return undefined;
    setError('');
    const unsubQuota = onSnapshot(
      doc(db, 'system_config', 'quota_state'),
      (snap) => {
        setQuota(snap.exists() ? snap.data() : {});
      },
      (err) => {
        setError(err?.code === 'permission-denied' ? 'Sin permisos de lectura en system_config/quota_state.' : 'No se pudo leer el medidor de cuotas.');
      },
    );
    const unsubLock = onSnapshot(
      doc(db, 'pipeline_state', 'current_lock'),
      (snap) => {
        setLock(snap.exists() ? snap.data() : null);
      },
      () => {},
    );
    return () => {
      unsubQuota();
      unsubLock();
    };
  }, [isAdmin, isLocalMode]);

  const resets = useMemo(() => computeNextResets(now), [now]);

  if (isLocalMode || !isAdmin) {
    return (
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 border-white/[0.08] bg-white/[0.02] px-4 py-3 text-xs text-white/60">
        <div className="flex items-center gap-2">
          <Gauge size={15} className="text-brand-300" />
          <span>
            <b className="text-white/85">Medidor de tokens y cupos en vivo:</b> iniciá sesión como administrador Firebase para consultar el consumo real de Gemini y YouTube en producción.
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          <ShieldCheck size={12} /> Plan Spark · $0
        </span>
      </div>
    );
  }

  const todayPacific = getPacificDateKey(now);
  const weekPacific = getPacificIsoWeekKey(now);

  const safetyMargin = Number(quota?.safety_margin ?? 0.85);
  const dailyTokenLimit = Number(quota?.daily_token_limit ?? 250_000);
  const weeklyTokenLimit = Number(quota?.weekly_token_limit ?? 1_400_000);
  const dailyRpdLimit = Number(quota?.daily_rpd_limit ?? 20);
  const ytDailyLimit = Number(quota?.youtube_daily_limit ?? 5);

  const dailyAlreadyReset = Boolean(quota?.last_reset_date && quota.last_reset_date !== todayPacific);
  const weeklyAlreadyReset = Boolean(quota?.last_weekly_reset_date && quota.last_weekly_reset_date !== weekPacific);

  const tokensToday = dailyAlreadyReset ? 0 : Number(quota?.tokens_used_today ?? 0);
  const rpdToday = dailyAlreadyReset ? 0 : Number(quota?.requests_used_today ?? 0);
  const ytToday = dailyAlreadyReset ? 0 : Number(quota?.youtube_uploads_today ?? 0);
  const tokensWeek = weeklyAlreadyReset ? 0 : Number(quota?.tokens_used_week ?? 0);

  const effDailyTokens = Math.floor(dailyTokenLimit * safetyMargin);
  const effWeeklyTokens = Math.floor(weeklyTokenLimit * safetyMargin);
  const effDailyRpd = Math.max(1, Math.floor(dailyRpdLimit * safetyMargin));

  let updatedLabel = 'Sin corridas registradas aún';
  if (quota?.updated_at) {
    try {
      updatedLabel = new Intl.DateTimeFormat('es-AR', {
        timeZone: ARG_TZ,
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(quota.updated_at)) + ' ART';
    } catch {
      updatedLabel = String(quota.updated_at).slice(0, 16);
    }
  }

  const lockActive = lock?.status === 'en_proceso' && lock?.active_personaje_id;

  return (
    <section className="card mb-6 overflow-hidden border-white/[0.09] bg-[#090e1a]/90">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.02] md:px-5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-400/15 text-brand-300">
            <Gauge size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-white">Consumo y Cupos en vivo</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <ShieldCheck size={11} /> Free Tier $0 · Freno {Math.round(safetyMargin * 100)}%
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-white/50">
              Reinicia diario en <b className="text-white/80">{resets.dailyCountdown}</b> ({resets.artResetHour}) · Semanal en{' '}
              <b className="text-white/80">{resets.weeklyCountdown}</b>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-white/55">
          {!expanded && (
            <span className="hidden tabular-nums sm:inline">
              Hoy: <b className="text-white">{formatNum(tokensToday)}</b> / {formatNum(effDailyTokens)} tok · YT{' '}
              <b className="text-white">{ytToday}</b>/{ytDailyLimit}
            </span>
          )}
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-white/[0.06] px-4 pb-4 pt-3.5 md:px-5">
          {error ? (
            <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MeterTile
                  icon={Sparkles}
                  title="Tokens Gemini (hoy)"
                  used={tokensToday}
                  effectiveLimit={effDailyTokens}
                  hardLimit={dailyTokenLimit}
                  unit="tok"
                  resetLabel={`en ${resets.dailyCountdown}`}
                  accent="sky"
                />
                <MeterTile
                  icon={Cpu}
                  title="Tokens Gemini (semana)"
                  used={tokensWeek}
                  effectiveLimit={effWeeklyTokens}
                  hardLimit={weeklyTokenLimit}
                  unit="tok"
                  resetLabel={`en ${resets.weeklyCountdown}`}
                  accent="violet"
                />
                <MeterTile
                  icon={Activity}
                  title="Requests Gemini (RPD)"
                  used={rpdToday}
                  effectiveLimit={effDailyRpd}
                  hardLimit={dailyRpdLimit}
                  unit="req"
                  resetLabel={`en ${resets.dailyCountdown}`}
                  accent="sky"
                />
                <MeterTile
                  icon={Video}
                  title="Subidas YouTube (hoy)"
                  used={ytToday}
                  effectiveLimit={ytDailyLimit}
                  hardLimit={ytDailyLimit}
                  unit="videos"
                  resetLabel={`en ${resets.dailyCountdown}`}
                  accent="brand"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/25 px-3 py-2 text-[11px] text-white/55">
                <div className="flex items-center gap-2">
                  <Lock size={12} className={lockActive ? 'text-amber-300' : 'text-emerald-300'} />
                  {lockActive ? (
                    <span>
                      Lote activo: <b className="text-white">{lock.active_personaje_id}</b> ({Number(lock.completed_items ?? 0)}/
                      {Number(lock.total_items ?? 0)} completados)
                    </span>
                  ) : (
                    <span>Cola secuencial libre (sin personaje bloqueado).</span>
                  )}
                </div>
                <span>Última actualización: {updatedLabel}</span>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
