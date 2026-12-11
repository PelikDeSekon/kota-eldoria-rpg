/**
 * Manages active multiplayer players (including current room/interior & fishing state)
 * and shared chat/announcement history on the server.
 */

import crypto from 'node:crypto';

export const WORLD_WIDTH = 4032;
export const WORLD_HEIGHT = 4032;

export const VALID_ROOMS = new Set([
  'outdoor',
  'interior_cafe',
  'interior_cityhall',
  'interior_mart',
  'interior_apartment',
  'interior_arcade',
  'dungeon_crystal',
  'dungeon_ember',
  'dungeon_storm',
]);

export const ALLOWED_COLORS = [
  { id: 'cobalt', name: 'Jaket Biru', hex: '#3b82f6' },
  { id: 'crimson', name: 'Jaket Merah', hex: '#e04f5f' },
  { id: 'emerald', name: 'Jaket Hijau', hex: '#2da468' },
  { id: 'amber', name: 'Jaket Emas', hex: '#d9962b' },
  { id: 'teal', name: 'Jaket Teal', hex: '#2198a3' },
  { id: 'coral', name: 'Jaket Koral', hex: '#e07a5f' },
];

// Safe open positions on the urban City Square south of the central fountain
const SPAWN_SLOTS = [
  { x: 1416, y: 1584 },
  { x: 1476, y: 1584 },
  { x: 1356, y: 1584 },
  { x: 1416, y: 1632 },
  { x: 1476, y: 1632 },
  { x: 1356, y: 1632 },
  { x: 1530, y: 1560 },
  { x: 1320, y: 1620 },
];

const players = new Map();
const chatHistory = [];
const pendingDirectives = new Map(); // playerId -> Array<directive>
const kickedPlayers = new Map(); // playerId -> { reason, at }
const mutedUsernames = new Set();

const worldEnv = {
  mode: 'auto', // 'auto' | 'manual'
  gameMinutes: null,
  isRaining: false,
  updatedBy: null,
  updatedAt: 0,
  version: 0,
};

let chatSeq = 0;
let spawnCounter = 0;

export const ROOM_LABELS = {
  outdoor: 'Kota Eldoria (Luar)',
  interior_cafe: 'Kafe Kopi Senja',
  interior_cityhall: 'Balai Kota Eldoria',
  interior_mart: 'Mart 24 & Toko Pancing',
  interior_apartment: 'Apartemen Pelabuhan',
  interior_arcade: 'Pixel Zone Arcade',
  dungeon_crystal: 'Dungeon: Gua Kristal',
  dungeon_ember: 'Dungeon: Ruang Bara',
  dungeon_storm: 'Dungeon: Kuil Badai',
};

const VALID_ITEMS = new Set(['rod', 'pickaxe', 'blade']);
const VALID_ELEMENTS = new Set(['fire', 'ice', 'lightning', 'wind']);

function sanitizeEquippedItem(raw) {
  return VALID_ITEMS.has(raw) ? raw : 'pickaxe';
}

function sanitizeElement(raw) {
  return VALID_ELEMENTS.has(raw) ? raw : 'fire';
}

export function sanitizeNickname(raw) {
  const cleaned = String(raw ?? '')
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .trim()
    .slice(0, 16);
  return cleaned || `Warga${Math.floor(100 + Math.random() * 900)}`;
}

export function sanitizeColor(raw) {
  const match = ALLOWED_COLORS.find(
    (c) => c.hex.toLowerCase() === String(raw ?? '').toLowerCase() || c.id === raw
  );
  return match ? match.hex : ALLOWED_COLORS[0].hex;
}

export function sanitizeChatMessage(raw) {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export function sanitizeRoom(raw) {
  return VALID_ROOMS.has(raw) ? raw : 'outdoor';
}

export function sanitizeFishingState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const validPhases = new Set(['casting', 'waiting', 'bite']);
  if (!validPhases.has(raw.phase)) return null;
  const bx = Number(raw.bobberX);
  const by = Number(raw.bobberY);
  if (!Number.isFinite(bx) || !Number.isFinite(by)) return null;
  return {
    phase: raw.phase,
    bobberX: Math.round(bx),
    bobberY: Math.round(by),
  };
}

export function clampCoord(val, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(36, Math.min(max - 36, num));
}

export function generateHttpPlayerId() {
  return `http_${crypto.randomBytes(6).toString('hex')}`;
}

export function toPublicPlayer(player) {
  const { lastSeen, ...pub } = player;
  return {
    ...pub,
    roomLabel: ROOM_LABELS[player.room] || ROOM_LABELS.outdoor,
  };
}

const VALID_EMOTES = new Set(['wave', 'heart', 'laugh', 'fish', 'coffee', 'star']);

