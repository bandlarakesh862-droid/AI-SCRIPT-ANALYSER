import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const BUNDLED_DATA_DIR = path.resolve(process.cwd(), 'data');
const BUNDLED_USERS_PATH = path.resolve(BUNDLED_DATA_DIR, 'users.json');

// Vercel serverless functions have a read-only bundle filesystem except /tmp.
const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'scriptguard-data')
  : BUNDLED_DATA_DIR;
const USERS_PATH = path.resolve(DATA_DIR, 'users.json');

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'guest';
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'guest';
}

interface SessionPayload {
  jti: string;
  user: PublicUser;
  exp: number;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const revokedTokens = new Set<string>();

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SECRET;
}

function ensureSafeUsersPath(targetPath = USERS_PATH): string {
  const base = path.resolve(DATA_DIR);
  const target = path.resolve(targetPath);
  if (!target.startsWith(base + path.sep)) {
    throw new Error('Unsafe users storage path detected.');
  }
  return target;
}

let cachedUsers: StoredUser[] | null = null;

function loadUsers(): StoredUser[] {
  if (cachedUsers) return cachedUsers;
  const safePath = ensureSafeUsersPath();
  const candidates =
    safePath === BUNDLED_USERS_PATH ? [safePath] : [safePath, BUNDLED_USERS_PATH];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          cachedUsers = parsed as StoredUser[];
          return cachedUsers;
        }
      }
    } catch (err) {
      console.error(`[Auth] Failed to read ${candidate}:`, err);
    }
  }
  cachedUsers = [];
  return cachedUsers;
}

function saveUsers(users: StoredUser[]): void {
  cachedUsers = users;
  const safePath = ensureSafeUsersPath();
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = ensureSafeUsersPath(path.resolve(DATA_DIR, 'users.tmp.json'));
    fs.writeFileSync(tmpPath, JSON.stringify(users, null, 2), 'utf-8');
    fs.renameSync(tmpPath, safePath);
  } catch (err) {
    console.warn('[Auth] Failed to persist users to disk; keeping in memory:', err);
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSession(user: PublicUser): string {
  const payload: SessionPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function getSessionUser(token: string | undefined): PublicUser | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!payload?.user?.id || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    return payload.user;
  } catch {
    return null;
  }
}

export function revokeSession(token: string | undefined): void {
  if (token) revokedTokens.add(token);
}

export function registerUser(params: {
  name: string;
  email: string;
  password: string;
}): { user: PublicUser; token: string } {
  const users = loadUsers();
  const normalizedEmail = params.email.trim().toLowerCase();

  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    const err = new Error('An account with this email already exists.') as Error & {
      status?: number;
    };
    err.status = 409;
    throw err;
  }

  const stored: StoredUser = {
    id: `usr-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
    name: params.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(params.password),
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, stored]);

  const publicUser: PublicUser = {
    id: stored.id,
    name: stored.name,
    email: stored.email,
    role: stored.role,
  };
  const token = createSession(publicUser);
  return { user: publicUser, token };
}

export function authenticateUser(params: {
  email: string;
  password: string;
}): { user: PublicUser; token: string } {
  const users = loadUsers();
  const normalizedEmail = params.email.trim().toLowerCase();
  const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!found || !verifyPassword(params.password, found.passwordHash)) {
    const err = new Error('Invalid email or password.') as Error & { status?: number };
    err.status = 401;
    throw err;
  }

  const publicUser: PublicUser = {
    id: found.id,
    name: found.name,
    email: found.email,
    role: found.role,
  };
  const token = createSession(publicUser);
  return { user: publicUser, token };
}

export function createGuestDemoSession(): { user: PublicUser; token: string } {
  const guestUser: PublicUser = {
    id: `guest-${crypto.randomBytes(4).toString('hex')}`,
    name: 'Guest Reviewer',
    email: 'demo-preview@scriptguard.local',
    role: 'guest',
  };
  const token = createSession(guestUser);
  return { user: guestUser, token };
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim() || undefined;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as Request & { authUser?: PublicUser }).authUser = user;
  next();
}
