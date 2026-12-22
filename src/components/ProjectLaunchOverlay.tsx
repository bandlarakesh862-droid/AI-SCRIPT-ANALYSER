import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import {
  formatSlateCode,
  getAnimationMeta,
  type ProjectAnimationStyle,
} from '../shared/projectAnimations';

interface ProjectLaunchOverlayProps {
  project: {
    name: string;
    genre: string;
    seasonCount: number;
    tagline?: string;
    animationStyle?: ProjectAnimationStyle;
  } | null;
  onComplete: () => void;
}

export function ProjectLaunchOverlay({
  project,
  onComplete,
}: ProjectLaunchOverlayProps) {
  const prefersReduced = useReducedMotion();
  const [typedCount, setTypedCount] = useState(0);

  const style = project?.animationStyle ?? 'clapperboard';
  const meta = getAnimationMeta(style);
  const title = project?.name ?? '';
  const slateCode = formatSlateCode(title, project?.seasonCount ?? 1);

  useEffect(() => {
    if (!project) return;
    setTypedCount(0);

    const totalMs = prefersReduced ? 650 : style === 'typewriter' ? 2900 : 2600;
    const finishTimer = window.setTimeout(onComplete, totalMs);

    let typeTimer: number | undefined;
    if (style === 'typewriter' && !prefersReduced) {
      const stepMs = Math.max(28, Math.min(75, Math.floor(950 / Math.max(1, title.length))));
      let count = 0;
      typeTimer = window.setInterval(() => {
        count += 1;
        setTypedCount(count);
        if (count >= title.length && typeTimer) {
          window.clearInterval(typeTimer);
        }
      }, stepMs);
    } else {
      setTypedCount(title.length);
    }

    return () => {
      window.clearTimeout(finishTimer);
      if (typeTimer) window.clearInterval(typeTimer);
    };
  }, [project, style, title, prefersReduced, onComplete]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key={`${style}-${title}`}
          data-testid="project-launch-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#060911]"
          role="dialog"
          aria-modal="true"
          aria-label={`Launching project ${project.name}`}
        >
          {/* Ambient radial tint */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${meta.accentHex}26 0%, transparent 60%)`,
            }}
          />

          {/* Skip button */}
          <button
            type="button"
            onClick={onComplete}
            className="absolute right-5 top-5 z-20 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur hover:bg-white/10 transition-colors"
          >
            Skip
            <X className="h-3.5 w-3.5" />
          </button>

          {/* Style-specific full-stage animations */}
          {style === 'clapperboard' && (
            <ClapperboardStage
              title={title}
              genre={project.genre}
              seasonCount={project.seasonCount}
              slateCode={slateCode}
              accentHex={meta.accentHex}
              reduced={!!prefersReduced}
            />
          )}

          {style === 'iris' && (
            <IrisStage
              title={title}
              genre={project.genre}
              seasonCount={project.seasonCount}
              slateCode={slateCode}
              accentHex={meta.accentHex}
              reduced={!!prefersReduced}
            />
          )}

          {style === 'typewriter' && (
            <TypewriterStage
              title={title}
              displayed={prefersReduced ? title : title.slice(0, typedCount)}
              genre={project.genre}
              seasonCount={project.seasonCount}
              slateCode={slateCode}
              accentHex={meta.accentHex}
              reduced={!!prefersReduced}
            />
          )}

          {style === 'warp' && (
            <WarpStage
              title={title}
              genre={project.genre}
              seasonCount={project.seasonCount}
              slateCode={slateCode}
              accentHex={meta.accentHex}
              reduced={!!prefersReduced}
            />
          )}

          {style === 'curtain' && (
            <CurtainStage
              title={title}
              genre={project.genre}
              seasonCount={project.seasonCount}
              slateCode={slateCode}
              accentHex={meta.accentHex}
              reduced={!!prefersReduced}
            />
          )}

          {/* Subtle footer status */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 0.78, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4 }}
            className="pointer-events-none absolute bottom-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300"
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: meta.accentHex }} />
            <span>{meta.label} Launch · Preparing Workspace</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface StageProps {
  title: string;
  genre: string;
  seasonCount: number;
  slateCode: string;
  accentHex: string;
  reduced: boolean;
}

function ClapperboardStage({ title, genre, seasonCount, slateCode, accentHex, reduced }: StageProps) {
  return (
    <div className="relative z-10 flex w-full max-w-xl flex-col items-center px-6">
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 24 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0F172A] shadow-2xl"
      >
        {/* Top hinged clapper bar */}
        <motion.div
          initial={reduced ? { rotate: 0 } : { rotate: -18 }}
          animate={{ rotate: 0 }}
          transition={{ duration: 0.28, delay: 0.22, ease: [0.7, 0, 0.84, 0] }}
          style={{ transformOrigin: 'left bottom' }}
          className="relative h-10 w-full overflow-hidden border-b border-white/15 bg-[#111827]"
        >
          <div
            className="h-full w-[120%] opacity-90"
            style={{
              backgroundImage: `repeating-linear-gradient(-55deg, ${accentHex} 0 18px, #0B1120 18px 36px)`,
            }}
          />
        </motion.div>

        {/* Bottom fixed stripe bar */}
        <div
          className="h-3 w-full opacity-75"
          style={{
            backgroundImage: `repeating-linear-gradient(55deg, ${accentHex} 0 14px, #0B1120 14px 28px)`,
          }}
        />

        {/* Slate body */}
        <div className="relative p-7 sm:p-9">
          {!reduced && (
            <motion.div
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '220%', opacity: [0, 0.6, 0] }}
              transition={{ duration: 0.55, delay: 0.48, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
          )}

          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
            <span>Slate {slateCode}</span>
            <span>Take 01 · Scene 001</span>
          </div>

          <motion.h2
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.45 }}
            className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight text-white"
          >
            {title}
          </motion.h2>

          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-4 font-mono text-xs">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Genre</span>
              <span className="mt-1 block text-slate-200">{genre}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Seasons</span>
              <span className="mt-1 block text-slate-200">{seasonCount}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Engine</span>
              <span className="mt-1 block text-blue-400">ScriptGuard</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function IrisStage({ title, genre, seasonCount, slateCode, accentHex, reduced }: StageProps) {
  const rings = [1, 2, 3, 4];
  return (
    <div className="relative z-10 flex h-full w-full items-center justify-center px-6">
      {!reduced &&
        rings.map((ring) => (
          <motion.div
            key={ring}
            initial={{ scale: 0.12, opacity: 0 }}
            animate={{ scale: 0.75 + ring * 0.42, opacity: [0, 0.45, 0.12] }}
            transition={{
              duration: 1.4,
              delay: ring * 0.1,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-none absolute h-64 w-64 rounded-full border"
            style={{ borderColor: accentHex }}
          />
        ))}

      {!reduced && (
        <motion.div
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1.25, opacity: 0.35 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute h-80 w-80 rounded-full border border-dashed"
          style={{ borderColor: accentHex }}
        />
      )}

      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-w-2xl text-center"
      >
        <p
          className="font-mono text-xs uppercase tracking-[0.28em]"
          style={{ color: accentHex }}
        >
          Aperture Open · {slateCode}
        </p>
        <h2 className="mt-4 text-4xl sm:text-5xl font-bold tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-4 font-mono text-xs text-slate-400">
          {genre} · Season{seasonCount > 1 ? `s 1–${seasonCount}` : ' 1'}
        </p>
      </motion.div>
    </div>
  );
}

function TypewriterStage({
  displayed,
  genre,
  seasonCount,
  slateCode,
  accentHex,
  reduced,
}: StageProps & { displayed: string }) {
  return (
    <div className="relative z-10 flex h-full w-full flex-col justify-between py-12">
      {/* Top filmstrip track */}
      <div className="overflow-hidden border-y border-white/10 bg-black/40 py-2">
        <motion.div
          initial={{ x: 0 }}
          animate={reduced ? { x: 0 } : { x: '-18%' }}
          transition={{ duration: 2.2, ease: 'linear' }}
          className="flex w-[140%] gap-6 px-4"
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="h-3.5 w-6 shrink-0 rounded-sm border border-white/15 bg-white/5"
            />
          ))}
        </motion.div>
      </div>

      {/* Center screenplay stamp */}
      <div className="mx-auto max-w-2xl px-6 text-center">
        <p
          className="font-mono text-xs uppercase tracking-[0.24em]"
          style={{ color: accentHex }}
        >
          FADE IN: · {slateCode}
        </p>
        <h2 className="mt-5 min-h-[3.5rem] font-mono text-3xl sm:text-5xl font-bold tracking-tight text-white">
          <span>{displayed}</span>
          {!reduced && (
            <motion.span
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.75, repeat: Infinity }}
              className="ml-1 inline-block h-8 sm:h-10 w-2.5 align-middle"
              style={{ backgroundColor: accentHex }}
            />
          )}
        </h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.45 }}
          className="mt-4 font-mono text-xs uppercase tracking-[0.18em] text-slate-400"
        >
          {genre} · {seasonCount} {seasonCount === 1 ? 'Season' : 'Seasons'}
        </motion.p>
      </div>

      {/* Bottom filmstrip track */}
      <div className="overflow-hidden border-y border-white/10 bg-black/40 py-2">
        <motion.div
          initial={{ x: '-18%' }}
          animate={reduced ? { x: '-18%' } : { x: 0 }}
          transition={{ duration: 2.2, ease: 'linear' }}
          className="flex w-[140%] gap-6 px-4"
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="h-3.5 w-6 shrink-0 rounded-sm border border-white/15 bg-white/5"
            />
          ))}
        </motion.div>
      </div>
    </div>
  );
}

