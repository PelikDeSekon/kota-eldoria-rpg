/**
 * Main entry point for Kota Eldoria — Urban 2D Pixel Art Open World Multiplayer RPG.
 * Coordinates procedural urban city + 4 enterable interiors, smooth door fade transitions,
 * RNG fishing minigame & inventory, 4-dir sliding AABB movement, quick chat, and NPC dialogs.
 */

import { createAssetAtlas } from './pixelEngine.js';
import { createWorld } from './world.js';
import { createInteriors } from './interiors.js';
import { NpcManager } from './npcsClient.js';
import { NetworkClient } from './network.js';
import { WorldRenderer } from './renderer.js';
import { DialogUI } from './dialogUI.js';
import { FishingController } from './fishing.js';

const DEFAULT_COLORS = [
  { id: 'cobalt', name: 'Jaket Biru', hex: '#3b82f6' },
  { id: 'crimson', name: 'Jaket Merah', hex: '#e04f5f' },
  { id: 'emerald', name: 'Jaket Hijau', hex: '#2da468' },
  { id: 'amber', name: 'Jaket Emas', hex: '#d9962b' },
  { id: 'teal', name: 'Jaket Teal', hex: '#2198a3' },
  { id: 'coral', name: 'Jaket Koral', hex: '#e07a5f' },
];

const PLAYER_SPEED = 182; // px/sec

