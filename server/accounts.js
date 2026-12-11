/**
 * User Accounts, Password Hashing (crypto.scrypt), Signed Session Tokens (HMAC-SHA256),
 * and Per-Account RPG Save Persistence for Kota Eldoria.
 *
 * Storage backends:
 * 1. Optional Upstash / Vercel KV REST API if UPSTASH_REDIS_REST_URL / KV_REST_API_URL is set.
 * 2. Persistent JSON file (/data/users.json) on Node.js servers (local, Render, Railway, VPS).
 * 3. Ephemeral /tmp/eldoria_users.json + signed token session continuity on Vercel serverless.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeColor, sanitizeNickname } from './players.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_VERCEL = Boolean(process.env.VERCEL);

const DATA_FILE = IS_VERCEL
  ? '/tmp/eldoria_users.json'
  : path.resolve(__dirname, '..', 'data', 'users.json');

const KV_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const KV_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
const USE_KV = Boolean(KV_URL && KV_TOKEN);

const AUTH_SECRET =
  process.env.AUTH_SECRET?.trim() ||
  crypto
    .createHash('sha256')
    .update(`kota-eldoria-secret-${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'kota-eldoria-rpg'}`)
    .digest('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

// Primary Admin usernames: always includes "admin" and "admin1", plus any comma-separated ADMIN_USERNAMES env var
const PRIMARY_ADMIN_USERNAMES = new Set(
  ['admin', 'admin1', ...String(process.env.ADMIN_USERNAMES || '').split(',')]
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean)
);

// Pre-seeded Admin accounts (stored as scrypt salt:hash so no plaintext password is kept in source)
const BUILT_IN_ACCOUNTS = {
  admin1: {
    username: 'admin1',
    nickname: 'Pelik',
    color: '#d9962b',
    role: 'admin',
    banned: false,
    banReason: '',
    passwordHash:
      '880efd66fe1b9b2b0cd2e9236553184d:0adda4eba7e8e66557b63359ba2f74d3d3105c493520f214b8db0af3c60798c0b54bde3dfee45cb0934a9549f16531053e1a7bfd204d53916ce1594b836b4593',
    createdAt: 1796950000000,
  },
};

export function isPrimaryAdminUsername(username) {
  return PRIMARY_ADMIN_USERNAMES.has(normalizeUsername(username));
}

export function resolveEffectiveRole(username, storedRole = 'player') {
  if (isPrimaryAdminUsername(username)) return 'admin';
  return storedRole === 'admin' ? 'admin' : 'player';
}

// In-memory cache synced with disk / KV
let usersCache = null;

function defaultSaveData() {
  return {
    fishing: {
      coins: 0,
      rodTier: 1,
      selectedBait: 'none',
      baitCounts: { shrimp: 0, neon: 0 },
      totalCaught: 0,
      bestCatch: null,
      inventory: [],
      discovered: {},
    },
    quests: {
      level: 1,
      xp: 0,
      progress: {},
      claimed: {},
      visitedRooms: [],
    },
    arcadeHighScore: 0,
    combat: {
      equippedItem: 'pickaxe',
      activeElement: 'fire',
      oresCollected: 0,
      dungeonsCleared: {},
    },
  };
}

function ensureBuiltInAccounts(users) {
  let added = false;
  for (const [key, seed] of Object.entries(BUILT_IN_ACCOUNTS)) {
    if (!users[key]) {
      users[key] = {
        ...seed,
        updatedAt: seed.createdAt,
        save: defaultSaveData(),
      };
      added = true;
    } else if (users[key].role !== 'admin') {
      users[key].role = 'admin';
      added = true;
    }
  }
  return added;
}

function loadUsersFromDisk() {
  if (usersCache) return usersCache;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        usersCache = parsed;
        if (ensureBuiltInAccounts(usersCache)) {
          persistUsersToDisk(usersCache);
        }
        return usersCache;
      }
    }
  } catch (err) {
    console.warn('[Accounts] Failed reading user store, starting fresh:', err?.message || err);
  }
  usersCache = {};
  ensureBuiltInAccounts(usersCache);
  return usersCache;
}

function persistUsersToDisk(users) {
  usersCache = users;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.warn('[Accounts] Failed writing user store:', err?.message || err);
  }
}

async function kvGetUser(username) {
  if (!USE_KV) return null;
  try {
    const res = await fetch(`${KV_URL}/get/${encodeURIComponent(`eldoria:user:${username}`)}`, {
      headers: { Authorization: `Bearer ${KV_TOKEN}` },
    });
    const data = await res.json();
    if (!data?.result) return null;
    return typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
  } catch {
    return null;
  }
}

async function kvSetUser(username, record) {
  if (!USE_KV) return;
  try {
    await fetch(`${KV_URL}/set/${encodeURIComponent(`eldoria:user:${username}`)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KV_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(record),
    });
  } catch (err) {
    console.warn('[Accounts:KV] Write failed:', err?.message || err);
  }
}

async function readUser(username) {
  const key = normalizeUsername(username);
  if (!key) return null;
  if (USE_KV) {
    const kvRecord = await kvGetUser(key);
    if (kvRecord) return kvRecord;
  }
  const users = loadUsersFromDisk();
  return users[key] ?? null;
}

async function writeUser(username, record) {
  const key = normalizeUsername(username);
  const users = loadUsersFromDisk();
  users[key] = record;
  persistUsersToDisk(users);
  if (USE_KV) {
    await kvSetUser(key, record);
  }
}

export function normalizeUsername(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase();
}

export function validateUsername(raw) {
  const cleaned = normalizeUsername(raw);
  if (!/^[a-z0-9_]{3,16}$/.test(cleaned)) {
    return {
      ok: false,
      error: 'Username harus 3–16 karakter (huruf, angka, atau underscore _).',
    };
  }
  return { ok: true, username: cleaned };
}

export function validatePassword(raw) {
  const pw = String(raw ?? '');
  if (pw.length < 6 || pw.length > 72) {
    return { ok: false, error: 'Password minimal 6 karakter.' };
  }
  return { ok: true, password: pw };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function base64UrlEncode(input) {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const full = mod ? padded + '='.repeat(4 - mod) : padded;
  return Buffer.from(full, 'base64').toString('utf8');
}

export function signSessionToken(user) {
  const role = resolveEffectiveRole(user.username, user.role);
  const payload = {
    u: user.username,
    n: user.nickname,
    c: user.color,
    r: role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(body)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${body}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(body)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (!payload?.u || !payload?.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function toPublicAccount(record) {
  const role = resolveEffectiveRole(record.username, record.role);
  return {
    username: record.username,
    nickname: record.nickname,
    color: record.color,
    role,
    isPrimaryAdmin: isPrimaryAdminUsername(record.username),
    banned: Boolean(record.banned),
    banReason: record.banReason || '',
    createdAt: record.createdAt,
    save: record.save || defaultSaveData(),
  };
}

function sanitizeSavePayload(raw) {
  const base = defaultSaveData();
  if (!raw || typeof raw !== 'object') return base;

  const f = raw.fishing || {};
  const q = raw.quests || {};

  return {
    fishing: {
      coins: Math.max(0, Math.min(9999999, Math.round(Number(f.coins) || 0))),
      rodTier: Math.max(1, Math.min(3, Math.round(Number(f.rodTier) || 1))),
      selectedBait: ['none', 'shrimp', 'neon'].includes(f.selectedBait) ? f.selectedBait : 'none',
      baitCounts: {
        shrimp: Math.max(0, Math.min(999, Math.round(Number(f.baitCounts?.shrimp) || 0))),
        neon: Math.max(0, Math.min(999, Math.round(Number(f.baitCounts?.neon) || 0))),
      },
      totalCaught: Math.max(0, Math.round(Number(f.totalCaught) || 0)),
      bestCatch: f.bestCatch && typeof f.bestCatch === 'object' ? f.bestCatch : null,
      inventory: Array.isArray(f.inventory) ? f.inventory.slice(0, 60) : [],
      discovered: f.discovered && typeof f.discovered === 'object' ? f.discovered : {},
    },
    quests: {
      level: Math.max(1, Math.min(99, Math.round(Number(q.level) || 1))),
      xp: Math.max(0, Math.round(Number(q.xp) || 0)),
      progress: q.progress && typeof q.progress === 'object' ? q.progress : {},
      claimed: q.claimed && typeof q.claimed === 'object' ? q.claimed : {},
      visitedRooms: Array.isArray(q.visitedRooms) ? q.visitedRooms.slice(0, 16) : [],
    },
    arcadeHighScore: Math.max(0, Math.round(Number(raw.arcadeHighScore) || 0)),
    combat: {
      equippedItem: ['rod', 'pickaxe', 'blade'].includes(raw.combat?.equippedItem)
        ? raw.combat.equippedItem
        : 'pickaxe',
      activeElement: ['fire', 'ice', 'lightning', 'wind'].includes(raw.combat?.activeElement)
        ? raw.combat.activeElement
        : 'fire',
      oresCollected: Math.max(0, Math.round(Number(raw.combat?.oresCollected) || 0)),
      dungeonsCleared:
        raw.combat?.dungeonsCleared && typeof raw.combat.dungeonsCleared === 'object'
          ? raw.combat.dungeonsCleared
          : {},
    },
  };
}

export async function registerAccount({ username, password, nickname, color }) {
  const uCheck = validateUsername(username);
  if (!uCheck.ok) throw new Error(uCheck.error);

  const pCheck = validatePassword(password);
  if (!pCheck.ok) throw new Error(pCheck.error);

  const existing = await readUser(uCheck.username);
  if (existing) {
    throw new Error(`Username "@${uCheck.username}" sudah terdaftar. Silakan login atau pilih username lain.`);
  }

  const role = resolveEffectiveRole(uCheck.username, 'player');
  const record = {
    username: uCheck.username,
    nickname: sanitizeNickname(nickname || uCheck.username),
    color: sanitizeColor(color),
    role,
    banned: false,
    banReason: '',
    passwordHash: hashPassword(pCheck.password),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    save: defaultSaveData(),
  };

  await writeUser(uCheck.username, record);
  const token = signSessionToken(record);
  return { user: toPublicAccount(record), token };
}

export async function loginAccount({ username, password }) {
  const uCheck = validateUsername(username);
  if (!uCheck.ok) throw new Error('Username atau password tidak valid.');

  const pCheck = validatePassword(password);
  if (!pCheck.ok) throw new Error('Username atau password tidak valid.');

  const record = await readUser(uCheck.username);
  if (!record || !verifyPassword(pCheck.password, record.passwordHash)) {
    throw new Error('Username atau password salah.');
  }

  if (record.banned) {
    const reasonText = record.banReason ? ` Alasan: ${record.banReason}` : '';
    throw new Error(`Akun "@${record.username}" telah diblokir oleh Admin.${reasonText}`);
  }

  // Ensure primary admin username always gets synced role
  const effectiveRole = resolveEffectiveRole(record.username, record.role);
  if (record.role !== effectiveRole) {
    record.role = effectiveRole;
    await writeUser(record.username, record);
  }

  const token = signSessionToken(record);
  return { user: toPublicAccount(record), token };
}

export async function getAccountFromToken(token) {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const record = await readUser(payload.u);
  if (record) {
    if (record.banned) return null;
    return toPublicAccount(record);
  }

  // Stateless fallback when an ephemeral serverless instance cold-starts without external KV
  if (IS_VERCEL && !USE_KV) {
    const role = resolveEffectiveRole(payload.u, payload.r);
    return {
      username: payload.u,
      nickname: sanitizeNickname(payload.n || payload.u),
      color: sanitizeColor(payload.c),
      role,
      isPrimaryAdmin: isPrimaryAdminUsername(payload.u),
      banned: false,
      banReason: '',
      createdAt: Date.now(),
      save: null, // Client may restore from per-username local backup
    };
  }
  return null;
}

export async function updateAccountProfile(token, { nickname, color, save }) {
  const payload = verifySessionToken(token);
  if (!payload) throw new Error('Sesi login tidak valid atau telah berakhir.');

  let record = await readUser(payload.u);
  if (!record) {
    if (IS_VERCEL && !USE_KV) {
      record = {
        username: payload.u,
        nickname: sanitizeNickname(nickname || payload.n || payload.u),
        color: sanitizeColor(color || payload.c),
        role: resolveEffectiveRole(payload.u, payload.r),
        banned: false,
        banReason: '',
        passwordHash: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        save: defaultSaveData(),
      };
    } else {
      throw new Error('Akun tidak ditemukan.');
    }
  }

  if (record.banned) {
    throw new Error('Akun ini telah diblokir oleh Admin.');
  }

  if (nickname !== undefined) record.nickname = sanitizeNickname(nickname);
  if (color !== undefined) record.color = sanitizeColor(color);
  if (save !== undefined) record.save = sanitizeSavePayload(save);
  record.updatedAt = Date.now();

  await writeUser(payload.u, record);
  return toPublicAccount(record);
}

// =========================================================================
// Admin Account Management Helpers
// =========================================================================

export function listAllAccounts() {
  const users = loadUsersFromDisk();
  return Object.values(users)
    .map((r) => {
      const role = resolveEffectiveRole(r.username, r.role);
      return {
        username: r.username,
        nickname: r.nickname,
        color: r.color,
        role,
        isPrimaryAdmin: isPrimaryAdminUsername(r.username),
        banned: Boolean(r.banned),
        banReason: r.banReason || '',
        level: r.save?.quests?.level || 1,
        coins: r.save?.fishing?.coins || 0,
        totalCaught: r.save?.fishing?.totalCaught || 0,
        createdAt: r.createdAt || 0,
        updatedAt: r.updatedAt || 0,
      };
    })
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
}

export async function setAccountRole(targetUsername, newRole) {
  const key = normalizeUsername(targetUsername);
  if (!key) throw new Error('Username target kosong.');
  const safeRole = newRole === 'admin' ? 'admin' : 'player';

  if (isPrimaryAdminUsername(key) && safeRole !== 'admin') {
    throw new Error(`Akun Admin utama "@${key}" tidak bisa diturunkan menjadi Player.`);
  }

  const record = await readUser(key);
  if (!record) throw new Error(`Akun "@${key}" tidak ditemukan.`);

  record.role = safeRole;
  record.updatedAt = Date.now();
  await writeUser(key, record);
  return toPublicAccount(record);
}

export async function setAccountBan(targetUsername, banned, reason = '') {
  const key = normalizeUsername(targetUsername);
  if (!key) throw new Error('Username target kosong.');

  const record = await readUser(key);
  if (!record) throw new Error(`Akun "@${key}" tidak ditemukan.`);

  const targetRole = resolveEffectiveRole(record.username, record.role);
  if (banned && targetRole === 'admin') {
    throw new Error('Tidak dapat memblokir akun Admin. Turunkan role-nya terlebih dahulu.');
  }

  record.banned = Boolean(banned);
  record.banReason = banned ? String(reason || 'Melanggar aturan Kota Eldoria').trim().slice(0, 100) : '';
  record.updatedAt = Date.now();
  await writeUser(key, record);
  return toPublicAccount(record);
}

export async function grantAccountRewards(targetUsername, { coins = 0, xp = 0 }) {
  const key = normalizeUsername(targetUsername);
  if (!key) return null;

  const record = await readUser(key);
  if (!record) return null;

  const save = sanitizeSavePayload(record.save);
  const addCoins = Math.max(0, Math.min(100000, Math.round(Number(coins) || 0)));
  const addXp = Math.max(0, Math.min(50000, Math.round(Number(xp) || 0)));

  save.fishing.coins = Math.min(9999999, save.fishing.coins + addCoins);
  save.quests.xp += addXp;
  while (save.quests.xp >= save.quests.level * 100 && save.quests.level < 99) {
    save.quests.xp -= save.quests.level * 100;
    save.quests.level += 1;
  }

  record.save = save;
  record.updatedAt = Date.now();
  await writeUser(key, record);
  return toPublicAccount(record);
}

export function extractTokenFromReq(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)eldoria_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function setSessionCookie(res, token) {
  const securePart = IS_VERCEL ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `eldoria_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(
      TOKEN_TTL_MS / 1000
    )}${securePart}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'eldoria_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

export function getStorageModeLabel() {
  if (USE_KV) return 'Cloud KV (Persistent)';
  if (IS_VERCEL) return 'Serverless /tmp + Signed Token';
  return 'Local JSON Disk (data/users.json)';
}
