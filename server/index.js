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
  createPlayer,
  ensurePlayer,
  generateHttpPlayerId,
  getAllPlayers,
  getChatEventsSince,
  getLatestChatSeq,
  getPlayer,
  pruneStaleHttpPlayers,
  recordChatEvent,
  removePlayer,
  sanitizeChatMessage,
  toPublicPlayer,
  touchPlayer,
  updatePlayerMovement,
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
  loginAccount,
  registerAccount,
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

app.get('/api/health', (_req, res) => {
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
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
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
    console.log(`[Auth] Registered new account @${user.username} (${user.nickname})`);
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
    console.log(`[Auth] Login @${user.username} (${user.nickname})`);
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

app.post('/api/mp/join', (req, res) => {
  const { nickname, color } = req.body ?? {};
  const id = generateHttpPlayerId();
  const player = createPlayer(id, { nickname, color, transport: 'http' });
  const publicPlayer = toPublicPlayer(player);

  console.log(`[Multiplayer:HTTP] ${player.nickname} (${id}) joined at (${player.x}, ${player.y})`);
  io.emit('player:joined', publicPlayer);

  res.json({
    ok: true,
    self: publicPlayer,
    players: getAllPlayers(),
    npcs: getPublicNpcs(),
    chatSeq: getLatestChatSeq(),
  });
});

app.post('/api/mp/move', (req, res) => {
  const { id, nickname, color, x, y, dir, moving, room, fishing, emote } = req.body ?? {};
  if (!id) {
    res.status(400).json({ ok: false, error: 'ID pemain kosong.' });
    return;
  }
  ensurePlayer(id, { nickname, color, x, y, dir, moving, room, fishing, emote });
  const updated = updatePlayerMovement(id, { x, y, dir, moving, room, fishing, emote });

  io.emit('player:moved', {
    id: updated.id,
    room: updated.room,
    x: updated.x,
    y: updated.y,
    dir: updated.dir,
    moving: updated.moving,
    fishing: updated.fishing,
    emote: updated.emote,
    t: Date.now(),
  });

  res.json({ ok: true });
});

app.post('/api/mp/chat', (req, res) => {
  const { id, nickname, color, text: rawText } = req.body ?? {};
  if (!id) {
    res.status(400).json({ ok: false, error: 'ID pemain kosong.' });
    return;
  }
  const player = touchPlayer(id) || ensurePlayer(id, { nickname, color });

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
  const playerId = String(req.query.playerId || '');
  const sinceSeq = Number(req.query.sinceSeq || 0);
  if (playerId) {
    touchPlayer(playerId);
  }
  res.json({
    ok: true,
    players: getAllPlayers(),
    chats: getChatEventsSince(sinceSeq),
    chatSeq: getLatestChatSeq(),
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
    const stale = pruneStaleHttpPlayers(12000);
    for (const removed of stale) {
      console.log(`[Multiplayer:HTTP] ${removed.nickname} (${removed.id}) timed out`);
      io.emit('player:left', { id: removed.id, nickname: removed.nickname });
    }
  }, 4000);
}

// =========================================================================
// Socket.io Real-Time Multiplayer Synchronization
// =========================================================================

io.engine.on('connection_error', (err) => {
  console.warn('[Socket.io] Engine connection error:', err.code, err.message);
});

io.on('connection', (socket) => {
  socket.emit('world:snapshot', {
    players: getAllPlayers(),
    npcs: getPublicNpcs(),
  });

  socket.on('player:join', (payload = {}, ack) => {
    const existing = getPlayer(socket.id);
    if (existing) {
      if (typeof ack === 'function') {
        ack({ ok: true, self: toPublicPlayer(existing), players: getAllPlayers() });
      }
      return;
    }

    const player = createPlayer(socket.id, { ...payload, transport: 'socket' });
    const publicPlayer = toPublicPlayer(player);
    console.log(`[Multiplayer] ${player.nickname} (${socket.id}) joined at (${player.x}, ${player.y})`);

    if (typeof ack === 'function') {
      ack({
        ok: true,
        self: publicPlayer,
        players: getAllPlayers(),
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
      t: Date.now(),
    });
  });

  socket.on('chat:send', (payload) => {
    const player = getPlayer(socket.id);
    if (!player) return;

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
    console.log(`  Fitur: Gedung Enterable + RNG Memancing + NPC AI`);
    console.log(`  Gemini API: ${process.env.GEMINI_API_KEY?.trim() ? 'AKTIF (gemini-4-hydrogen)' : 'Mode Persona Cerdas (Fallback)'}`);
    console.log(`==================================================`);
  });
}

export { app, server, io };
export default app;
