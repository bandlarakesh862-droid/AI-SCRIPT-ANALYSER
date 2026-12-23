import { useState } from 'react';
import { motion } from 'framer-motion';
import { FolderPlus, RotateCcw, Trash2, ArrowRight, Film, Play, Sparkles } from 'lucide-react';
import type { ProjectRecord } from '../shared/types';
import { resolveAssetUrl } from '../lib/assets';
import { getAnimationMeta } from '../shared/projectAnimations';

interface ProjectsViewProps {
  projects: ProjectRecord[];
  counts: Record<string, { episodes: number; scenes: number; issues: number }>;
  activeProjectId: string | null;
  onSelectProject: (id: string, navigateToOverview?: boolean) => void;
  onOpenCreateProject: () => void;
  onReplayProjectAnimation: (project: ProjectRecord) => void;
  onDeleteProject: (id: string) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

const FALLBACK_DESK = resolveAssetUrl('/src/assets/images/empty_script_desk_1797861025966.jpg');

export function ProjectsView({
  projects,
  counts,
  activeProjectId,
  onSelectProject,
  onOpenCreateProject,
  onReplayProjectAnimation,
  onDeleteProject,
  onResetDemo,
}: ProjectsViewProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Projects
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Organize multi-episode television series, feature films, and web series workspaces.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Project
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenCreateProject}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0 shadow-lg shadow-blue-600/20 transition-colors"
          >
            <FolderPlus className="h-4 w-4" />
            New Project
          </motion.button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((proj, index) => {
          const stats = counts[proj.id] || { episodes: 0, scenes: 0, issues: 0 };
          const active = proj.id === activeProjectId;
          const imgSrc = proj.coverImage ? resolveAssetUrl(proj.coverImage) : FALLBACK_DESK;
          const imgFailed = brokenImages[proj.id];
          const animMeta = getAnimationMeta(proj.animationStyle);

          return (
            <motion.article
              key={proj.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.34,
                delay: Math.min(index * 0.06, 0.3),
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -3 }}
              className={`group flex flex-col overflow-hidden rounded-xl border bg-white dark:bg-[#111827] transition-colors ${
                active
                  ? 'border-blue-500/70'
                  : 'border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                {!imgFailed ? (
                  <img
                    src={imgSrc}
                    alt={`${proj.name} visual cover`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [proj.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950 text-blue-300">
                    <Film className="h-10 w-10 opacity-70" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80"
                  style={{ backgroundColor: animMeta.accentHex }}
                />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                  <span>{proj.genre}</span>
                  <span>{proj.isDemo ? 'Demo Data' : 'Custom Project'}</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {proj.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onReplayProjectAnimation(proj)}
                    title={`Preview ${animMeta.label} intro`}
                    aria-label={`Play ${proj.name} ${animMeta.label} animation`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-500 transition-colors"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {proj.description || proj.tagline}
                </p>

                <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  <Sparkles className="h-3 w-3 shrink-0" style={{ color: animMeta.accentHex }} />
                  <span>{animMeta.label} intro</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {proj.seasonCount} {proj.seasonCount === 1 ? 'season' : 'seasons'}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3 border-t border-slate-200/70 dark:border-slate-800/70 pt-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{stats.episodes} ep</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.scenes} scenes</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.issues} issues</span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap transition-colors"
                  >
                    {active ? 'Open Overview' : 'Switch Project'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      aria-label={`Delete project ${proj.name}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}

        {/* Animated dashed "Create New Project" card */}
        <motion.button
          type="button"
          onClick={onOpenCreateProject}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: Math.min(projects.length * 0.06, 0.32) }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.99 }}
          className="group flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700/90 bg-slate-50/70 dark:bg-[#0D1320]/60 p-6 text-center transition-colors hover:border-blue-500/70 hover:bg-blue-500/[0.04]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-blue-500 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
            <FolderPlus className="h-5 w-5" />
          </span>
          <span className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
            Create New Project
          </span>
          <span className="mt-1 max-w-[220px] text-xs text-slate-500 dark:text-slate-400">
            Pick a title and choose from 5 custom launch animations.
          </span>
        </motion.button>
      </div>
    </div>
  );
}