const WARP_ANGLES = Array.from({ length: 16 }, (_, idx) => idx * 22.5);

function WarpStage({ title, genre, seasonCount, slateCode, accentHex, reduced }: StageProps) {
  return (
    <div className="relative z-10 flex h-full w-full items-center justify-center px-6">
      {!reduced &&
        WARP_ANGLES.map((angle, idx) => (
          <motion.div
            key={angle}
            style={{
              rotate: `${angle}deg`,
              background: `linear-gradient(90deg, transparent 0%, ${accentHex} 60%, #FFFFFF 100%)`,
            }}
            initial={{ x: 0, scaleX: 0.1, opacity: 0 }}
            animate={{
              x: ['0%', '190%'],
              scaleX: [0.3, 1.4, 0.2],
              opacity: [0, 0.9, 0],
            }}
            transition={{
              duration: 0.85,
              delay: (idx % 4) * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-[2px] w-48 origin-left -translate-y-1/2 rounded-full"
          />
        ))}

      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.35, filter: 'blur(10px)' }}
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.55, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-w-2xl text-center"
      >
        <div
          className="mx-auto mb-5 h-px w-24"
          style={{ backgroundColor: accentHex }}
        />
        <p className="font-mono text-xs uppercase tracking-[0.26em] text-slate-400">
          Signal Locked · {slateCode}
        </p>
        <h2 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-4 font-mono text-xs text-slate-400">
          {genre} · {seasonCount} {seasonCount === 1 ? 'Season' : 'Seasons'}
        </p>
      </motion.div>
    </div>
  );
}

