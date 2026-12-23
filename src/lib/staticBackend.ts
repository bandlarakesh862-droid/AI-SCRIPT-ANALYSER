import {
  buildCharacterProfiles,
  calculateContinuityHealthScore,
  detectDuplicateScenes,
  retrieveRelevantScenes,
} from '../shared/ragEngine';
import {
  createDemoStoreState,
  DEFAULT_SETTINGS,
  DEMO_PROJECT_ID,
} from '../shared/sampleProject';
import {
  detectEpisodeBoundaries,
  parseScriptToScenes,
  sanitizeFilename,
} from '../shared/scriptParser';
import type {
  AppSettings,
  CharacterProfile,
  ChatMessage,
  ContradictionIssue,
  CorrectionHistoryEntry,
  EpisodeRecord,
  HealthScoreBreakdown,
  IssueStatus,
  ProjectRecord,
  RetrievalResult,
  SceneRecord,
  StoreState,
} from '../shared/types';
import type { AuthUser, BootstrapResponse, ProjectDetailResponse } from './api';

const STORE_KEY = 'scriptguard_static_store_v1';
const USERS_KEY = 'scriptguard_static_users_v1';

interface LocalUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeToken(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadLocalUsers(): LocalUserRecord[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalUserRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: LocalUserRecord[]): void {
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

function loadStaticStore(): StoreState {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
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
    }
  } catch {
    // Fall through to demo seed
  }
  const seeded = createDemoStoreState();
  saveStaticStore(seeded);
  return seeded;
}

function saveStaticStore(store: StoreState): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function mapActionToStatus(
  action:
    | 'Accept Suggestion'
    | 'Reject Suggestion'
    | 'Edit Suggestion'
    | 'Mark as Intentional'
    | 'Request Further Analysis',
  current: IssueStatus
): IssueStatus {
  if (action === 'Accept Suggestion') return 'Accepted';
  if (action === 'Reject Suggestion') return 'Rejected';
  if (action === 'Edit Suggestion') return 'Edited';
  if (action === 'Mark as Intentional') return 'Intentional';
  return current;
}

