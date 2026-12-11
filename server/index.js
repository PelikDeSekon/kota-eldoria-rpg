/**
 * Main backend server for Kota Eldoria 2D Pixel Art Urban Open World Multiplayer RPG.
 * Serves /client, exposes NPC dialog API, RNG Fishing API, Socket.io real-time sync
 * (with room/interior & fishing state), and interoperable HTTP fallback sync.
 */

import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import {
  ALLOWED_COLORS,
  clampCoord,
  consumeKickedReason,
  createPlayer,
  drainPlayerDirectives,
  ensurePlayer,
  findPlayersByUsername,
  generateHttpPlayerId,
  getAllPlayers,
  getChatEventsSince,
  getLatestChatSeq,
  getPlayer,
  getWorldEnv,
  markPlayerKicked,
  pruneStaleHttpPlayers,
  queuePlayerDirective,
  recordChatEvent,
  removeDuplicateSessionsForUsername,
  removePlayer,
  sanitizeChatMessage,
  sanitizeRoom,
  setPlayerMuted,
  setWorldEnv,
  toPublicPlayer,
  touchPlayer,
  updatePlayerMovement,
  updatePlayerRole,
} from './players.js';
import { getPublicNpcs } from './npcs.js';
import { generateNpcReply } from './npcChat.js';
import {
  BAIT_TYPES,
  FISH_CATALOG,
  RARITIES,
  ROD_TIERS,
  getLeaderboard,
  recordLeaderboardEntry,
  rollFishingCatch,
} from './fishing.js';
import {
  clearSessionCookie,
  extractTokenFromReq,
  getAccountFromToken,
  getStorageModeLabel,
  grantAccountRewards,
  listAllAccounts,
  loginAccount,
  registerAccount,
  setAccountBan,
  setAccountRole,
  setSessionCookie,
  updateAccountProfile,
} from './accounts.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIR = path.resolve(__dirname, '..', 'client');
const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: true,
    credentials: true,
  },
  transports: ['polling', 'websocket'],
  allowEIO3: true,
  pingTimeout: 25000,
  pingInterval: 10000,
});

app.use(express.json({ limit: '128kb' }));
app.use(express.text({ type: 'text/plain', limit: '16kb' }));

if (IS_VERCEL) {
  app.get('/socket.io/socket.io.js', (_req, res) => {
    res.type('application/javascript').send('/* Vercel serverless mode: automatic HTTP sync active */');
  });
}

app.use(express.static(CLIENT_DIR));

// =========================================================================
// Helpers: Stale Ghost Cleanup, Auth Resolution, Kick & Directive Delivery
// =========================================================================

function pruneAndNotifyStaleHttpPlayers() {
  const stale = pruneStaleHttpPlayers(9000);
  for (const removed of stale) {
    console.log(`[Multiplayer:HTTP] ${removed.nickname} (${removed.id}) pruned (stale/disconnected)`);
    io.emit('player:left', { id: removed.id, nickname: removed.nickname });
  }
}

