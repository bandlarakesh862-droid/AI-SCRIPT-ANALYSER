import fs from 'node:fs';
import path from 'node:path';
import { createDemoStoreState, DEFAULT_SETTINGS } from '../src/shared/sampleProject';
import type { StoreState } from '../src/shared/types';

const BUNDLED_DATA_DIR = path.resolve(process.cwd(), 'data');
const BUNDLED_STORE_PATH = path.resolve(BUNDLED_DATA_DIR, 'store.json');

// Vercel serverless functions have a read-only bundle filesystem except /tmp.
const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'scriptguard-data')
  : BUNDLED_DATA_DIR;
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function ensureSafePath(baseDir: string, targetPath: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Unsafe store file path detected.');
  }
  return resolvedTarget;
}

function normalizeStore(parsed: Partial<StoreState>): StoreState | null {
  if (!parsed || !Array.isArray(parsed.projects)) return null;
  return {
    projects: parsed.projects,
    episodes: Array.isArray(parsed.episodes) ? parsed.episodes : [],
    scenes: Array.isArray(parsed.scenes) ? parsed.scenes : [],
    issues: Array.isArray(parsed.issues) ? parsed.issues : [],
    correctionHistory: Array.isArray(parsed.correctionHistory)
      ? parsed.correctionHistory
      : [],
    chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    },
  };
}

let cachedStore: StoreState | null = null;

export function loadStore(): StoreState {
  if (cachedStore) return cachedStore;
  const safePath = ensureSafePath(DATA_DIR, STORE_PATH);

  for (const candidate of [safePath, BUNDLED_STORE_PATH]) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf-8');
        const normalized = normalizeStore(JSON.parse(raw) as Partial<StoreState>);
        if (normalized) {
          cachedStore = normalized;
          return cachedStore;
        }
      }
    } catch (err) {
      console.error(`[Store] Failed to read ${candidate}:`, err);
    }
  }

  cachedStore = createDemoStoreState();
  try {
    saveStore(cachedStore);
  } catch (err) {
    console.warn('[Store] Operating with in-memory demo store:', err);
  }
  return cachedStore;
}

export function saveStore(state: StoreState): void {
  cachedStore = state;
  const safePath = ensureSafePath(DATA_DIR, STORE_PATH);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = ensureSafePath(DATA_DIR, path.join(DATA_DIR, 'store.tmp.json'));
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, safePath);
  } catch (err) {
    console.warn('[Store] Failed to persist store to disk; keeping in memory:', err);
  }
}

export function resetDemoStore(): StoreState {
  const fresh = createDemoStoreState();
  saveStore(fresh);
  return fresh;
}
