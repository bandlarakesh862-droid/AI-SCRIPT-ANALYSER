import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Clapperboard,
  Film,
  Loader2,
  Minus,
  Play,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEFAULT_ANIMATION_STYLE,
  PROJECT_ANIMATION_STYLES,
  PROJECT_GENRES,
  formatSlateCode,
  getAnimationMeta,
  type ProjectAnimationStyle,
} from '../shared/projectAnimations';

export interface CreateProjectInput {
  name: string;
  genre: string;
  description: string;
  tagline: string;
  seasonCount: number;
  animationStyle: ProjectAnimationStyle;
}

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: CreateProjectInput) => Promise<void>;
}

export function CreateProjectModal({
  open,
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const prefersReduced = useReducedMotion();
  const [name, setName] = useState('');
  const [genre, setGenre] = useState<string>('Sci-Fi Thriller');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [seasonCount, setSeasonCount] = useState(1);
  const [animationStyle, setAnimationStyle] = useState<ProjectAnimationStyle>(
    DEFAULT_ANIMATION_STYLE
  );
  const [previewKey, setPreviewKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  const activeMeta = getAnimationMeta(animationStyle);
  const displayName = name.trim() || 'Untitled Series';
  const slateCode = formatSlateCode(displayName, seasonCount);

  const handleSelectStyle = (style: ProjectAnimationStyle) => {
    setAnimationStyle(style);
    setPreviewKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter a project name with at least 2 characters.');
      setShakeTick((t) => t + 1);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onCreate({
        name: name.trim(),
        genre: genre.trim() || 'Drama',
        tagline: tagline.trim(),
        description: description.trim(),
        seasonCount,
        animationStyle,
      });
      setName('');
      setTagline('');
      setDescription('');
      setSeasonCount(1);
      setAnimationStyle(DEFAULT_ANIMATION_STYLE);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
      setShakeTick((t) => t + 1);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-project-title"
          data-testid="create-project-modal"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => !saving && onClose()}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          {/* Modal panel */}
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0E1422] shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0E1422]/95 px-5 sm:px-6 py-4 backdrop-blur">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10"
                  style={{
                    backgroundColor: `${activeMeta.accentHex}20`,
                    color: activeMeta.accentHex,
                  }}
                >
                  <Clapperboard className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2
                    id="create-project-title"
                    className="text-base font-semibold text-slate-900 dark:text-white"
                  >
                    Create New Project
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Name your story workspace and pick a launch animation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                aria-label="Close create project dialog"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
              {/* Left column: Form details */}
              <div className="space-y-4 lg:col-span-6">
                <AnimatePresence>
                  {error && (
                    <motion.div
                      key={`err-${shakeTick}`}
                      role="alert"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: [0, -6, 6, -3, 3, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35 }}
                      className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <label
                    htmlFor="modal-project-name"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Project Name
                  </label>
                  <input
                    id="modal-project-name"
                    type="text"
                    autoFocus
                    maxLength={120}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g., Harborline – Season 1"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080C16] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="modal-project-genre"
                      className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Genre
                    </label>
                    <select
                      id="modal-project-genre"
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080C16] px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                    >
                      {PROJECT_GENRES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Seasons
                    </span>
                    <div className="flex h-[42px] items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080C16] px-2">
                      <button
                        type="button"
                        aria-label="Decrease seasons"
                        onClick={() => setSeasonCount((s) => Math.max(1, s - 1))}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                        {seasonCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase seasons"
                        onClick={() => setSeasonCount((s) => Math.min(20, s + 1))}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-project-tagline"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Logline / Tagline <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="modal-project-tagline"
                    type="text"
                    maxLength={160}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="One line summarizing the world or arc"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080C16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-project-desc"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Premise / Notes <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="modal-project-desc"
                    rows={3}
                    maxLength={600}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Key timeline rules, flashbacks, or recurring props to watch..."
                    className="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080C16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Right column: Live Animated Preview & 5 Animation Styles */}
              <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Live Launch Preview
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewKey((k) => k + 1)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition-colors"
                    >
                      <Play className="h-3 w-3" />
                      Replay
                    </button>
                  </div>

                  {/* Mini stage */}
                  <div className="relative h-44 w-full overflow-hidden rounded-xl border border-slate-800 bg-[#060911] p-4 flex items-center justify-center">
                    <div
                      className="pointer-events-none absolute inset-0 opacity-90"
                      style={{
                        background: `radial-gradient(circle at 50% 50%, ${activeMeta.accentHex}30 0%, transparent 65%)`,
                      }}
                    />

                    <MiniAnimationPreview
                      key={`${animationStyle}-${previewKey}`}
                      style={animationStyle}
                      title={displayName}
                      genre={genre}
                      slateCode={slateCode}
                      accentHex={activeMeta.accentHex}
                      reduced={!!prefersReduced}
                    />
                  </div>
                </div>

                {/* 5 selectable animation themes */}
                <div>
                  <span className="mb-2 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Choose Launch Animation
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PROJECT_ANIMATION_STYLES.map((item) => {
                      const selected = item.id === animationStyle;
                      const isWide = item.id === 'curtain';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectStyle(item.id)}
                          aria-pressed={selected}
                          className={`group relative flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                            isWide ? 'sm:col-span-2' : ''
                          } ${
                            selected
                              ? 'border-blue-500/80 bg-blue-500/10 dark:bg-blue-500/15'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080C16]/70 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10"
                            style={{
                              backgroundColor: `${item.accentHex}22`,
                              color: item.accentHex,
                            }}
                          >
                            <StyleIcon style={item.id} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-1">
                              <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                {item.label}
                              </span>
                              {selected && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                              )}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {item.shortDesc}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer actions spanning both columns */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 lg:col-span-12">
                <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: activeMeta.accentHex }} />
                  <span>
                    Launches with <strong className="text-slate-700 dark:text-slate-200">{activeMeta.label}</strong> animation
                  </span>
                </p>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors shadow-lg shadow-blue-600/20"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Film className="h-3.5 w-3.5" />
                        Create &amp; Launch Project
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function StyleIcon({ style }: { style: ProjectAnimationStyle }) {
  if (style === 'clapperboard') return <Clapperboard className="h-4 w-4" />;
  if (style === 'iris') {
    return (
      <span className="relative flex h-4 w-4 items-center justify-center rounded-full border border-current">
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      </span>
    );
  }
  if (style === 'typewriter') {
    return <span className="font-mono text-xs font-bold leading-none">T_</span>;
  }
  if (style === 'warp') {
    return <Sparkles className="h-4 w-4" />;
  }
  return (
    <span className="flex h-3.5 w-4 items-center justify-between gap-[2px]">
      <span className="h-full w-1.5 rounded-[1px] bg-current opacity-85" />
      <span className="h-full w-1.5 rounded-[1px] bg-current opacity-85" />
    </span>
  );
}

function MiniAnimationPreview({
  style,
  title,
  genre,
  slateCode,
  accentHex,
  reduced,
}: {
  style: ProjectAnimationStyle;
  title: string;
  genre: string;
  slateCode: string;
  accentHex: string;
  reduced: boolean;
}) {
  if (style === 'clapperboard') {
    return (
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-[86%] overflow-hidden rounded-lg border border-white/15 bg-[#0F172A]"
      >
        <motion.div
          initial={reduced ? { rotate: 0 } : { rotate: -14 }}
          animate={{ rotate: 0 }}
          transition={{ duration: 0.25, delay: 0.12 }}
          style={{
            transformOrigin: 'left bottom',
            backgroundImage: `repeating-linear-gradient(-55deg, ${accentHex} 0 10px, #0B1120 10px 20px)`,
          }}
          className="h-5 w-full border-b border-white/15"
        />
        <div className="px-4 py-3.5">
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <span>{slateCode}</span>
            <span>Take 01</span>
          </div>
          <p className="mt-1.5 truncate text-lg font-bold text-white">{title}</p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-400">{genre}</p>
        </div>
      </motion.div>
    );
  }

  if (style === 'iris') {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        {!reduced &&
          [1, 2, 3].map((n) => (
            <motion.div
              key={n}
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 0.55 + n * 0.35, opacity: [0, 0.55, 0.15] }}
              transition={{ duration: 1.0, delay: n * 0.08 }}
              className="pointer-events-none absolute h-24 w-24 rounded-full border"
              style={{ borderColor: accentHex }}
            />
          ))}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="relative z-10 max-w-[90%] text-center"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: accentHex }}>
            {slateCode}
          </p>
          <p className="mt-1 truncate text-xl font-bold text-white">{title}</p>
          <p className="mt-1 font-mono text-[10px] text-slate-400">{genre}</p>
        </motion.div>
      </div>
    );
  }

  if (style === 'typewriter') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col justify-between py-1">
        <div className="flex justify-between px-1 opacity-55">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="h-2 w-3 rounded-[2px] border border-white/20 bg-white/10" />
          ))}
        </div>
        <div className="px-2 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: accentHex }}>
            FADE IN · {slateCode}
          </p>
          <motion.p
            initial={reduced ? { opacity: 0 } : { clipPath: 'inset(0 100% 0 0)' }}
            animate={reduced ? { opacity: 1 } : { clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="mt-1.5 truncate font-mono text-lg font-bold text-white"
          >
            {title}
          </motion.p>
        </div>
        <div className="flex justify-between px-1 opacity-55">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="h-2 w-3 rounded-[2px] border border-white/20 bg-white/10" />
          ))}
        </div>
      </div>
    );
  }

  if (style === 'warp') {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        {!reduced &&
          Array.from({ length: 10 }).map((_, i) => (
            <motion.div
              key={i}
              style={{
                rotate: `${i * 36}deg`,
                background: `linear-gradient(90deg, transparent, ${accentHex})`,
              }}
              initial={{ x: 0, opacity: 0 }}
              animate={{ x: ['0%', '130%'], opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.65, delay: (i % 3) * 0.06 }}
              className="pointer-events-none absolute left-1/2 top-1/2 h-[1.5px] w-16 origin-left -translate-y-1/2"
            />
          ))}
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.25 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="relative z-10 max-w-[90%] text-center"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400">
            Signal Locked
          </p>
          <p className="mt-1 truncate text-xl font-bold text-white">{title}</p>
          <p className="mt-1 font-mono text-[10px]" style={{ color: accentHex }}>
            {slateCode} · {genre}
          </p>
        </motion.div>
      </div>
    );
  }

  // Curtain
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg">
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="relative z-10 max-w-[90%] text-center"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: accentHex }}>
          Premiere · {slateCode}
        </p>
        <p className="mt-1 truncate text-xl font-bold text-white">{title}</p>
        <p className="mt-1 font-mono text-[10px] text-slate-400">{genre}</p>
      </motion.div>

      {!reduced && (
        <>
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: '-102%' }}
            transition={{ duration: 0.6, delay: 0.14, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 border-r bg-[#0B0F19]"
            style={{ borderColor: `${accentHex}80` }}
          />
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: '102%' }}
            transition={{ duration: 0.6, delay: 0.14, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none absolute inset-y-0 right-0 w-1/2 border-l bg-[#0B0F19]"
            style={{ borderColor: `${accentHex}80` }}
          />
        </>
      )}
    </div>
  );
}
