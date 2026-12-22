export type ProjectAnimationStyle =
  | 'clapperboard'
  | 'iris'
  | 'typewriter'
  | 'warp'
  | 'curtain';

export interface ProjectAnimationMeta {
  id: ProjectAnimationStyle;
  label: string;
  shortDesc: string;
  accentHex: string;
  glowClass: string;
  badgeTextClass: string;
}

export const PROJECT_ANIMATION_STYLES: ProjectAnimationMeta[] = [
  {
    id: 'clapperboard',
    label: 'Clapperboard',
    shortDesc: 'Slate snap & flash',
    accentHex: '#3B82F6',
    glowClass: 'from-blue-500/25 via-indigo-500/10 to-transparent',
    badgeTextClass: 'text-blue-400',
  },
  {
    id: 'iris',
    label: 'Lens Iris',
    shortDesc: 'Radial aperture rings',
    accentHex: '#8B5CF6',
    glowClass: 'from-violet-500/25 via-blue-500/10 to-transparent',
    badgeTextClass: 'text-violet-400',
  },
  {
    id: 'typewriter',
    label: 'Typewriter Reel',
    shortDesc: 'Filmstrip title stamp',
    accentHex: '#10B981',
    glowClass: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    badgeTextClass: 'text-emerald-400',
  },
  {
    id: 'warp',
    label: 'Particle Warp',
    shortDesc: 'Orbital light streaks',
    accentHex: '#06B6D4',
    glowClass: 'from-cyan-500/25 via-sky-500/10 to-transparent',
    badgeTextClass: 'text-cyan-400',
  },
  {
    id: 'curtain',
    label: 'Studio Curtain',
    shortDesc: 'Split shutters unveil your title',
    accentHex: '#F59E0B',
    glowClass: 'from-amber-500/20 via-orange-500/10 to-transparent',
    badgeTextClass: 'text-amber-400',
  },
];

export const DEFAULT_ANIMATION_STYLE: ProjectAnimationStyle = 'clapperboard';

export const PROJECT_GENRES = [
  'Sci-Fi Thriller',
  'Drama',
  'Mystery',
  'Feature Film',
  'Web Series',
  'Historical Fiction',
  'Crime Noir',
  'Fantasy Series',
] as const;

export function getAnimationMeta(style?: ProjectAnimationStyle): ProjectAnimationMeta {
  return (
    PROJECT_ANIMATION_STYLES.find((item) => item.id === style) ??
    PROJECT_ANIMATION_STYLES[0]
  );
}

export function isValidAnimationStyle(value: string): value is ProjectAnimationStyle {
  return PROJECT_ANIMATION_STYLES.some((item) => item.id === value);
}

export function formatSlateCode(projectName: string, seasonCount: number): string {
  const cleaned = projectName
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .trim();
  const initials = cleaned
    ? cleaned
        .split(/\s+/)
        .slice(0, 3)
        .map((w) => w[0])
        .join('')
    : 'SG';
  const season = String(Math.max(1, Math.min(99, Math.floor(seasonCount || 1)))).padStart(2, '0');
  return `${initials}-S${season}`;
}
