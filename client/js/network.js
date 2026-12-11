/**
 * Real-time multiplayer client for Kota Eldoria.
 * Syncs player position, room/interior transitions, fishing rod/bobber animation state,
 * and 5-second speech bubbles over polling-first Socket.io with automatic HTTP fallback.
 */

const SPEECH_BUBBLE_MS = 5000;
const MOVE_SEND_INTERVAL_MS = 55;
const HTTP_POLL_INTERVAL_MS = 160;

function getBasePath() {
  const path = window.location.pathname || '/';
  if (path.endsWith('/')) return path;
  const idx = path.lastIndexOf('/');
  return idx >= 0 ? path.slice(0, idx + 1) : '/';
}

export class NetworkClient {
  constructor(callbacks) {
    this.callbacks = callbacks || {};
    this.socket = null;
    this.mode = 'connecting';
    this.selfId = null;
    this.joined = false;
    this.remotePlayers = new Map();
    this.lastSendTime = 0;
    this.lastSentState = { x: 0, y: 0, dir: 'down', moving: false, room: 'outdoor', fishingKey: '' };

    this.httpPollTimer = null;
    this.lastChatSeq = 0;
    this.seenChatIds = new Set();
    this.httpPollInFlight = false;
    this.authToken = null;
    this.lastWorldEnvVersion = 0;
    this.unloadRegistered = false;
  }

  connect() {
    const params = new URLSearchParams(window.location.search);
    const forceHttp = params.get('transport') === 'http';

    if (forceHttp || typeof window.io !== 'function') {
      this.mode = 'http';
      this.callbacks.onConnectionChange?.(true, 'http');
      return;
    }

    const basePath = getBasePath();
    try {
      this.socket = window.io({
        path: `${basePath}socket.io/`,
        transports: ['polling', 'websocket'],
        withCredentials: true,
        timeout: 5000,
        reconnectionDelay: 800,
        reconnectionDelayMax: 3000,
      });
    } catch (err) {
      console.warn('[Network] Socket.io init fallback to HTTP:', err);
      this.socket = null;
      this.mode = 'http';
      this.callbacks.onConnectionChange?.(true, 'http');
      return;
    }

    this.socket.on('connect', () => {
      if (this.mode !== 'http') {
        this.mode = 'socket';
        this.selfId = this.socket.id;
        this.callbacks.onConnectionChange?.(true, 'socket');
      }
    });

    this.socket.on('connect_error', () => {
      if (!this.joined && this.mode === 'connecting') {
        this.callbacks.onConnectionChange?.(false, 'connecting');
      }
    });

    this.socket.on('disconnect', () => {
      if (this.mode === 'socket') {
        this.callbacks.onConnectionChange?.(false, 'socket');
      }
    });

    this.socket.on('world:snapshot', (data) => {
      if (Array.isArray(data?.npcs)) {
        this.callbacks.onNpcsLoaded?.(data.npcs);
      }
      if (Array.isArray(data?.players)) {
        this.syncPlayerList(data.players, false);
      }
      if (data?.worldEnv) {
        this.handleWorldEnv(data.worldEnv);
      }
    });

    this.socket.on('world:env', (env) => {
      this.handleWorldEnv(env);
    });

    this.socket.on('player:joined', (player) => {
      if (!player || player.id === this.selfId) return;
      this.upsertRemotePlayer(player, true);
      this.callbacks.onSystemMessage?.(`${player.nickname} memasuki Kota Eldoria.`);
      this.callbacks.onPlayersChanged?.();
    });

    this.socket.on('player:updated', (player) => {
      if (!player) return;
      if (player.id === this.selfId) {
        this.callbacks.onSelfUpdated?.(player);
        return;
      }
      const remote = this.remotePlayers.get(player.id);
      if (remote) {
        remote.role = player.role || remote.role;
        remote.muted = Boolean(player.muted);
        remote.username = player.username ?? remote.username;
        remote.nickname = player.nickname || remote.nickname;
        this.callbacks.onPlayersChanged?.();
      }
    });

    this.socket.on('player:moved', (update) => {
      if (!update || update.id === this.selfId) return;
      const remote = this.remotePlayers.get(update.id);
      if (!remote) return;
      const prevRoom = remote.room;
      remote.room = update.room || remote.room || 'outdoor';
      if (prevRoom !== remote.room) {
        remote.x = update.x;
        remote.y = update.y;
      }
      remote.targetX = update.x;
      remote.targetY = update.y;
      remote.dir = update.dir || remote.dir;
      remote.moving = Boolean(update.moving);
      if (update.fishing !== undefined) {
        remote.fishing = update.fishing;
      }
      if (update.emote !== undefined) {
        remote.emote = update.emote;
      }
      if (update.equippedItem !== undefined) {
        remote.equippedItem = update.equippedItem;
      }
      if (update.element !== undefined) {
        remote.element = update.element;
      }
      remote.lastUpdateAt = performance.now();
    });

    this.socket.on('player:left', (info) => {
      if (!info?.id) return;
      const existing = this.remotePlayers.get(info.id);
      if (existing) {
        this.remotePlayers.delete(info.id);
        this.callbacks.onSystemMessage?.(`${info.nickname || existing.nickname} meninggalkan kota.`);
        this.callbacks.onPlayersChanged?.();
      }
    });

    this.socket.on('chat:message', (msg) => {
      this.handleIncomingChat(msg);
    });

    this.socket.on('admin:directive', (directive) => {
      if (directive) this.callbacks.onAdminDirective?.(directive);
    });

    this.socket.on('admin:kicked', (payload) => {
      if (!this.joined) return;
      this.joined = false;
      this.selfId = null;
      this.remotePlayers.clear();
      this.callbacks.onKicked?.(payload?.reason || 'Anda dikeluarkan dari kota oleh Admin.');
    });
  }