function CurtainStage({ title, genre, seasonCount, slateCode, accentHex, reduced }: StageProps) {
  return (
    <div className="relative z-10 flex h-full w-full items-center justify-center px-6">
      {/* Revealed center title card */}
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-2xl text-center"
      >
        <p
          className="font-mono text-xs uppercase tracking-[0.28em]"
          style={{ color: accentHex }}
        >
          Premiere Workspace · {slateCode}
        </p>
        <h2 className="mt-4 text-4xl sm:text-5xl font-bold tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-4 font-mono text-xs text-slate-400">
          {genre} · {seasonCount} {seasonCount === 1 ? 'Season' : 'Seasons'}
        </p>
      </motion.div>

      {/* Dual studio shutter curtains sliding apart */}
      {!reduced && (
        <>
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: '-102%' }}
            transition={{ duration: 0.78, delay: 0.22, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 border-r bg-[#0B0F19]"
            style={{ borderColor: `${accentHex}88` }}
          />
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: '102%' }}
            transition={{ duration: 0.78, delay: 0.22, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none absolute inset-y-0 right-0 w-1/2 border-l bg-[#0B0F19]"
            style={{ borderColor: `${accentHex}88` }}
          />
          <motion.div
            initial={{ scaleY: 0, opacity: 1 }}
            animate={{ scaleY: 1, opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2"
            style={{ backgroundColor: accentHex }}
          />
        </>
      )}
    </div>
  );
}
