import type {
  AppSettings,
  CharacterProfile,
  ChatCitation,
  ChatMessage,
  ContradictionIssue,
  CorrectionHistoryEntry,
  EpisodeRecord,
  HealthScoreBreakdown,
  ProjectRecord,
  RetrievalResult,
  SceneRecord,
} from '../shared/types';
import { staticBackend } from './staticBackend';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'guest';
}

const STATIC_ONLY = import.meta.env.VITE_STATIC_MODE === 'true';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  return fetch(url, { ...init, headers });
}

export interface BootstrapResponse {
  projects: ProjectRecord[];
  settings: AppSettings;
  geminiConfigured: boolean;
  counts: Record<string, { episodes: number; scenes: number; issues: number }>;
}

export interface ProjectDetailResponse {
  project: ProjectRecord;
  episodes: EpisodeRecord[];
  scenes: SceneRecord[];
  issues: ContradictionIssue[];
  correctionHistory: CorrectionHistoryEntry[];
  chatMessages: ChatMessage[];
  health: HealthScoreBreakdown;
  characters: CharacterProfile[];
  duplicates: Array<{ sceneAId: string; sceneBId: string; similarity: number }>;
  geminiConfigured: boolean;
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
    ) as Error & { status?: number; retrievedCitations?: ChatCitation[] };
    err.status = res.status;
    if (Array.isArray(data?.retrievedCitations)) {
      err.retrievedCitations = data.retrievedCitations;
    }
    throw err;
  }
  return data as T;
}

export const api = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; token: string }> {
    if (STATIC_ONLY) return staticBackend.register(payload);
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson<{ user: AuthUser; token: string }>(res);
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; token: string }> {
    if (STATIC_ONLY) return staticBackend.login(payload);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson<{ user: AuthUser; token: string }>(res);
  },

  async guestLogin(): Promise<{ user: AuthUser; token: string }> {
    if (STATIC_ONLY) return staticBackend.guestLogin();
    const res = await fetch('/api/auth/guest', { method: 'POST' });
    return handleJson<{ user: AuthUser; token: string }>(res);
  },

  async logout(): Promise<void> {
    if (STATIC_ONLY) return staticBackend.logout();
    await authFetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
  },

  async checkSession(): Promise<{ authenticated: boolean; user: AuthUser | null }> {
    if (STATIC_ONLY) {
      return { authenticated: false, user: null };
    }
    const res = await authFetch('/api/auth/session');
    return handleJson<{ authenticated: boolean; user: AuthUser | null }>(res);
  },

  async bootstrap(): Promise<BootstrapResponse> {
    if (STATIC_ONLY) return staticBackend.bootstrap();
    const res = await authFetch('/api/bootstrap');
    return handleJson<BootstrapResponse>(res);
  },

  async getProject(projectId: string): Promise<ProjectDetailResponse> {
    if (STATIC_ONLY) return staticBackend.getProject(projectId);
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}`);
    return handleJson<ProjectDetailResponse>(res);
  },

  async createProject(payload: {
    name: string;
    description: string;
    genre: string;
    tagline?: string;
    seasonCount?: number;
    animationStyle?: 'clapperboard' | 'iris' | 'typewriter' | 'warp' | 'curtain';
  }): Promise<{ project: ProjectRecord }> {
    if (STATIC_ONLY) return staticBackend.createProject(payload);
    const res = await authFetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson<{ project: ProjectRecord }>(res);
  },

  async deleteProject(projectId: string): Promise<{ deleted: boolean }> {
    if (STATIC_ONLY) return staticBackend.deleteProject(projectId);
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    });
    return handleJson<{ deleted: boolean }>(res);
  },

  async resetDemo(): Promise<{ ok: boolean; projectId: string; projects: ProjectRecord[] }> {
    if (STATIC_ONLY) return staticBackend.resetDemo();
    const res = await authFetch('/api/demo/reset', { method: 'POST' });
    return handleJson<{ ok: boolean; projectId: string; projects: ProjectRecord[] }>(res);
  },

  async uploadScripts(
    projectId: string,
    files: File[],
    metadata: Array<{ season: number; episodeNumber: number; title: string; description: string }>
  ): Promise<{
    episodesAdded: EpisodeRecord[];
    scenesAdded: SceneRecord[];
    embeddingsGenerated: boolean;
    warnings: string[];
  }> {
    if (STATIC_ONLY) return staticBackend.uploadScripts(projectId, files, metadata);
    const form = new FormData();
    for (const file of files) {
      form.append('files', file);
    }
    form.append('metadata', JSON.stringify(metadata));
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/upload`, {
      method: 'POST',
      body: form,
    });
    return handleJson(res);
  },

  async deleteEpisode(projectId: string, episodeId: string): Promise<void> {
    if (STATIC_ONLY) return staticBackend.deleteEpisode(projectId, episodeId);
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}`,
      { method: 'DELETE' }
    );
    await handleJson(res);
  },

  async analyzeProject(
    projectId: string,
    mode: 'demo' | 'gemini'
  ): Promise<{
    mode: 'demo' | 'gemini';
    issues: ContradictionIssue[];
    health: HealthScoreBreakdown;
    characters: CharacterProfile[];
    scenesAnalyzed: number;
  }> {
    if (STATIC_ONLY) return staticBackend.analyzeProject(projectId, mode);
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    return handleJson(res);
  },

  async searchScenes(
    projectId: string,
    payload: {
      query: string;
      episodeFilter?: number | null;
      characterFilter?: string | null;
      locationFilter?: string | null;
      topK?: number;
    }
  ): Promise<{ results: RetrievalResult[]; semanticEnabled: boolean }> {
    if (STATIC_ONLY) return staticBackend.searchScenes(projectId, payload);
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson(res);
  },

  async updateIssue(
    projectId: string,
    issueId: string,
    payload: {
      action:
        | 'Accept Suggestion'
        | 'Reject Suggestion'
        | 'Edit Suggestion'
        | 'Mark as Intentional'
        | 'Request Further Analysis';
      note?: string;
      suggestionText?: string;
    }
  ): Promise<{
    issue: ContradictionIssue;
    historyEntry: CorrectionHistoryEntry;
    health: HealthScoreBreakdown;
  }> {
    if (STATIC_ONLY) return staticBackend.updateIssue(projectId, issueId, payload);
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/issues/${encodeURIComponent(issueId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    return handleJson(res);
  },

  async sendChat(
    projectId: string,
    payload: { question: string; attachmentText?: string; attachmentName?: string }
  ): Promise<{
    userMessage: ChatMessage;
    assistantMessage: ChatMessage;
    retrievalMode: string;
  }> {
    if (STATIC_ONLY) return staticBackend.sendChat(projectId, payload);
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson(res);
  },

  async clearChat(projectId: string): Promise<void> {
    if (STATIC_ONLY) return staticBackend.clearChat(projectId);
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/chat`, {
      method: 'DELETE',
    });
    await handleJson(res);
  },

  async updateSettings(patch: Partial<AppSettings>): Promise<{ settings: AppSettings }> {
    if (STATIC_ONLY) return staticBackend.updateSettings(patch);
    const res = await authFetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return handleJson(res);
  },
};