  handleWorldEnv(env) {
    if (!env || typeof env !== 'object') return;
    const version = Number(env.version || 0);
    if (version <= 0 || version === this.lastWorldEnvVersion) return;
    this.lastWorldEnvVersion = version;
    this.callbacks.onWorldEnvUpdate?.(env);
  }

  handleIncomingChat(msg) {
    if (!msg?.text) return;
    if (msg.id && this.seenChatIds.has(msg.id)) return;
    if (msg.id) {
      this.seenChatIds.add(msg.id);
      if (this.seenChatIds.size > 120) {
        const first = this.seenChatIds.values().next().value;
        this.seenChatIds.delete(first);
      }
    }

    if (msg.isAdminBroadcast) {
      this.callbacks.onAdminBroadcast?.(msg);
      return;
    }

    if (msg.isAnnouncement) {
      this.callbacks.onAnnouncement?.(msg.text);
      return;
    }

    const expiresAt = performance.now() + SPEECH_BUBBLE_MS;
    if (msg.playerId === this.selfId) {
      this.callbacks.onLocalSpeech?.(msg.text, expiresAt);
    } else {
      const remote = this.remotePlayers.get(msg.playerId);
      if (remote) {
        remote.speechBubble = { text: msg.text, createdAt: performance.now(), expiresAt };
      }
    }

    this.callbacks.onChatMessage?.(msg);
  }