function initGame() {
  // 1. Build procedural pixel-matrix atlas, 2880x2880 urban city, and 4 enterable interiors
  const atlas = createAssetAtlas();
  const outdoorWorld = createWorld(atlas);
  const interiors = createInteriors(atlas);

  function getSpace(roomId) {
    if (!roomId || roomId === 'outdoor') return outdoorWorld;
    return interiors[roomId] || outdoorWorld;
  }

  const npcManager = new NpcManager(getSpace);

  // DOM Elements
  const gameCanvas = document.getElementById('game-canvas');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const minimapTitleEl = document.getElementById('minimap-title');
  const joinScreen = document.getElementById('join-screen');
  const joinForm = document.getElementById('join-form');
  const nicknameInput = document.getElementById('nickname-input');
  const colorPickerEl = document.getElementById('color-picker');
  const previewCanvas = document.getElementById('preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const joinErrorEl = document.getElementById('join-error');
  const joinBtn = document.getElementById('join-btn');
  const connStatusEl = document.getElementById('connection-status');

  const hudEl = document.getElementById('hud');
  const hudAvatarCanvas = document.getElementById('hud-avatar-canvas');
  const hudAvatarCtx = hudAvatarCanvas.getContext('2d');
  const hudNameEl = document.getElementById('hud-player-name');
  const hudZoneEl = document.getElementById('hud-zone-name');
  const hudCoordsEl = document.getElementById('hud-coords');
  const hudOnlineEl = document.getElementById('hud-online-count');
  const hudDoorBtn = document.getElementById('hud-door-btn');
  const hudFishBtn = document.getElementById('hud-fish-btn');

  const chatLogEl = document.getElementById('chat-log');
  const chatInputWrap = document.getElementById('chat-input-wrap');
  const chatInput = document.getElementById('chat-input');
  const chatHintEl = document.getElementById('chat-hint');

  const renderer = new WorldRenderer(gameCanvas, minimapCanvas, outdoorWorld, atlas);

  // Game runtime state
  let localPlayer = null;
  let currentRoom = 'outdoor';
  let colors = DEFAULT_COLORS;
  let selectedColor = DEFAULT_COLORS[0].hex;
  let chatActive = false;
  let nearestNpc = null;
  let nearestDoor = null;
  let fishSpot = null;
  const pressedKeys = new Set();

  // Smooth fade transition between outdoor city and indoor building rooms
  const transition = {
    active: false,
    phase: 'none', // 'out' | 'in' | 'none'
    alpha: 0,
    pendingDoor: null,
  };

  function appendChatLog({ nickname, color, text, isSystem = false, isAnnouncement = false }) {
    const item = document.createElement('div');
    if (isAnnouncement) {
      item.className = 'chat-entry chat-announce';
      item.textContent = text;
    } else if (isSystem) {
      item.className = 'chat-entry chat-system';
      item.textContent = `• ${text}`;
    } else {
      item.className = 'chat-entry';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'chat-author';
      nameSpan.style.color = color || '#f2cf72';
      nameSpan.textContent = `${nickname}: `;

      const msgSpan = document.createElement('span');
      msgSpan.className = 'chat-text';
      msgSpan.textContent = text;

      item.appendChild(nameSpan);
      item.appendChild(msgSpan);
    }

    chatLogEl.appendChild(item);
    while (chatLogEl.children.length > 45) {
      chatLogEl.removeChild(chatLogEl.firstChild);
    }
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
  }

  function updateOnlineCounter() {
    const count = network.getOnlineCount();
    hudOnlineEl.textContent = `${count} Online`;
  }

  function drawHudAvatar(colorHex) {
    hudAvatarCtx.imageSmoothingEnabled = false;
    hudAvatarCtx.clearRect(0, 0, hudAvatarCanvas.width, hudAvatarCanvas.height);
    const sprite = atlas.getPlayerSprites(colorHex).down[0];
    hudAvatarCtx.drawImage(sprite, 0, 0, hudAvatarCanvas.width, hudAvatarCanvas.height);
  }

  // NPC Dialog Controller
  const dialogUI = new DialogUI({
    atlas,
    getPlayerName: () => localPlayer?.nickname || 'Warga',
    onClose: () => {
      npcManager.setTalkingNpc(null, null);
      hudEl.classList.remove('dialog-open');
    },
  });

  // RNG Fishing Controller
  const fishing = new FishingController({
    atlas,
    getPlayerInfo: () => localPlayer,
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
    onStateChange: (fishingPayload, facingDir) => {
      if (!localPlayer) return;
      if (facingDir) localPlayer.dir = facingDir;
      localPlayer.moving = false;
      localPlayer.fishing = fishingPayload;
      network.sendMovement(localPlayer, true);
    },
  });

  chatHintEl.addEventListener('click', () => openChatInput());

  hudDoorBtn?.addEventListener('click', () => {
    if (nearestDoor && !transition.active && !dialogUI.isOpen && !fishing.isFishing()) {
      startRoomTransition(nearestDoor);
    }
  });

  hudFishBtn?.addEventListener('click', () => {
    if (fishSpot && !fishing.isFishing() && !dialogUI.isOpen && !transition.active) {
      pressedKeys.clear();
      fishing.startFishing(fishSpot);
    }
  });

  // Real-Time Network Client
  const network = new NetworkClient({
    onConnectionChange: (connected, mode) => {
      if (!connStatusEl) return;
      if (connected) {
        connStatusEl.classList.add('ready');
        connStatusEl.textContent =
          mode === 'http'
            ? '● Server Siap (Sinkronisasi HTTP)'
            : '● Terhubung ke Server Real-Time';
      } else {
        connStatusEl.classList.remove('ready');
        connStatusEl.textContent = 'Menghubungkan ulang ke server...';
      }
    },
    onNpcsLoaded: (npcList) => {
      if (npcManager.npcs.length === 0) {
        npcManager.loadFromData(npcList);
      }
    },
    onPlayersChanged: () => updateOnlineCounter(),
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
    onAnnouncement: (text) => appendChatLog({ text, isAnnouncement: true }),
    onChatMessage: (msg) =>
      appendChatLog({
        nickname: msg.nickname,
        color: msg.color,
        text: msg.text,
      }),
    onLocalSpeech: (text, expiresAt) => {
      if (localPlayer) {
        localPlayer.speechBubble = {
          text,
          createdAt: performance.now(),
          expiresAt,
        };
      }
    },
  });

  // Build Color Swatch Picker immediately
  function renderColorSwatches() {
    colorPickerEl.innerHTML = '';
    colors.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch${c.hex === selectedColor ? ' selected' : ''}`;
      btn.style.setProperty('--swatch-color', c.hex);
      btn.title = c.name;
      btn.setAttribute('aria-label', c.name);
      btn.dataset.color = c.hex;

      const inner = document.createElement('span');
      inner.className = 'swatch-fill';
      btn.appendChild(inner);

      btn.addEventListener('click', () => {
        selectedColor = c.hex;
        renderColorSwatches();
      });

      colorPickerEl.appendChild(btn);
    });
  }
  renderColorSwatches();

  // Room Transition Helper (Outdoor City <-> Enterable Indoor Rooms)
  function startRoomTransition(door) {
    if (!door || !localPlayer || transition.active) return;
    pressedKeys.clear();
    fishing.cancel(true);
    fishing.closeBag();
    transition.active = true;
    transition.phase = 'out';
    transition.alpha = 0;
    transition.pendingDoor = door;
  }

  function applyRoomSwap(door) {
    const targetRoom = door.targetRoom || 'outdoor';
    const targetSpace = getSpace(targetRoom);
    currentRoom = targetRoom;
    localPlayer.room = targetRoom;
    localPlayer.x = door.targetX ?? targetSpace.spawnX;
    localPlayer.y = door.targetY ?? targetSpace.spawnY;
    localPlayer.dir = door.targetDir || 'up';
    localPlayer.moving = false;
    localPlayer.fishing = null;

    renderer.snapCameraTo(targetSpace, localPlayer);
    network.sendMovement(localPlayer, true);

    if (minimapTitleEl) {
      minimapTitleEl.textContent =
        targetRoom === 'outdoor' ? 'PETA KOTA ELDORIA' : `RUANG: ${targetSpace.name.toUpperCase()}`;
    }

    hudZoneEl.textContent = targetSpace.getZoneName(localPlayer.x, localPlayer.y);
    appendChatLog({
      text:
        targetRoom === 'outdoor'
          ? 'Keluar kembali ke jalan raya Kota Eldoria.'
          : `Memasuki ${targetSpace.name}.`,
      isSystem: true,
    });
  }

  function updateTransition(dt) {
    if (!transition.active) return;
    const speed = 5.5;
    if (transition.phase === 'out') {
      transition.alpha += dt * speed;
      if (transition.alpha >= 1) {
        transition.alpha = 1;
        applyRoomSwap(transition.pendingDoor);
        transition.phase = 'in';
      }
    } else if (transition.phase === 'in') {
      transition.alpha -= dt * speed;
      if (transition.alpha <= 0) {
        transition.alpha = 0;
        transition.active = false;
        transition.phase = 'none';
        transition.pendingDoor = null;
      }
    }
  }

  // Join World Handler
  joinForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nickname = nicknameInput.value.trim();
    if (!nickname) {
      joinErrorEl.textContent = 'Masukkan nickname terlebih dahulu.';
      nicknameInput.focus();
      return;
    }

    joinErrorEl.textContent = '';
    joinBtn.disabled = true;
    joinBtn.textContent = 'Memasuki Kota...';

    try {
      const selfData = await network.joinGame({
        nickname,
        color: selectedColor,
      });

      currentRoom = selfData.room || 'outdoor';
      localPlayer = {
        id: selfData.id,
        nickname: selfData.nickname,
        color: selfData.color,
        room: currentRoom,
        x: selfData.x,
        y: selfData.y,
        dir: selfData.dir || 'up',
        moving: false,
        fishing: null,
        animTime: 0,
        speechBubble: null,
      };

      hudNameEl.textContent = localPlayer.nickname;
      drawHudAvatar(localPlayer.color);
      updateOnlineCounter();

      joinScreen.classList.add('hidden');
      hudEl.classList.remove('hidden');
      nicknameInput.blur();
      gameCanvas.focus();

      appendChatLog({
        text: `Selamat datang di Kota Eldoria, ${localPlayer.nickname}! [E] Masuk gedung / Bicara NPC, [F] Memancing di dermaga, [I] Tas & Joran.`,
        isSystem: true,
      });
    } catch (err) {
      joinErrorEl.textContent =
        err?.message || 'Tidak bisa terhubung ke server. Coba klik lagi.';
      joinBtn.disabled = false;
      joinBtn.textContent = 'Masuk ke Kota';
    }
  });

  // Connect Socket.io & fetch config asynchronously (non-blocking)
  network.connect();
  fetch('./api/config')
    .then((resp) => (resp.ok ? resp.json() : null))
    .then((cfg) => {
      if (!cfg) return;
      if (Array.isArray(cfg.colors) && cfg.colors.length > 0) {
        colors = cfg.colors;
        if (!colors.some((c) => c.hex === selectedColor)) {
          selectedColor = colors[0].hex;
        }
        renderColorSwatches();
      }
      if (Array.isArray(cfg.npcs) && cfg.npcs.length > 0 && npcManager.npcs.length === 0) {
        npcManager.loadFromData(cfg.npcs);
      }
      if (Array.isArray(cfg.rods)) {
        fishing.setRodsCatalog(cfg.rods);
      }
    })
    .catch((err) => {
      console.warn('[Init] Menggunakan konfigurasi default:', err);
    });

  // Quick Chat Helpers
  function openChatInput() {
    if (!localPlayer || dialogUI.isOpen || fishing.isBagOpen) return;
    chatActive = true;
    pressedKeys.clear();
    chatInputWrap.classList.remove('hidden');
    chatHintEl.classList.add('hidden');
    chatInput.value = '';
    chatInput.focus();
  }

  function closeChatInput(shouldSend) {
    if (!chatActive) return;
    const msg = chatInput.value.trim();
    if (shouldSend && msg) {
      network.sendChat(msg);
    }
    chatActive = false;
    chatInput.value = '';
    chatInput.blur();
    chatInputWrap.classList.add('hidden');
    chatHintEl.classList.remove('hidden');
    gameCanvas.focus();
  }

  // Global Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (!localPlayer || transition.active) return;

    // 1. Active Quick Chat
    if (chatActive) {
      if (e.key === 'Enter') {
        e.preventDefault();
        closeChatInput(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeChatInput(false);
      }
      return;
    }

    // 2. Active NPC Dialog
    if (dialogUI.isOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        dialogUI.close();
        return;
      }
      if (!dialogUI.isInputFocused()) {
        if (e.key === ' ' && dialogUI.isTyping) {
          e.preventDefault();
          dialogUI.finishTypingNow();
          return;
        }
        const digit = Number(e.key);
        if (digit >= 1 && digit <= 9) {
          e.preventDefault();
          dialogUI.selectChoice(digit - 1);
          return;
        }
      }
      return;
    }

    // 3. Active Bag / Rod Upgrade Modal
    if (fishing.isBagOpen) {
      if (e.key === 'Escape' || e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        fishing.closeBag();
      }
      return;
    }

    // 4. Active Fishing Minigame
    if (fishing.isFishing()) {
      if (e.key === 'Escape') {
        e.preventDefault();
        fishing.cancel();
        return;
      }
      if (e.key === ' ' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        fishing.attemptReel();
        return;
      }
      return;
    }

    // 5. Normal Exploration Controls
    if (e.key === 'Enter') {
      e.preventDefault();
      openChatInput();
      return;
    }

    if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      pressedKeys.clear();
      fishing.toggleBag();
      return;
    }

    if (e.key === 'f' || e.key === 'F') {
      if (currentRoom === 'outdoor' && fishSpot) {
        e.preventDefault();
        pressedKeys.clear();
        fishing.startFishing(fishSpot);
      }
      return;
    }

    if (e.key === 'e' || e.key === 'E') {
      if (nearestNpc) {
        e.preventDefault();
        pressedKeys.clear();
        localPlayer.moving = false;
        network.sendMovement(localPlayer, true);
        npcManager.setTalkingNpc(nearestNpc.id, localPlayer);
        hudEl.classList.add('dialog-open');
        dialogUI.open(nearestNpc);
        return;
      }
      if (nearestDoor) {
        e.preventDefault();
        startRoomTransition(nearestDoor);
        return;
      }
    }

    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
      pressedKeys.add(code);
    }
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    pressedKeys.clear();
  });

  window.addEventListener('resize', () => {
    renderer.resize();
  });

  function findNearestDoor(space, player) {
    if (!player || !space?.doors) return null;
    let best = null;
    let bestDist = Infinity;
    for (const d of space.doors) {
      const dist = Math.hypot(player.x - d.x, player.y - d.y);
      if (dist <= (d.radius || 64) && dist < bestDist) {
        best = d;
        bestDist = dist;
      }
    }
    return best;
  }

  let lastTimestamp = performance.now();
  let elapsed = 0;
  let hudTick = 0;

  function updateLocalPlayer(dt, now, activeSpace) {
    if (!localPlayer) return;

    if (localPlayer.speechBubble && now >= localPlayer.speechBubble.expiresAt) {
      localPlayer.speechBubble = null;
    }

    if (dialogUI.isOpen || chatActive || fishing.isFishing() || fishing.isBagOpen || transition.active) {
      if (localPlayer.moving) {
        localPlayer.moving = false;
        network.sendMovement(localPlayer, true);
      }
      return;
    }

    let ix = 0;
    let iy = 0;
    if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) ix -= 1;
    if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) ix += 1;
    if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) iy -= 1;
    if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) iy += 1;

    if (ix !== 0 || iy !== 0) {
      if (ix !== 0 && iy !== 0) {
        const inv = 1 / Math.SQRT2;
        ix *= inv;
        iy *= inv;
      }

      if (Math.abs(ix) > Math.abs(iy)) {
        localPlayer.dir = ix > 0 ? 'right' : 'left';
      } else {
        localPlayer.dir = iy > 0 ? 'down' : 'up';
      }

      const nextX = localPlayer.x + ix * PLAYER_SPEED * dt;
      const nextY = localPlayer.y + iy * PLAYER_SPEED * dt;

      let actuallyMoved = false;
      if (
        !activeSpace.isBlocked(nextX, localPlayer.y) &&
        !npcManager.isBlockedByNpc(nextX, localPlayer.y, currentRoom)
      ) {
        localPlayer.x = nextX;
        actuallyMoved = true;
      }
      if (
        !activeSpace.isBlocked(localPlayer.x, nextY) &&
        !npcManager.isBlockedByNpc(localPlayer.x, nextY, currentRoom)
      ) {
        localPlayer.y = nextY;
        actuallyMoved = true;
      }

      localPlayer.moving = true;
      localPlayer.animTime += dt;
      network.sendMovement(localPlayer, !actuallyMoved);
    } else if (localPlayer.moving) {
      localPlayer.moving = false;
      network.sendMovement(localPlayer, true);
    }
  }

  function renderJoinCharacterPreview(t) {
    if (joinScreen.classList.contains('hidden')) return;
    previewCtx.imageSmoothingEnabled = false;
    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

    const sprites = atlas.getPlayerSprites(selectedColor);
    const dirs = ['down', 'right', 'up', 'left'];
    const dir = dirs[Math.floor(t / 1.8) % dirs.length];
    const walkCycle = Math.floor(t * 6) % 4;
    const frame = walkCycle === 0 ? 1 : walkCycle === 2 ? 2 : 0;

    const img = sprites[dir][frame];
    previewCtx.drawImage(img, 12, 4, 72, 90);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    elapsed += dt;

    const activeSpace = getSpace(currentRoom);

    updateTransition(dt);
    updateLocalPlayer(dt, now, activeSpace);
    fishing.update(dt);
    network.updateRemotePlayers(dt);
    npcManager.update(dt, localPlayer, currentRoom);
    renderer.updateCamera(activeSpace, localPlayer, dt, elapsed);
    renderer.updateParticles(dt);

    nearestNpc = localPlayer ? npcManager.findNearestInteractable(localPlayer, currentRoom) : null;
    nearestDoor = localPlayer ? findNearestDoor(activeSpace, localPlayer) : null;
    fishSpot =
      localPlayer && currentRoom === 'outdoor'
        ? outdoorWorld.findFishableWater(localPlayer.x, localPlayer.y)
        : null;

    // Update contextual bottom-center action buttons
    if (hudDoorBtn) {
      if (nearestDoor && !nearestNpc && !dialogUI.isOpen && !fishing.isFishing() && !transition.active) {
        hudDoorBtn.classList.remove('hidden');
        hudDoorBtn.textContent = `${nearestDoor.label} [E]`;
      } else {
        hudDoorBtn.classList.add('hidden');
      }
    }
    fishing.setFishButtonAvailable(
      !dialogUI.isOpen && !transition.active && !nearestNpc ? fishSpot : null
    );

    renderer.render({
      activeSpace,
      localPlayer,
      remotePlayers: network.getRemotePlayersInRoom(currentRoom),
      npcs: npcManager.getNpcsInRoom(currentRoom),
      nearestNpc,
      nearestDoor,
      fishSpot,
      isFishing: fishing.isFishing(),
      dialogOpen: dialogUI.isOpen,
      fadeAlpha: transition.alpha,
      elapsed,
      now,
    });

    renderJoinCharacterPreview(elapsed);

    hudTick += dt;
    if (localPlayer && hudTick >= 0.16) {
      hudTick = 0;
      hudCoordsEl.textContent = `${Math.round(localPlayer.x)}, ${Math.round(localPlayer.y)}`;
      hudZoneEl.textContent = activeSpace.getZoneName(localPlayer.x, localPlayer.y);
    }

    requestAnimationFrame(frame);
  }

  nicknameInput.focus();
  requestAnimationFrame(frame);
}

initGame();