export const staticBackend = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; token: string }> {
    const name = payload.name.trim();
    const email = payload.email.trim().toLowerCase();
    if (name.length < 2) throw new Error('Name must be at least 2 characters.');
    if (!email.includes('@')) throw new Error('Enter a valid email address.');
    if (payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const users = loadLocalUsers();
    if (users.some((u) => u.email === email)) {
      throw new Error('An account with this email already exists in this browser.');
    }

    const salt = makeSalt();
    const passwordHash = await sha256Hex(`${salt}:${payload.password}`);
    const user: LocalUserRecord = {
      id: `local-${Date.now().toString(36)}`,
      name,
      email,
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    saveLocalUsers(users);

    return {
      user: { id: user.id, name: user.name, email: user.email, role: 'user' },
      token: makeToken(),
    };
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; token: string }> {
    const email = payload.email.trim().toLowerCase();
    const users = loadLocalUsers();
    const found = users.find((u) => u.email === email);
    if (!found) {
      throw new Error('No account found for that email. Create an account or use Demo Access.');
    }
    const candidate = await sha256Hex(`${found.salt}:${payload.password}`);
    if (candidate !== found.passwordHash) {
      throw new Error('Incorrect password. Please try again.');
    }
    return {
      user: { id: found.id, name: found.name, email: found.email, role: 'user' },
      token: makeToken(),
    };
  },

  async guestLogin(): Promise<{ user: AuthUser; token: string }> {
    return {
      user: {
        id: `guest-${makeSalt().slice(0, 8)}`,
        name: 'Guest Reviewer',
        email: 'demo-preview@scriptguard.local',
        role: 'guest',
      },
      token: makeToken(),
    };
  },

  async logout(): Promise<void> {
    // Session token lives in JS memory only; cleared by App.tsx
  },

  async bootstrap(): Promise<BootstrapResponse> {
    const store = loadStaticStore();
    const counts: BootstrapResponse['counts'] = {};
    for (const proj of store.projects) {
      counts[proj.id] = {
        episodes: store.episodes.filter((e) => e.projectId === proj.id).length,
        scenes: store.scenes.filter((s) => s.projectId === proj.id).length,
        issues: store.issues.filter((i) => i.projectId === proj.id).length,
      };
    }
    return {
      projects: store.projects,
      settings: store.settings,
      geminiConfigured: false,
      counts,
    };
  },

  async getProject(projectId: string): Promise<ProjectDetailResponse> {
    const store = loadStaticStore();
    const project = store.projects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');

    const episodes = store.episodes
      .filter((e) => e.projectId === projectId)
      .sort((a, b) => a.season - b.season || a.episodeNumber - b.episodeNumber);
    const scenes = store.scenes
      .filter((s) => s.projectId === projectId)
      .sort(
        (a, b) =>
          a.season - b.season ||
          a.episodeNumber - b.episodeNumber ||
          a.sceneNumber - b.sceneNumber
      );
    const issues = store.issues.filter((i) => i.projectId === projectId);
    const correctionHistory = store.correctionHistory
      .filter((h) => h.projectId === projectId)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const chatMessages = store.chatMessages
      .filter((m) => m.projectId === projectId)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    return {
      project,
      episodes,
      scenes,
      issues,
      correctionHistory,
      chatMessages,
      health: calculateContinuityHealthScore(issues, scenes.length),
      characters: buildCharacterProfiles(scenes, issues),
      duplicates: detectDuplicateScenes(scenes),
      geminiConfigured: false,
    };
  },

  async createProject(payload: {
    name: string;
    description: string;
    genre: string;
    tagline?: string;
    seasonCount?: number;
    animationStyle?: 'clapperboard' | 'iris' | 'typewriter' | 'warp' | 'curtain';
  }): Promise<{ project: ProjectRecord }> {
    const name = payload.name.trim();
    if (name.length < 2) {
      throw new Error('Enter a project name with at least 2 characters.');
    }
    const store = loadStaticStore();
    const now = new Date().toISOString();
    const project: ProjectRecord = {
      id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      description: payload.description.trim(),
      genre: payload.genre.trim() || 'Drama',
      tagline: payload.tagline?.trim() || `${payload.genre || 'Drama'} continuity workspace`,
      seasonCount: Math.max(1, Math.min(20, Math.floor(payload.seasonCount ?? 1))),
      animationStyle: payload.animationStyle ?? 'clapperboard',
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      analysisMode: 'none',
    };
    store.projects.unshift(project);
    saveStaticStore(store);
    return { project };
  },

  async deleteProject(projectId: string): Promise<{ deleted: boolean }> {
    const store = loadStaticStore();
    store.projects = store.projects.filter((p) => p.id !== projectId);
    store.episodes = store.episodes.filter((e) => e.projectId !== projectId);
    store.scenes = store.scenes.filter((s) => s.projectId !== projectId);
    store.issues = store.issues.filter((i) => i.projectId !== projectId);
    store.correctionHistory = store.correctionHistory.filter((h) => h.projectId !== projectId);
    store.chatMessages = store.chatMessages.filter((m) => m.projectId !== projectId);
    saveStaticStore(store);
    return { deleted: true };
  },

  async resetDemo(): Promise<{ ok: boolean; projectId: string; projects: ProjectRecord[] }> {
    const store = loadStaticStore();
    const freshDemo = createDemoStoreState();
    const customProjects = store.projects.filter((p) => p.id !== DEMO_PROJECT_ID);
    const customIds = new Set(customProjects.map((p) => p.id));

    const next: StoreState = {
      projects: [...freshDemo.projects, ...customProjects],
      episodes: [
        ...freshDemo.episodes,
        ...store.episodes.filter((e) => customIds.has(e.projectId)),
      ],
      scenes: [
        ...freshDemo.scenes,
        ...store.scenes.filter((s) => customIds.has(s.projectId)),
      ],
      issues: [
        ...freshDemo.issues,
        ...store.issues.filter((i) => customIds.has(i.projectId)),
      ],
      correctionHistory: [
        ...freshDemo.correctionHistory,
        ...store.correctionHistory.filter((h) => customIds.has(h.projectId)),
      ],
      chatMessages: [
        ...freshDemo.chatMessages,
        ...store.chatMessages.filter((m) => customIds.has(m.projectId)),
      ],
      settings: store.settings,
    };
    saveStaticStore(next);
    return { ok: true, projectId: DEMO_PROJECT_ID, projects: next.projects };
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
    const store = loadStaticStore();
    const project = store.projects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');

    const episodesAdded: EpisodeRecord[] = [];
    const scenesAdded: SceneRecord[] = [];
    const warnings: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const safeName = sanitizeFilename(file.name);
      const ext = safeName.split('.').pop()?.toLowerCase() ?? '';
      if (ext === 'pdf' || ext === 'docx') {
        warnings.push(
          `"${safeName}" requires the Node.js server to extract ${ext.toUpperCase()} text. On GitHub Pages, upload .txt, .fountain, or .md files.`
        );
        continue;
      }

      const rawText = (await file.text()).trim();
      if (!rawText) {
        warnings.push(`"${safeName}" was empty and skipped.`);
        continue;
      }

      const meta = metadata[i] ?? {
        season: 1,
        episodeNumber: store.episodes.filter((e) => e.projectId === projectId).length + 1,
        title: safeName.replace(/\.[^.]+$/, ''),
        description: '',
      };

      const segments = detectEpisodeBoundaries(rawText);
      const nextEpBase = meta.episodeNumber || store.episodes.filter((e) => e.projectId === projectId).length + 1;
      for (let sIdx = 0; sIdx < segments.length; sIdx += 1) {
        const seg = segments[sIdx];
        const episodeNumber = seg.episodeNumber ?? nextEpBase + sIdx;
        const episodeTitle = seg.title || meta.title;
        const epId = `ep-${projectId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const parsedScenes = parseScriptToScenes({
          projectId,
          season: meta.season || 1,
          episodeNumber,
          episodeTitle,
          rawText: seg.content,
          sourceFile: safeName,
        });

        const ep: EpisodeRecord = {
          id: epId,
          projectId,
          season: meta.season || 1,
          episodeNumber,
          title: episodeTitle,
          description: meta.description || '',
          sourceFile: safeName,
          fileType: ext.toUpperCase() || 'TXT',
          rawText: seg.content,
          sceneIds: parsedScenes.map((s) => s.id),
          uploadedAt: new Date().toISOString(),
        };

        store.episodes.push(ep);
        store.scenes.push(...parsedScenes);
        episodesAdded.push(ep);
        scenesAdded.push(...parsedScenes);
      }
    }

    project.updatedAt = new Date().toISOString();
    saveStaticStore(store);

    return {
      episodesAdded,
      scenesAdded,
      embeddingsGenerated: false,
      warnings,
    };
  },

  async deleteEpisode(projectId: string, episodeId: string): Promise<void> {
    const store = loadStaticStore();
    const ep = store.episodes.find((e) => e.id === episodeId && e.projectId === projectId);
    if (!ep) return;
    const removedIds = new Set(ep.sceneIds);
    store.episodes = store.episodes.filter((e) => e.id !== episodeId);
    store.scenes = store.scenes.filter((s) => !removedIds.has(s.id));
    saveStaticStore(store);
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
    if (mode === 'gemini') {
      throw new Error(
        'Live Gemini API analysis requires the Node.js backend (AI Studio Publish). Switch to Demo / Local Analysis on GitHub Pages.'
      );
    }

    const store = loadStaticStore();
    const project = store.projects.find((p) => p.id === projectId);
    if (!project) throw new Error('Project not found.');
    const scenes = store.scenes.filter((s) => s.projectId === projectId);

    if (projectId === DEMO_PROJECT_ID) {
      const freshDemo = createDemoStoreState();
      store.issues = [
        ...store.issues.filter((i) => i.projectId !== DEMO_PROJECT_ID),
        ...freshDemo.issues,
      ];
    } else if (scenes.length > 0 && store.issues.filter((i) => i.projectId === projectId).length === 0) {
      const dupes = detectDuplicateScenes(scenes);
      const now = new Date().toISOString();
      dupes.slice(0, 3).forEach((d, idx) => {
        const a = scenes.find((s) => s.id === d.sceneAId);
        const b = scenes.find((s) => s.id === d.sceneBId);
        if (!a || !b) return;
        store.issues.push({
          issue_id: `LOCAL-${idx + 1}`,
          projectId,
          category: 'Storyline Consistency',
          severity: 'Medium',
          confidence: Math.min(95, Math.round(d.similarity * 100)),
          description: `High overlap (${Math.round(d.similarity * 100)}%) detected between ${a.sceneLabel} and ${b.sceneLabel}. Verify whether this beat is intentionally repeated.`,
          scene_a: {
            episode: a.episodeNumber,
            scene: a.sceneLabel,
            sceneId: a.id,
            evidence: a.rawText.slice(0, 220),
          },
          scene_b: {
            episode: b.episodeNumber,
            scene: b.sceneLabel,
            sceneId: b.id,
            evidence: b.rawText.slice(0, 220),
          },
          reasoning: 'Detected via local browser lexical similarity check.',
          recommendation: 'Confirm whether these scenes represent a flashback/echo or duplicate draft.',
          status: 'Needs Review',
          isDemo: true,
          classification: 'Potential Inconsistency',
          createdAt: now,
          updatedAt: now,
        });
      });
    }

    project.lastAnalyzedAt = new Date().toISOString();
    project.updatedAt = project.lastAnalyzedAt;
    project.analysisMode = 'demo';
    saveStaticStore(store);

    const issues = store.issues.filter((i) => i.projectId === projectId);
    return {
      mode: 'demo',
      issues,
      health: calculateContinuityHealthScore(issues, scenes.length),
      characters: buildCharacterProfiles(scenes, issues),
      scenesAnalyzed: scenes.length,
    };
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
    const store = loadStaticStore();
    const scenes = store.scenes.filter((s) => s.projectId === projectId);
    const results = retrieveRelevantScenes(scenes, payload.query, {
      episodeFilter: payload.episodeFilter ?? null,
      characterFilter: payload.characterFilter ?? null,
      locationFilter: payload.locationFilter ?? null,
      topK: payload.topK ?? store.settings.topK,
      minScore: 0.05,
    });
    return { results, semanticEnabled: false };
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
    const store = loadStaticStore();
    const issue = store.issues.find(
      (i) => i.projectId === projectId && i.issue_id === issueId
    );
    if (!issue) throw new Error('Issue not found.');

    const previousStatus = issue.status;
    issue.status = mapActionToStatus(payload.action, issue.status);
    if (payload.suggestionText?.trim()) {
      issue.editedSuggestion = payload.suggestionText.trim();
    }
    issue.updatedAt = new Date().toISOString();

    const historyEntry: CorrectionHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId,
      issueId,
      action: payload.action,
      previousStatus,
      newStatus: issue.status,
      note:
        payload.note?.trim() ||
        (payload.action === 'Request Further Analysis'
          ? 'Saved locally (Gemini deep re-analysis runs on the Node.js server).'
          : ''),
      suggestionText: payload.suggestionText,
      timestamp: issue.updatedAt,
    };
    store.correctionHistory.unshift(historyEntry);
    saveStaticStore(store);

    const projectIssues = store.issues.filter((i) => i.projectId === projectId);
    const sceneCount = store.scenes.filter((s) => s.projectId === projectId).length;
    return {
      issue,
      historyEntry,
      health: calculateContinuityHealthScore(projectIssues, sceneCount),
    };
  },

  async sendChat(
    projectId: string,
    payload: { question: string; attachmentText?: string; attachmentName?: string }
  ): Promise<{
    userMessage: ChatMessage;
    assistantMessage: ChatMessage;
    retrievalMode: string;
  }> {
    const store = loadStaticStore();
    const scenes = store.scenes.filter((s) => s.projectId === projectId);
    const now = new Date().toISOString();

    const userMessage: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      projectId,
      role: 'user',
      content: payload.question,
      attachmentName: payload.attachmentName,
      timestamp: now,
    };

    const hits = retrieveRelevantScenes(scenes, payload.question, {
      topK: Math.min(4, store.settings.topK || 4),
      minScore: 0.04,
    });

    const citations = hits.map((h) => ({
      episode: h.scene.episodeNumber,
      episodeTitle: h.scene.episodeTitle,
      sceneLabel: h.scene.sceneLabel,
      sceneId: h.scene.id,
      heading: h.scene.heading,
      snippet: h.scene.rawText.replace(/\s+/g, ' ').slice(0, 240),
      score: h.score,
    }));

    const reply =
      citations.length > 0
        ? `Local browser retrieval matched ${citations.length} relevant scene${citations.length === 1 ? '' : 's'} for "${payload.question}":\n\n` +
          citations
            .map(
              (c, idx) =>
                `${idx + 1}. **${c.sceneLabel} — ${c.heading}**\n   "${c.snippet.replace(/\s+/g, ' ').slice(0, 220)}"`
            )
            .join('\n\n') +
          `\n\n_Running in static GitHub Pages retrieval mode. Deploy with the Node.js server (AI Studio Publish) for full Gemini reasoning._`
        : `No closely matching scenes were found locally for "${payload.question}". Try referencing a character name, prop, or location from the uploaded scripts.`;

    const assistantMessage: ChatMessage = {
      id: `msg-a-${Date.now() + 1}`,
      projectId,
      role: 'assistant',
      content: reply,
      citations,
      timestamp: new Date(Date.now() + 5).toISOString(),
    };

    store.chatMessages.push(userMessage, assistantMessage);
    saveStaticStore(store);

    return {
      userMessage,
      assistantMessage,
      retrievalMode: 'Local Lexical BM25 (Static Hosting)',
    };
  },

  async clearChat(projectId: string): Promise<void> {
    const store = loadStaticStore();
    store.chatMessages = store.chatMessages.filter((m) => m.projectId !== projectId);
    saveStaticStore(store);
  },

  async updateSettings(patch: Partial<AppSettings>): Promise<{ settings: AppSettings }> {
    const store = loadStaticStore();
    store.settings = { ...store.settings, ...patch };
    saveStaticStore(store);
    return { settings: store.settings };
  },
};