  waitForSocketConnect(timeoutMs = 2200) {
    return new Promise((resolve) => {
      if (!this.socket) {
        resolve(false);
        return;
      }
      if (this.socket.connected) {
        resolve(true);
        return;
      }

      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        this.socket?.off('connect', onConnect);
        resolve(ok);
      };

      const onConnect = () => done(true);
      const timer = window.setTimeout(() => done(false), timeoutMs);
      this.socket.once('connect', onConnect);
    });
  }

  joinViaSocket({ nickname, color, token = null }, timeoutMs = 3500) {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error('Socket belum terhubung'));
        return;
      }

      let finished = false;
      const timer = window.setTimeout(() => {
        if (finished) return;
        finished = true;
        reject(new Error('Timeout Socket.io saat masuk ke dunia'));
      }, timeoutMs);

      this.socket.emit('player:join', { nickname, color, token }, (response) => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        if (!response?.ok || !response.self) {
          reject(new Error(response?.error || 'Gagal bergabung melalui Socket.io.'));
          return;
        }
        this.mode = 'socket';
        this.selfId = response.self.id;
        this.authToken = token || null;
        this.joined = true;
        this.syncPlayerList(response.players || [], false);
        if (response.worldEnv) this.handleWorldEnv(response.worldEnv);
        this.callbacks.onConnectionChange?.(true, 'socket');
        this.callbacks.onPlayersChanged?.();
        resolve(response.self);
      });
    });
  }

  async joinViaHttp({ nickname, color, token = null }) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch('./api/mp/join', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ nickname, color, token }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = await resp.json();
      if (!data?.ok || !data.self) {
        throw new Error(data?.error || 'Respons server tidak valid.');
      }

      if (this.socket) {
        try {
          this.socket.disconnect();
        } catch {
          // ignore
        }
        this.socket = null;
      }

      this.mode = 'http';
      this.selfId = data.self.id;
      this.authToken = token || null;
      this.selfProfile = { nickname: data.self.nickname, color: data.self.color };
      this.joined = true;
      this.lastChatSeq = Number(data.chatSeq || 0);
      if (Array.isArray(data.npcs)) {
        this.callbacks.onNpcsLoaded?.(data.npcs);
      }
      if (data.worldEnv) {
        this.handleWorldEnv(data.worldEnv);
      }
      this.syncPlayerList(data.players || [], false);
      this.callbacks.onConnectionChange?.(true, 'http');
      this.callbacks.onPlayersChanged?.();

      this.startHttpPolling();
      this.registerHttpUnloadCleanup();
      return data.self;
    } finally {
      window.clearTimeout(timer);
    }
  }

  async joinGame({ nickname, color, token = null }) {
    this.authToken = token || null;
    if (!this.socket && this.mode !== 'http') {
      this.connect();
    }
    const socketReady = await this.waitForSocketConnect(2200);
    if (socketReady) {
      try {
        return await this.joinViaSocket({ nickname, color, token }, 3500);
      } catch (err) {
        console.warn('[Network] Socket.io join fallback to HTTP:', err?.message || err);
      }
    }
    return this.joinViaHttp({ nickname, color, token });
  }

  async leaveGame() {
    if (!this.joined && !this.selfId) return;
    const prevId = this.selfId;
    const prevMode = this.mode;
    this.joined = false;
    this.selfId = null;
    this.selfProfile = null;
    this.authToken = null;
    this.remotePlayers.clear();

    if (this.httpPollTimer) {
      window.clearInterval(this.httpPollTimer);
      this.httpPollTimer = null;
    }

    if (prevMode === 'http' && prevId) {
      try {
        await fetch('./api/mp/leave', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ id: prevId }),
        });
      } catch {
        // ignore
      }
    } else if (this.socket) {
      try {
        this.socket.disconnect();
      } catch {
        // ignore
      }
      this.socket = null;
      this.mode = 'connecting';
      this.connect();
    }
    this.callbacks.onPlayersChanged?.();
  }

  startHttpPolling() {
    if (this.httpPollTimer) window.clearInterval(this.httpPollTimer);
    this.httpPollTimer = window.setInterval(async () => {
      if (!this.joined || this.mode !== 'http' || this.httpPollInFlight) return;
      this.httpPollInFlight = true;
      try {
        const qs = new URLSearchParams({
          playerId: this.selfId || '',
          sinceSeq: String(this.lastChatSeq),
        });
        const resp = await fetch(`./api/mp/state?${qs.toString()}`);
        if (!resp.ok) return;
        const data = await resp.json();

        if (data?.kicked) {
          this.joined = false;
          this.selfId = null;
          this.remotePlayers.clear();
          window.clearInterval(this.httpPollTimer);
          this.httpPollTimer = null;
          this.callbacks.onKicked?.(data.kicked.reason || 'Anda dikeluarkan dari kota oleh Admin.');
          return;
        }

        if (Array.isArray(data?.players)) {
          this.syncPlayerList(data.players, true);
        }
        if (Array.isArray(data?.chats)) {
          for (const msg of data.chats) {
            this.handleIncomingChat(msg);
          }
        }
        if (typeof data?.chatSeq === 'number') {
          this.lastChatSeq = Math.max(this.lastChatSeq, data.chatSeq);
        }
        if (Array.isArray(data?.directives)) {
          for (const dir of data.directives) {
            this.callbacks.onAdminDirective?.(dir);
          }
        }
        if (data?.worldEnv) {
          this.handleWorldEnv(data.worldEnv);
        }
      } catch {
        // retry gracefully
      } finally {
        this.httpPollInFlight = false;
      }
    }, HTTP_POLL_INTERVAL_MS);
  }

  registerHttpUnloadCleanup() {
    if (this.unloadRegistered) return;
    this.unloadRegistered = true;
    const leaveBeacon = () => {
      if (!this.joined || !this.selfId || this.mode !== 'http') return;
      const body = JSON.stringify({ id: this.selfId });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('./api/mp/leave', new Blob([body], { type: 'text/plain' }));
      }
    };
    window.addEventListener('pagehide', leaveBeacon);
    window.addEventListener('beforeunload', leaveBeacon);
  }

  syncPlayerList(list, notifyJoinLeave = false) {
    const activeIds = new Set();
    for (const p of list) {
      if (!p) continue;
      if (p.id === this.selfId) {
        this.callbacks.onSelfUpdated?.(p);
        continue;
      }
      activeIds.add(p.id);
      const existed = this.remotePlayers.has(p.id);
      this.upsertRemotePlayer(p, !existed);
      if (notifyJoinLeave && !existed) {
        this.callbacks.onSystemMessage?.(`${p.nickname} memasuki Kota Eldoria.`);
      }
    }
    for (const [id, existing] of Array.from(this.remotePlayers.entries())) {
      if (!activeIds.has(id)) {
        this.remotePlayers.delete(id);
        if (notifyJoinLeave) {
          this.callbacks.onSystemMessage?.(`${existing.nickname} meninggalkan kota.`);
        }
      }
    }
    this.callbacks.onPlayersChanged?.();
  }

  upsertRemotePlayer(p, isFreshJoin) {
    const existing = this.remotePlayers.get(p.id);
    const nextRoom = p.room || 'outdoor';
    if (existing && !isFreshJoin) {
      if (existing.room !== nextRoom) {
        existing.room = nextRoom;
        existing.x = p.x;
        existing.y = p.y;
      }
      existing.targetX = p.x;
      existing.targetY = p.y;
      existing.dir = p.dir || existing.dir;
      existing.moving = Boolean(p.moving);
      existing.fishing = p.fishing ?? null;
      existing.emote = p.emote ?? null;
      existing.equippedItem = p.equippedItem || existing.equippedItem || 'pickaxe';
      existing.element = p.element || existing.element || 'fire';
      existing.username = p.username ?? existing.username ?? null;
      existing.role = p.role || existing.role || 'player';
      existing.muted = Boolean(p.muted);
      existing.transport = p.transport || existing.transport || 'socket';
      existing.lastUpdateAt = performance.now();
      return;
    }
    this.remotePlayers.set(p.id, {
      id: p.id,
      nickname: p.nickname,
      username: p.username || null,
      role: p.role || 'player',
      muted: Boolean(p.muted),
      transport: p.transport || 'socket',
      color: p.color,
      room: nextRoom,
      x: p.x,
      y: p.y,
      targetX: p.x,
      targetY: p.y,
      dir: p.dir || 'down',
      moving: Boolean(p.moving),
      fishing: p.fishing ?? null,
      emote: p.emote ?? null,
      equippedItem: p.equippedItem || 'pickaxe',
      element: p.element || 'fire',
      animTime: Math.random() * 2,
      lastUpdateAt: performance.now(),
      speechBubble: null,
    });
  }

  sendMovement(player, force = false) {
    if (!this.joined || !player) return;

    const now = performance.now();
    const minInterval = this.mode === 'http' ? 110 : MOVE_SEND_INTERVAL_MS;
    const fishingKey = player.fishing
      ? `${player.fishing.phase}:${player.fishing.bobberX}:${player.fishing.bobberY}`
      : '';
    const emoteKey = player.emote ? `${player.emote.id}:${player.emote.expiresAt}` : '';
    const handKey = `${player.equippedItem || 'pickaxe'}:${player.element || 'fire'}`;
    const movedEnough =
      Math.abs(player.x - this.lastSentState.x) > 0.6 ||
      Math.abs(player.y - this.lastSentState.y) > 0.6;
    const stateChanged =
      player.dir !== this.lastSentState.dir ||
      player.moving !== this.lastSentState.moving ||
      (player.room || 'outdoor') !== this.lastSentState.room ||
      fishingKey !== this.lastSentState.fishingKey ||
      emoteKey !== this.lastSentState.emoteKey ||
      handKey !== this.lastSentState.handKey;

    if (!force && !stateChanged && (!movedEnough || now - this.lastSendTime < minInterval)) {
      return;
    }

    this.lastSendTime = now;
    this.lastSentState = {
      x: player.x,
      y: player.y,
      dir: player.dir,
      moving: player.moving,
      room: player.room || 'outdoor',
      fishingKey,
      emoteKey,
      handKey,
    };

    const payload = {
      room: player.room || 'outdoor',
      x: Math.round(player.x * 10) / 10,
      y: Math.round(player.y * 10) / 10,
      dir: player.dir,
      moving: player.moving,
      fishing: player.fishing || null,
      emote: player.emote || null,
      equippedItem: player.equippedItem || 'pickaxe',
      element: player.element || 'fire',
    };

    if (this.mode === 'socket' && this.socket?.connected) {
      this.socket.emit('player:move', payload);
    } else if (this.mode === 'http' && this.selfId) {
      const headers = { 'Content-Type': 'application/json' };
      if (this.authToken) headers.Authorization = `Bearer ${this.authToken}`;
      fetch('./api/mp/move', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({
          id: this.selfId,
          nickname: this.selfProfile?.nickname || player.nickname,
          color: this.selfProfile?.color || player.color,
          token: this.authToken,
          ...payload,
        }),
      }).catch(() => {});
    }
  }

  sendChat(text) {
    if (!this.joined) return;
    const trimmed = String(text || '').trim();
    if (!trimmed) return;

    if (this.mode === 'socket' && this.socket?.connected) {
      this.socket.emit('chat:send', { text: trimmed });
    } else if (this.mode === 'http' && this.selfId) {
      const headers = { 'Content-Type': 'application/json' };
      if (this.authToken) headers.Authorization = `Bearer ${this.authToken}`;
      fetch('./api/mp/chat', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({
          id: this.selfId,
          nickname: this.selfProfile?.nickname,
          color: this.selfProfile?.color,
          token: this.authToken,
          text: trimmed,
        }),
      })
        .then((r) => r.json().catch(() => null))
        .then((data) => {
          if (data?.muted) {
            this.callbacks.onAdminDirective?.({
              type: 'muted_reject',
              message: data.error || 'Anda sedang di-mute oleh Admin.',
            });
          } else if (data?.message) {
            this.handleIncomingChat(data.message);
          }
        })
        .catch(() => {});
    }
  }

  updateRemotePlayers(dt) {
    const now = performance.now();
    const alpha = 1 - Math.exp(-15 * dt);

    for (const remote of this.remotePlayers.values()) {
      const dx = remote.targetX - remote.x;
      const dy = remote.targetY - remote.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 260) {
        remote.x = remote.targetX;
        remote.y = remote.targetY;
      } else if (dist > 0.4) {
        remote.x += dx * alpha;
        remote.y += dy * alpha;
        remote.animTime += dt;
      } else {
        remote.x = remote.targetX;
        remote.y = remote.targetY;
        if (now - remote.lastUpdateAt > 240) {
          remote.moving = false;
        }
      }

      if (remote.moving) {
        remote.animTime += dt * 0.5;
      }

      if (remote.speechBubble && now >= remote.speechBubble.expiresAt) {
        remote.speechBubble = null;
      }
    }
  }

  getRemotePlayersInRoom(roomId) {
    const out = [];
    for (const rp of this.remotePlayers.values()) {
      if ((rp.room || 'outdoor') === roomId) {
        out.push(rp);
      }
    }
    return out;
  }

  getOnlineCount() {
    return this.remotePlayers.size + (this.joined ? 1 : 0);
  }
}