export function sanitizeEmote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!VALID_EMOTES.has(raw.id)) return null;
  const expiresAt = Number(raw.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now() - 500) return null;
  return { id: raw.id, expiresAt };
}

export function createPlayer(
  playerId,
  { nickname, color, username = null, role = 'player', transport = 'socket' }
) {
  const slot = SPAWN_SLOTS[spawnCounter % SPAWN_SLOTS.length];
  spawnCounter += 1;

  const jitterX = Math.round((Math.random() - 0.5) * 16);
  const jitterY = Math.round((Math.random() - 0.5) * 12);

  const now = Date.now();
  const normUser = username ? String(username).trim().toLowerCase() : null;
  const safeRole = role === 'admin' ? 'admin' : 'player';

  const player = {
    id: playerId,
    nickname: sanitizeNickname(nickname),
    username: normUser,
    role: safeRole,
    color: sanitizeColor(color),
    room: 'outdoor',
    x: slot.x + jitterX,
    y: slot.y + jitterY,
    dir: 'up',
    moving: false,
    fishing: null,
    emote: null,
    equippedItem: 'pickaxe',
    element: 'fire',
    muted: Boolean(normUser && mutedUsernames.has(normUser)),
    transport,
    joinedAt: now,
    lastSeen: now,
  };

  players.set(playerId, player);
  return player;
}

export function getPlayer(playerId) {
  return players.get(playerId) ?? null;
}

export function findPlayersByUsername(username) {
  const key = String(username || '').trim().toLowerCase();
  if (!key) return [];
  const matches = [];
  for (const p of players.values()) {
    if (p.username === key) matches.push(p);
  }
  return matches;
}

export function removeDuplicateSessionsForUsername(username, keepId) {
  const key = String(username || '').trim().toLowerCase();
  if (!key) return [];
  const removed = [];
  for (const [id, p] of Array.from(players.entries())) {
    if (p.username === key && id !== keepId) {
      players.delete(id);
      pendingDirectives.delete(id);
      removed.push(p);
    }
  }
  return removed;
}

export function ensurePlayer(playerId, fallback = {}) {
  const existing = players.get(playerId);
  if (existing) return existing;
  if (!playerId) return null;
  if (kickedPlayers.has(playerId)) return null;

  const now = Date.now();
  const room = sanitizeRoom(fallback.room);
  const maxDim = room === 'outdoor' ? WORLD_WIDTH : 1400;
  const normUser = fallback.username ? String(fallback.username).trim().toLowerCase() : null;
  const safeRole = fallback.role === 'admin' ? 'admin' : 'player';

  const player = {
    id: playerId,
    nickname: sanitizeNickname(fallback.nickname),
    username: normUser,
    role: safeRole,
    color: sanitizeColor(fallback.color),
    room,
    x: clampCoord(fallback.x, maxDim, 1416),
    y: clampCoord(fallback.y, maxDim, 1584),
    dir: fallback.dir || 'down',
    moving: Boolean(fallback.moving),
    fishing: sanitizeFishingState(fallback.fishing),
    emote: sanitizeEmote(fallback.emote),
    equippedItem: sanitizeEquippedItem(fallback.equippedItem),
    element: sanitizeElement(fallback.element),
    muted: Boolean(normUser && mutedUsernames.has(normUser)),
    transport: 'http',
    joinedAt: now,
    lastSeen: now,
  };
  players.set(playerId, player);
  return player;
}

export function touchPlayer(playerId) {
  const p = players.get(playerId);
  if (p) p.lastSeen = Date.now();
  return p ?? null;
}

export function updatePlayerMovement(playerId, payload) {
  const player = players.get(playerId);
  if (!player) return null;

  const validDirs = new Set(['down', 'up', 'left', 'right']);
  if (payload?.room !== undefined) {
    player.room = sanitizeRoom(payload.room);
  }
  const maxDim = player.room === 'outdoor' ? WORLD_WIDTH : 1400;
  player.x = clampCoord(payload?.x, maxDim, player.x);
  player.y = clampCoord(payload?.y, maxDim, player.y);
  if (validDirs.has(payload?.dir)) {
    player.dir = payload.dir;
  }
  player.moving = Boolean(payload?.moving);
  if (payload?.fishing !== undefined) {
    player.fishing = sanitizeFishingState(payload.fishing);
  }
  if (payload?.emote !== undefined) {
    player.emote = sanitizeEmote(payload.emote);
  }
  if (payload?.equippedItem !== undefined) {
    player.equippedItem = sanitizeEquippedItem(payload.equippedItem);
  }
  if (payload?.element !== undefined) {
    player.element = sanitizeElement(payload.element);
  }
  player.lastSeen = Date.now();
  return player;
}

