import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Calendar, CheckCircle2, ExternalLink, Eye, Heart, Landmark, Mail, ShieldCheck } from 'lucide-react';
import Logo from './Logo';
import { db } from '../lib/firebase';
import { useSiteStats } from '../lib/SiteStatsContext';

const nf = new Intl.NumberFormat('es-AR');
const SUPPORT_URL = import.meta.env.VITE_SUPPORT_URL || '';

export default function SiteFooter() {
  const { visits, launchedLabel, loading, isExcluded } = useSiteStats();
  const formattedVisits = typeof visits === 'number' ? nf.format(visits) : loading ? '…' : '—';
  const [email, setEmail] = useState('');
  const [subStatus, setSubStatus] = useState('idle'); // idle | sending | ok | error

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) || !db) {
      setSubStatus('error');
      return;
    }
    setSubStatus('sending');
    try {
      await addDoc(collection(db, 'newsletter_subscribers'), {
        email: clean,
        source: 'footer',
        createdAt: serverTimestamp(),
      });
      setSubStatus('ok');
      setEmail('');
    } catch {
      setSubStatus('error');
    }
  };

  return (
    <footer className="mt-auto border-t border-white/[0.07] bg-ink-950/90 pb-10 pt-8">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-3 sm:px-5 lg:px-6">
        {/* Bloque destacado de independencia */}
        <div className="card relative overflow-hidden border-brand-400/20 bg-gradient-to-br from-brand-400/[0.07] via-white/[0.03] to-violet-500/[0.07] p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-200">
                  <Heart size={12} className="fill-brand-300/40 text-brand-300" />
                  Proyecto 100% independiente
                </span>
                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-white/75">
                  Sin baits, sin fakes, sin mentiras ni manipulaciones
                </span>
              </div>
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                Sin financiamiento, sin pauta y sin ningún organismo detrás.
              </h2>
              <p className="text-xs leading-relaxed text-white/70 sm:text-sm">
                Esta página no está financiada por ningún organismo, partido político ni empresa, y nadie pone plata para
                que esté en producción. Es un proyecto independiente hecho a pulmón por una persona que quiere al país.
              </p>

              {/* Resumen semanal gratuito + botón opcional de apoyo voluntario */}
              <div className="pt-2">
                {subStatus === 'ok' ? (
                  <p className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-200">
                    <CheckCircle2 size={14} /> ¡Listo! Te anotamos para recibir el resumen semanal (sin spam ni baits).
                  </p>
                ) : (
                  <form onSubmit={handleSubscribe} className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[220px] flex-1 max-w-xs">
                      <Mail size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (subStatus === 'error') setSubStatus('idle');
                        }}
                        placeholder="Tu email para el resumen semanal"
                        className="input w-full py-2 pl-8 pr-3 text-xs"
                        aria-label="Email para suscripción al resumen semanal"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={subStatus === 'sending'}
                      className="btn-primary py-2 text-xs"
                    >
                      {subStatus === 'sending' ? 'Guardando…' : 'Recibir resumen'}
                    </button>
                    {SUPPORT_URL && (
                      <a
                        href={SUPPORT_URL}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20"
                      >
                        <Heart size={12} /> Apoyar el proyecto
                      </a>
                    )}
                  </form>
                )}
                {subStatus === 'error' && (
                  <p className="mt-1 text-[11px] text-rose-300">
                    Revisá el email e intentá nuevamente.
                  </p>
                )}
              </div>
            </div>

            {/* Datos transparentes: inicio de actividades + visitas */}
            <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[340px]">
              <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
                  <Calendar size={12} className="text-brand-300" />
                  Inicio de actividades
                </p>
                <p className="mt-1.5 text-sm font-extrabold text-white">{launchedLabel}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
                  <Eye size={12} className="text-emerald-300" />
                  Visitas
                </p>
                <p className="mt-1.5 text-sm font-extrabold tabular-nums text-white">{formattedVisits}</p>
                {isExcluded && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-amber-300/90">
                    <ShieldCheck size={10} /> Tu visita no se cuenta
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Portal hermano: Congreso Argentino (votoclaro.com.ar) */}
        <a
          href="https://votoclaro.com.ar"
          target="_blank"
          rel="noopener"
          className="group flex flex-col justify-between gap-3 rounded-2xl border border-brand-400/25 bg-gradient-to-r from-brand-500/[0.08] via-white/[0.03] to-emerald-500/[0.08] p-4 transition hover:border-brand-400/55 hover:bg-brand-500/[0.12] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand-400/35 bg-brand-400/15 text-brand-200">
              <Landmark size={18} />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
                Portal hermano · Congreso Nacional Argentino
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-white">
                Seguimiento verificable de 257 Diputados y 72 Senadores en votoclaro.com.ar
              </p>
              <p className="mt-0.5 text-xs text-white/65">
                Votaciones nominales, proyectos, asistencia y actividad parlamentaria solo con fuentes oficiales.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-brand-400/40 bg-brand-400/15 px-3 py-1.5 text-xs font-extrabold text-brand-100 transition group-hover:bg-brand-400 group-hover:text-ink-950 sm:self-center">
            Ir a votoclaro.com.ar <ExternalLink size={12} />
          </span>
        </a>

        {/* Pie compacto con logo y links */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-5 text-xs text-white/45 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden h-4 w-px bg-white/10 sm:block" />
            <span>Información política verificable desde fuentes públicas.</span>
          </div>

          <nav className="flex flex-wrap items-center gap-4 font-semibold" aria-label="Enlaces del pie">
            <Link to="/" className="transition hover:text-white">
              Inicio
            </Link>
            <Link to="/chequeos" className="transition hover:text-white">
              Chequeos
            </Link>
            <Link to="/justicia" className="transition hover:text-white">
              Justicia
            </Link>
            <Link to="/perfiles" className="transition hover:text-white">
              Candidatos
            </Link>
            <Link to="/metodologia" className="transition hover:text-white">
              Cómo funciona
            </Link>
            <a
              href="https://votoclaro.com.ar"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 text-brand-300 transition hover:text-brand-200"
            >
              Congreso (votoclaro.com.ar) <ExternalLink size={11} />
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
