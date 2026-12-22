import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const DATA_DIR = path.resolve(process.cwd(), 'data');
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

interface SessionEntry {
  token: string;
  user: PublicUser;
  expiresAt: number;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const sessions = new Map<string, SessionEntry>();

function ensureSafeUsersPath(): string {
  const base = path.resolve(DATA_DIR);
  const target = path.resolve(USERS_PATH);
  if (!target.startsWith(base + path.sep)) {
    throw new Error('Unsafe users storage path detected.');
  }
  return target;
}

let cachedUsers: StoredUser[] | null = null;

function loadUsers(): StoredUser[] {
  if (cachedUsers) return cachedUsers;
  const safePath = ensureSafeUsersPath();
  try {
    if (fs.existsSync(safePath)) {
      const raw = fs.readFileSync(safePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cachedUsers = parsed as StoredUser[];
        return cachedUsers;
      }
    }
  } catch (err) {
    console.error('[Auth] Failed to read users.json:', err);
  }
  cachedUsers = [];
  return cachedUsers;
}

function saveUsers(users: StoredUser[]): void {
  const safePath = ensureSafeUsersPath();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, 'users.tmp.json');
  if (!tmpPath.startsWith(path.resolve(DATA_DIR) + path.sep)) {
    throw new Error('Unsafe temp users storage path detected.');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(users, null, 2), 'utf-8');
  fs.renameSync(tmpPath, safePath);
  cachedUsers = users;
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

export function createSession(user: PublicUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    token,
    user,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function getSessionUser(token: string | undefined): PublicUser | null {
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return entry.user;
}

export function revokeSession(token: string | undefined): void {
  if (token) sessions.delete(token);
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