export function updatePlayerRole(username, role) {
  const key = String(username || '').trim().toLowerCase();
  const safeRole = role === 'admin' ? 'admin' : 'player';
  const updated = [];
  for (const p of players.values()) {
    if (p.username === key) {
      p.role = safeRole;
      updated.push(p);
    }
  }
  return updated;
}

export function setPlayerMuted(playerId, muted) {
  const player = players.get(playerId);
  if (!player) return null;
  player.muted = Boolean(muted);
  if (player.username) {
    if (player.muted) mutedUsernames.add(player.username);
    else mutedUsernames.delete(player.username);
  }
  return player;
}

export function removePlayer(playerId) {
  const player = players.get(playerId);
  if (!player) return null;
  players.delete(playerId);
  pendingDirectives.delete(playerId);
  return player;
}

export function getAllPlayers() {
  return Array.from(players.values()).map(toPublicPlayer);
}

// =========================================================================
// Admin Directive Queue & Kick Tracking (works for both Socket.io & HTTP)
// =========================================================================

export function queuePlayerDirective(playerId, directive) {
  if (!playerId || !directive) return;
  const list = pendingDirectives.get(playerId) || [];
  list.push({ ...directive, at: Date.now() });
  pendingDirectives.set(playerId, list.slice(-20));
}

export function drainPlayerDirectives(playerId) {
  const list = pendingDirectives.get(playerId);
  if (!list || list.length === 0) return [];
  pendingDirectives.delete(playerId);
  return list;
}

export function markPlayerKicked(playerId, reason) {
  if (!playerId) return;
  kickedPlayers.set(playerId, {
    reason: String(reason || 'Anda dikeluarkan dari server oleh Admin.'),
    at: Date.now(),
  });
}

export function consumeKickedReason(playerId) {
  const entry = kickedPlayers.get(playerId);
  if (!entry) return null;
  kickedPlayers.delete(playerId);
  return entry.reason;
}

// =========================================================================
// Global World Environment Sync (Admin Day/Night & Rain Control)
// =========================================================================

export function getWorldEnv() {
  return { ...worldEnv };
}

export function setWorldEnv({ mode, gameMinutes, isRaining, updatedBy }) {
  if (mode === 'auto' || mode === 'manual') {
    worldEnv.mode = mode;
  }
  if (gameMinutes === null) {
    worldEnv.gameMinutes = null;
  } else if (Number.isFinite(Number(gameMinutes))) {
    worldEnv.gameMinutes = ((Number(gameMinutes) % 1440) + 1440) % 1440;
  }
  if (typeof isRaining === 'boolean') {
    worldEnv.isRaining = isRaining;
  }
  worldEnv.updatedBy = updatedBy || 'Admin';
  worldEnv.updatedAt = Date.now();
  worldEnv.version += 1;
  return getWorldEnv();
}

export function recordChatEvent(
  player,
  text,
  { isAnnouncement = false, isAdminBroadcast = false, senderName = null } = {}
) {
  chatSeq += 1;
  const event = {
    seq: chatSeq,
    id: `${player?.id || 'sys'}-${Date.now()}-${chatSeq}`,
    playerId: isAnnouncement || isAdminBroadcast ? null : player.id,
    nickname: isAdminBroadcast
      ? senderName || player?.nickname || 'Admin'
      : isAnnouncement
        ? 'Sistem'
        : player.nickname,
    role: isAdminBroadcast ? 'admin' : player?.role || 'player',
    color: isAdminBroadcast ? '#f5c84c' : isAnnouncement ? '#f5c84c' : player.color,
    room: player?.room || 'outdoor',
    isAnnouncement,
    isAdminBroadcast,
    text,
    timestamp: Date.now(),
  };
  chatHistory.push(event);
  if (chatHistory.length > 60) {
    chatHistory.shift();
  }
  return event;
}

export function getChatEventsSince(sinceSeq = 0) {
  const minSeq = Number(sinceSeq) || 0;
  return chatHistory.filter((e) => e.seq > minSeq);
}

export function getLatestChatSeq() {
  return chatSeq;
}

export function pruneStaleHttpPlayers(maxIdleMs = 9000) {
  const now = Date.now();
  const removed = [];
  for (const [id, player] of players.entries()) {
    if (player.transport === 'http' && now - player.lastSeen > maxIdleMs) {
      players.delete(id);
      pendingDirectives.delete(id);
      removed.push(player);
    }
  }
  // Also purge expired kick markers (> 60s)
  for (const [id, entry] of kickedPlayers.entries()) {
    if (now - entry.at > 60000) {
      kickedPlayers.delete(id);
    }
  }
  return removed;
}
