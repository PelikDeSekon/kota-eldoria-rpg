/**
 * Manages active multiplayer players (including current room/interior & fishing state)
 * and shared chat/announcement history on the server.
 */

import crypto from 'node:crypto';

export const WORLD_WIDTH = 2880;
export const WORLD_HEIGHT = 2880;

export const VALID_ROOMS = new Set([
  'outdoor',
  'interior_cafe',
  'interior_cityhall',
  'interior_mart',
  'interior_apartment',
  'interior_arcade',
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
let chatSeq = 0;
let spawnCounter = 0;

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
  const { transport, lastSeen, ...pub } = player;
  return pub;
}

const VALID_EMOTES = new Set(['wave', 'heart', 'laugh', 'fish', 'coffee', 'star']);

export function sanitizeEmote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!VALID_EMOTES.has(raw.id)) return null;
  const expiresAt = Number(raw.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now() - 500) return null;
  return { id: raw.id, expiresAt };
}

export function createPlayer(playerId, { nickname, color, transport = 'socket' }) {
  const slot = SPAWN_SLOTS[spawnCounter % SPAWN_SLOTS.length];
  spawnCounter += 1;

  const jitterX = Math.round((Math.random() - 0.5) * 16);
  const jitterY = Math.round((Math.random() - 0.5) * 12);

  const now = Date.now();
  const player = {
    id: playerId,
    nickname: sanitizeNickname(nickname),
    color: sanitizeColor(color),
    room: 'outdoor',
    x: slot.x + jitterX,
    y: slot.y + jitterY,
    dir: 'up',
    moving: false,
    fishing: null,
    emote: null,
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

export function ensurePlayer(playerId, fallback = {}) {
  const existing = players.get(playerId);
  if (existing) return existing;
  if (!playerId) return null;
  const now = Date.now();
  const room = sanitizeRoom(fallback.room);
  const maxDim = room === 'outdoor' ? WORLD_WIDTH : 960;
  const player = {
    id: playerId,
    nickname: sanitizeNickname(fallback.nickname),
    color: sanitizeColor(fallback.color),
    room,
    x: clampCoord(fallback.x, maxDim, 1416),
    y: clampCoord(fallback.y, maxDim, 1584),
    dir: fallback.dir || 'down',
    moving: Boolean(fallback.moving),
    fishing: sanitizeFishingState(fallback.fishing),
    emote: sanitizeEmote(fallback.emote),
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
  const maxDim = player.room === 'outdoor' ? WORLD_WIDTH : 960;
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
  player.lastSeen = Date.now();
  return player;
}

export function removePlayer(playerId) {
  const player = players.get(playerId);
  if (!player) return null;
  players.delete(playerId);
  return player;
}

export function getAllPlayers() {
  return Array.from(players.values()).map(toPublicPlayer);
}

export function recordChatEvent(player, text, { isAnnouncement = false } = {}) {
  chatSeq += 1;
  const event = {
    seq: chatSeq,
    id: `${player?.id || 'sys'}-${Date.now()}-${chatSeq}`,
    playerId: isAnnouncement ? null : player.id,
    nickname: isAnnouncement ? 'Sistem' : player.nickname,
    color: isAnnouncement ? '#f5c84c' : player.color,
    room: player?.room || 'outdoor',
    isAnnouncement,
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

export function pruneStaleHttpPlayers(maxIdleMs = 15000) {
  const now = Date.now();
  const removed = [];
  for (const [id, player] of players.entries()) {
    if (player.transport === 'http' && now - player.lastSeen > maxIdleMs) {
      players.delete(id);
      removed.push(player);
    }
  }
  return removed;
}