function extractTokenFromCookieString(cookieHeader) {
  const match = String(cookieHeader || '').match(/(?:^|;\s*)eldoria_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function resolveAuthFromReq(req, fallbackBodyToken = null) {
  const token = extractTokenFromReq(req) || (typeof fallbackBodyToken === 'string' ? fallbackBodyToken.trim() : null);
  if (!token) return null;
  return getAccountFromToken(token);
}

async function resolveAuthFromSocket(socket, payloadToken = null) {
  const token =
    (typeof payloadToken === 'string' && payloadToken.trim()) ||
    extractTokenFromCookieString(socket?.handshake?.headers?.cookie);
  if (!token) return null;
  return getAccountFromToken(token);
}

async function requireAdmin(req, res, next) {
  try {
    const user = await resolveAuthFromReq(req);
    if (!user || user.role !== 'admin' || user.banned) {
      res.status(403).json({ ok: false, error: 'Akses ditolak. Fitur ini khusus untuk Admin.' });
      return;
    }
    req.adminUser = user;
    next();
  } catch {
    res.status(403).json({ ok: false, error: 'Akses Admin tidak valid.' });
  }
}

function deliverDirective(playerId, directive) {
  const target = getPlayer(playerId);
  if (!target) return false;
  if (target.transport === 'socket') {
    io.to(playerId).emit('admin:directive', directive);
  } else {
    queuePlayerDirective(playerId, directive);
  }
  return true;
}

function kickPlayerSession(playerId, reason) {
  const target = getPlayer(playerId);
  const safeReason = String(reason || 'Anda dikeluarkan dari Kota Eldoria oleh Admin.').slice(0, 120);
  markPlayerKicked(playerId, safeReason);

  if (!target) return null;
  removePlayer(playerId);

  if (target.transport === 'socket') {
    const targetSocket = io.sockets.sockets.get(playerId);
    if (targetSocket) {
      targetSocket.emit('admin:kicked', { reason: safeReason });
      targetSocket.disconnect(true);
    }
  }

  io.emit('player:left', { id: target.id, nickname: target.nickname });
  return target;
}

function cleanupDuplicateAccountSessions(username, keepId) {
  if (!username) return;
  const duplicates = removeDuplicateSessionsForUsername(username, keepId);
  for (const old of duplicates) {
    console.log(`[Multiplayer] Replacing stale duplicate session for @${username} (${old.id})`);
    if (old.transport === 'socket') {
      const oldSocket = io.sockets.sockets.get(old.id);
      if (oldSocket) {
        oldSocket.emit('admin:kicked', {
          reason: 'Akun Anda login dari tab atau perangkat lain.',
        });
        oldSocket.disconnect(true);
      }
    } else {
      markPlayerKicked(old.id, 'Akun Anda login dari tab atau perangkat lain.');
    }
    io.emit('player:left', { id: old.id, nickname: old.nickname });
  }
}

// =========================================================================
// Public Health, Config & Online Players Roster APIs
// =========================================================================

app.get('/api/health', (_req, res) => {
  pruneAndNotifyStaleHttpPlayers();
  res.json({
    ok: true,
    playersOnline: getAllPlayers().length,
    authStorage: getStorageModeLabel(),
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.get('/api/config', (_req, res) => {
  res.json({
    colors: ALLOWED_COLORS,
    npcs: getPublicNpcs(),
    rods: ROD_TIERS,
    baits: BAIT_TYPES,
    rarities: RARITIES,
    fishCatalog: FISH_CATALOG,
    worldEnv: getWorldEnv(),
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.get('/api/players/online', (_req, res) => {
  pruneAndNotifyStaleHttpPlayers();
  const list = getAllPlayers();
  res.json({
    ok: true,
    count: list.length,
    players: list,
    worldEnv: getWorldEnv(),
  });
});

// =========================================================================
// User Authentication & Account Profile Save API
// =========================================================================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, nickname, color } = req.body ?? {};
    const { user, token } = await registerAccount({ username, password, nickname, color });
    setSessionCookie(res, token);
    console.log(`[Auth] Registered new account @${user.username} (${user.nickname}) [${user.role}]`);
    res.status(201).json({ ok: true, user, token });
  } catch (err) {
    res.status(400).json({ ok: false, error: err?.message || 'Gagal membuat akun.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body ?? {};
    const { user, token } = await loginAccount({ username, password });
    setSessionCookie(res, token);
    console.log(`[Auth] Login @${user.username} (${user.nickname}) [${user.role}]`);
    res.json({ ok: true, user, token });
  } catch (err) {
    res.status(401).json({ ok: false, error: err?.message || 'Username atau password salah.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', async (req, res) => {
  const token = extractTokenFromReq(req);
  if (!token) {
    res.json({ ok: true, user: null });
    return;
  }
  const user = await getAccountFromToken(token);
  if (!user) {
    clearSessionCookie(res);
    res.json({ ok: true, user: null });
    return;
  }
  res.json({ ok: true, user });
});

app.put('/api/profile', async (req, res) => {
  try {
    const token = extractTokenFromReq(req);
    const { nickname, color, save } = req.body ?? {};
    const user = await updateAccountProfile(token, { nickname, color, save });
    res.json({ ok: true, user });
  } catch (err) {
    res.status(401).json({ ok: false, error: err?.message || 'Gagal menyimpan profil.' });
  }
});

// =========================================================================
// Authoritative Admin Control Center APIs (Server-Verified Role === 'admin')
// =========================================================================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  pruneAndNotifyStaleHttpPlayers();
  const onlinePlayers = getAllPlayers();
  const onlineByUsername = new Map();
  for (const p of onlinePlayers) {
    if (p.username) onlineByUsername.set(p.username, p);
  }
  const accounts = listAllAccounts().map((acc) => {
    const active = onlineByUsername.get(acc.username);
    return {
      ...acc,
      isOnline: Boolean(active),
      onlinePlayerId: active?.id || null,
      roomLabel: active?.roomLabel || null,
    };
  });

  res.json({
    ok: true,
    onlinePlayers,
    accounts,
    worldEnv: getWorldEnv(),
    authStorage: getStorageModeLabel(),
  });
});

app.post('/api/admin/broadcast', requireAdmin, (req, res) => {
  const message = sanitizeChatMessage(req.body?.message);
  if (!message) {
    res.status(400).json({ ok: false, error: 'Pesan pengumuman tidak boleh kosong.' });
    return;
  }
  const adminName = req.adminUser.nickname || req.adminUser.username;
  const event = recordChatEvent(null, message, {
    isAnnouncement: true,
    isAdminBroadcast: true,
    senderName: adminName,
  });
  io.emit('chat:message', event);
  console.log(`[Admin:${req.adminUser.username}] Broadcast: ${message}`);
  res.json({ ok: true, event });
});

app.post('/api/admin/kick', requireAdmin, (req, res) => {
  const { playerId, reason } = req.body ?? {};
  const target = getPlayer(playerId);
  if (!target) {
    res.status(404).json({ ok: false, error: 'Pemain tidak ditemukan atau sudah offline.' });
    return;
  }
  if (target.role === 'admin') {
    res.status(400).json({ ok: false, error: 'Tidak dapat mengeluarkan sesama Admin.' });
    return;
  }
  const reasonText = String(reason || 'Dikeluarkan oleh Admin Kota Eldoria').trim().slice(0, 120);
  kickPlayerSession(playerId, reasonText);

  const notice = recordChatEvent(null, `🛡️ Admin ${req.adminUser.nickname} mengeluarkan ${target.nickname} dari kota.`, {
    isAnnouncement: true,
  });
  io.emit('chat:message', notice);
  console.log(`[Admin:${req.adminUser.username}] Kicked ${target.nickname} (${playerId}): ${reasonText}`);
  res.json({ ok: true, kickedNickname: target.nickname });
});

app.post('/api/admin/mute', requireAdmin, (req, res) => {
  const { playerId, muted } = req.body ?? {};
  const target = getPlayer(playerId);
  if (!target) {
    res.status(404).json({ ok: false, error: 'Pemain tidak ditemukan atau sudah offline.' });
    return;
  }
  if (target.role === 'admin') {
    res.status(400).json({ ok: false, error: 'Tidak dapat membisukan (mute) sesama Admin.' });
    return;
  }
  const nextMuted = typeof muted === 'boolean' ? muted : !target.muted;
  setPlayerMuted(playerId, nextMuted);

  io.emit('player:updated', toPublicPlayer(target));
  deliverDirective(playerId, {
    type: 'mute_status',
    muted: nextMuted,
    by: req.adminUser.nickname,
  });
  console.log(`[Admin:${req.adminUser.username}] ${nextMuted ? 'Muted' : 'Unmuted'} ${target.nickname}`);
  res.json({ ok: true, player: toPublicPlayer(target) });
});

app.post('/api/admin/ban', requireAdmin, async (req, res) => {
  try {
    const { username, banned, reason } = req.body ?? {};
    const updated = await setAccountBan(username, Boolean(banned), reason);

    if (updated.banned) {
      const activeSessions = findPlayersByUsername(updated.username);
      for (const s of activeSessions) {
        kickPlayerSession(
          s.id,
          `Akun @${updated.username} diblokir oleh Admin.${updated.banReason ? ` Alasan: ${updated.banReason}` : ''}`
        );
      }
      const notice = recordChatEvent(
        null,
        `🛡️ Admin ${req.adminUser.nickname} memblokir akun @${updated.username}.`,
        { isAnnouncement: true }
      );
      io.emit('chat:message', notice);
    }

    console.log(`[Admin:${req.adminUser.username}] ${updated.banned ? 'Banned' : 'Unbanned'} @${updated.username}`);
    res.json({ ok: true, account: updated });
  } catch (err) {
    res.status(400).json({ ok: false, error: err?.message || 'Gagal memperbarui status ban.' });
  }
});

app.post('/api/admin/role', requireAdmin, async (req, res) => {
  try {
    const { username, role } = req.body ?? {};
    const updated = await setAccountRole(username, role);
    const livePlayers = updatePlayerRole(updated.username, updated.role);
    for (const lp of livePlayers) {
      io.emit('player:updated', toPublicPlayer(lp));
      deliverDirective(lp.id, {
        type: 'role_changed',
        role: updated.role,
        by: req.adminUser.nickname,
      });
    }
    console.log(`[Admin:${req.adminUser.username}] Set role @${updated.username} -> ${updated.role}`);
    res.json({ ok: true, account: updated });
  } catch (err) {
    res.status(400).json({ ok: false, error: err?.message || 'Gagal mengubah role akun.' });
  }
});

app.post('/api/admin/summon', requireAdmin, (req, res) => {
  const { playerId, room, x, y } = req.body ?? {};
  const target = getPlayer(playerId);
  if (!target) {
    res.status(404).json({ ok: false, error: 'Pemain target sedang offline.' });
    return;
  }
  const destRoom = sanitizeRoom(room);
  const maxDim = destRoom === 'outdoor' ? 4032 : 1400;
  const destX = clampCoord(x, maxDim, 1416);
  const destY = clampCoord(y, maxDim, 1584);

  deliverDirective(playerId, {
    type: 'teleport',
    room: destRoom,
    x: destX,
    y: destY,
    by: req.adminUser.nickname,
  });
  console.log(`[Admin:${req.adminUser.username}] Summoned ${target.nickname} to ${destRoom} (${destX}, ${destY})`);
  res.json({ ok: true, targetNickname: target.nickname });
});

app.post('/api/admin/world', requireAdmin, (req, res) => {
  const { mode, gameMinutes, isRaining, label } = req.body ?? {};
  const nextEnv = setWorldEnv({
    mode: mode === 'auto' ? 'auto' : 'manual',
    gameMinutes: mode === 'auto' ? null : gameMinutes,
    isRaining: typeof isRaining === 'boolean' ? isRaining : undefined,
    updatedBy: req.adminUser.nickname,
  });

  io.emit('world:env', nextEnv);

  const desc =
    label ||
    (nextEnv.mode === 'auto'
      ? 'Siklus Waktu & Cuaca Otomatis'
      : `${nextEnv.isRaining ? 'Hujan' : 'Cerah'}`);
  const notice = recordChatEvent(
    null,
    `👑 [ADMIN] ${req.adminUser.nickname} mengubah suasana kota: ${desc}!`,
    { isAnnouncement: true }
  );
  io.emit('chat:message', notice);
  console.log(`[Admin:${req.adminUser.username}] World env ->`, nextEnv);
  res.json({ ok: true, worldEnv: nextEnv });
});

app.post('/api/admin/grant', requireAdmin, async (req, res) => {
  try {
    const { playerId, username, coins = 0, xp = 0 } = req.body ?? {};
    const safeCoins = Math.max(0, Math.min(100000, Math.round(Number(coins) || 0)));
    const safeXp = Math.max(0, Math.min(50000, Math.round(Number(xp) || 0)));

    if (safeCoins === 0 && safeXp === 0) {
      res.status(400).json({ ok: false, error: 'Masukkan jumlah Koin atau XP yang valid (> 0).' });
      return;
    }

    let deliveredOnline = false;
    let targetLabel = '';
    const livePlayer = playerId
      ? getPlayer(playerId)
      : username
        ? findPlayersByUsername(username)[0] || null
        : null;

    if (livePlayer) {
      deliverDirective(livePlayer.id, {
        type: 'grant',
        coins: safeCoins,
        xp: safeXp,
        by: req.adminUser.nickname,
      });
      deliveredOnline = true;
      targetLabel = livePlayer.nickname;
    }

    const accountUsername = livePlayer?.username || username || null;
    if (accountUsername && !deliveredOnline) {
      const updated = await grantAccountRewards(accountUsername, { coins: safeCoins, xp: safeXp });
      if (!updated) {
        res.status(404).json({ ok: false, error: `Akun @${accountUsername} tidak ditemukan.` });
        return;
      }
      targetLabel = `${updated.nickname} (@${updated.username})`;
    }

    if (!deliveredOnline && !accountUsername) {
      res.status(404).json({ ok: false, error: 'Target pemain atau akun tidak ditemukan.' });
      return;
    }

    console.log(`[Admin:${req.adminUser.username}] Granted +${safeCoins} Koin, +${safeXp} XP to ${targetLabel}`);
    res.json({ ok: true, targetLabel, coins: safeCoins, xp: safeXp, deliveredOnline });
  } catch (err) {
    res.status(400).json({ ok: false, error: err?.message || 'Gagal memberikan hadiah.' });
  }
});

// =========================================================================
// NPC & Leaderboard APIs
// =========================================================================

app.get('/api/npcs', (_req, res) => {
  res.json({ npcs: getPublicNpcs() });
});

app.get('/api/leaderboard', (_req, res) => {
  res.json({ ok: true, entries: getLeaderboard(12) });
});

app.post('/api/npc-chat', async (req, res) => {
  try {
    const { npcId, message, playerName, history } = req.body ?? {};
    const result = await generateNpcReply({ npcId, message, playerName, history });
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: err?.message || 'Gagal memproses percakapan NPC.',
    });
  }
});

// =========================================================================
// RNG Fishing API v2.0 (Bait + Streak + Night/Rain + Leaderboard)
// =========================================================================

app.get('/api/fishing/catalog', (_req, res) => {
  res.json({
    rods: ROD_TIERS,
    baits: BAIT_TYPES,
    rarities: RARITIES,
    fishCatalog: FISH_CATALOG,
  });
});

app.post('/api/fishing/catch', (req, res) => {
  const {
    playerId,
    playerName,
    playerColor,
    rodTier,
    baitId,
    timingQuality,
    streak,
    isNight,
    isRaining,
    spotName,
  } = req.body ?? {};

  const result = rollFishingCatch({
    rodTier: Number(rodTier) || 1,
    baitId: baitId || 'none',
    timingQuality: timingQuality || 'good',
    streak: Number(streak) || 0,
    isNight: Boolean(isNight),
    isRaining: Boolean(isRaining),
    spotName: String(spotName || 'Dermaga Pelabuhan').slice(0, 48),
  });

  const player = playerId ? getPlayer(playerId) : null;
  const displayName = player?.nickname || String(playerName || 'Pemancing').slice(0, 16);

  recordLeaderboardEntry({
    nickname: displayName,
    color: player?.color || playerColor,
    catchResult: result,
  });

  if (result.announce) {
    const announcementText = `★ ${displayName} menangkap [${result.rarityLabel}] ${result.name} (${result.weightKg} kg)!`;
    const event = recordChatEvent(player, announcementText, { isAnnouncement: true });
    io.emit('chat:message', event);
  }

  res.json({ ok: true, catchResult: result });
});

// =========================================================================
// HTTP Multiplayer Fallback Endpoints (interoperable with Socket.io clients)
// =========================================================================

app.post('/api/mp/join', async (req, res) => {
  pruneAndNotifyStaleHttpPlayers();
  const { nickname, color, token } = req.body ?? {};
  const authUser = await resolveAuthFromReq(req, token);

  const id = generateHttpPlayerId();
  if (authUser?.username) {
    cleanupDuplicateAccountSessions(authUser.username, id);
  }

  const player = createPlayer(id, {
    nickname: authUser?.nickname || nickname,
    color: color || authUser?.color,
    username: authUser?.username || null,
    role: authUser?.role || 'player',
    transport: 'http',
  });
  const publicPlayer = toPublicPlayer(player);

  console.log(
    `[Multiplayer:HTTP] ${player.nickname} (${id}${player.username ? `, @${player.username}` : ''}, ${player.role}) joined at (${player.x}, ${player.y})`
  );
  io.emit('player:joined', publicPlayer);

  res.json({
    ok: true,
    self: publicPlayer,
    players: getAllPlayers(),
    npcs: getPublicNpcs(),
    worldEnv: getWorldEnv(),
    chatSeq: getLatestChatSeq(),
  });
});

app.post('/api/mp/move', async (req, res) => {
  pruneAndNotifyStaleHttpPlayers();
  const { id, nickname, color, x, y, dir, moving, room, fishing, emote, equippedItem, element, token } = req.body ?? {};
  if (!id) {
    res.status(400).json({ ok: false, error: 'ID pemain kosong.' });
    return;
  }

  let existing = getPlayer(id);
  if (!existing) {
    const authUser = await resolveAuthFromReq(req, token);
    existing = ensurePlayer(id, {
      nickname: authUser?.nickname || nickname,
      color: color || authUser?.color,
      username: authUser?.username || null,
      role: authUser?.role || 'player',
      x,
      y,
      dir,
      moving,
      room,
      fishing,
      emote,
      equippedItem,
      element,
    });
    if (!existing) {
      res.json({ ok: false, kicked: true });
      return;
    }
  }

  const updated = updatePlayerMovement(id, { x, y, dir, moving, room, fishing, emote, equippedItem, element });
  if (!updated) {
    res.json({ ok: false });
    return;
  }

  io.emit('player:moved', {
    id: updated.id,
    room: updated.room,
    x: updated.x,
    y: updated.y,
    dir: updated.dir,
    moving: updated.moving,
    fishing: updated.fishing,
    emote: updated.emote,
    equippedItem: updated.equippedItem,
    element: updated.element,
    t: Date.now(),
  });

  res.json({ ok: true });
});

app.post('/api/mp/chat', async (req, res) => {
  const { id, nickname, color, text: rawText, token } = req.body ?? {};
  if (!id) {
    res.status(400).json({ ok: false, error: 'ID pemain kosong.' });
    return;
  }
  let player = touchPlayer(id);
  if (!player) {
    const authUser = await resolveAuthFromReq(req, token);
    player = ensurePlayer(id, {
      nickname: authUser?.nickname || nickname,
      color: color || authUser?.color,
      username: authUser?.username || null,
      role: authUser?.role || 'player',
    });
  }
  if (!player) {
    res.status(403).json({ ok: false, error: 'Sesi sudah berakhir.' });
    return;
  }
  if (player.muted) {
    res.status(403).json({ ok: false, muted: true, error: 'Anda sedang di-mute oleh Admin.' });
    return;
  }

  const text = sanitizeChatMessage(rawText);
  if (!text) {
    res.json({ ok: true });
    return;
  }

  const chatEvent = recordChatEvent(player, text);
  io.emit('chat:message', chatEvent);
  res.json({ ok: true, message: chatEvent });
});

app.get('/api/mp/state', (req, res) => {
  pruneAndNotifyStaleHttpPlayers();
  const playerId = String(req.query.playerId || '');
  const sinceSeq = Number(req.query.sinceSeq || 0);

  const kickedReason = playerId ? consumeKickedReason(playerId) : null;
  if (kickedReason) {
    res.json({ ok: true, kicked: { reason: kickedReason } });
    return;
  }

  if (playerId) {
    touchPlayer(playerId);
  }
  res.json({
    ok: true,
    players: getAllPlayers(),
    chats: getChatEventsSince(sinceSeq),
    chatSeq: getLatestChatSeq(),
    directives: playerId ? drainPlayerDirectives(playerId) : [],
    worldEnv: getWorldEnv(),
  });
});

app.post('/api/mp/leave', (req, res) => {
  let payload = req.body;
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = {};
    }
  }
  const removed = removePlayer(payload?.id);
  if (removed) {
    console.log(`[Multiplayer:HTTP] ${removed.nickname} (${removed.id}) left`);
    io.emit('player:left', { id: removed.id, nickname: removed.nickname });
  }
  res.json({ ok: true });
});

if (!IS_VERCEL) {
  setInterval(() => {
    pruneAndNotifyStaleHttpPlayers();
  }, 4000);
}

// =========================================================================
// Socket.io Real-Time Multiplayer Synchronization
// =========================================================================

io.engine.on('connection_error', (err) => {
  console.warn('[Socket.io] Engine connection error:', err.code, err.message);
});

io.on('connection', (socket) => {
  pruneAndNotifyStaleHttpPlayers();
  socket.emit('world:snapshot', {
    players: getAllPlayers(),
    npcs: getPublicNpcs(),
    worldEnv: getWorldEnv(),
  });

  socket.on('player:join', async (payload = {}, ack) => {
    const existing = getPlayer(socket.id);
    if (existing) {
      if (typeof ack === 'function') {
        ack({
          ok: true,
          self: toPublicPlayer(existing),
          players: getAllPlayers(),
          worldEnv: getWorldEnv(),
        });
      }
      return;
    }

    const authUser = await resolveAuthFromSocket(socket, payload?.token);
    if (authUser?.username) {
      cleanupDuplicateAccountSessions(authUser.username, socket.id);
    }

    const player = createPlayer(socket.id, {
      nickname: authUser?.nickname || payload?.nickname,
      color: payload?.color || authUser?.color,
      username: authUser?.username || null,
      role: authUser?.role || 'player',
      transport: 'socket',
    });
    const publicPlayer = toPublicPlayer(player);
    console.log(
      `[Multiplayer] ${player.nickname} (${socket.id}${player.username ? `, @${player.username}` : ''}, ${player.role}) joined at (${player.x}, ${player.y})`
    );

    if (typeof ack === 'function') {
      ack({
        ok: true,
        self: publicPlayer,
        players: getAllPlayers(),
        worldEnv: getWorldEnv(),
      });
    }

    socket.broadcast.emit('player:joined', publicPlayer);
  });

  socket.on('player:move', (payload) => {
    const updated = updatePlayerMovement(socket.id, payload);
    if (!updated) return;

    socket.broadcast.emit('player:moved', {
      id: updated.id,
      room: updated.room,
      x: updated.x,
      y: updated.y,
      dir: updated.dir,
      moving: updated.moving,
      fishing: updated.fishing,
      emote: updated.emote,
      equippedItem: updated.equippedItem,
      element: updated.element,
      t: Date.now(),
    });
  });

  socket.on('chat:send', (payload) => {
    const player = getPlayer(socket.id);
    if (!player) return;

    if (player.muted) {
      socket.emit('admin:directive', {
        type: 'muted_reject',
        message: 'Anda sedang di-mute oleh Admin dan tidak dapat mengirim chat.',
      });
      return;
    }

    const text = sanitizeChatMessage(payload?.text);
    if (!text) return;

    const chatEvent = recordChatEvent(player, text);
    io.emit('chat:message', chatEvent);
  });

  socket.on('disconnect', (reason) => {
    const removed = removePlayer(socket.id);
    if (removed) {
      console.log(`[Multiplayer] ${removed.nickname} (${socket.id}) disconnected (${reason})`);
      socket.broadcast.emit('player:left', {
        id: removed.id,
        nickname: removed.nickname,
      });
    }
  });
});

if (!IS_VERCEL) {
  server.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`  Kota Eldoria - Urban 2D Pixel Art Multiplayer RPG`);
    console.log(`  Server berjalan di http://localhost:${PORT}`);
    console.log(`  Fitur: Gedung Enterable + RNG Memancing + NPC AI + Admin`);
    console.log(`  Gemini API: ${process.env.GEMINI_API_KEY?.trim() ? 'AKTIF (gemini-4-hydrogen)' : 'Mode Persona Cerdas (Fallback)'}`);
    console.log(`==================================================`);
  });
}

export { app, server, io };
export default app;
