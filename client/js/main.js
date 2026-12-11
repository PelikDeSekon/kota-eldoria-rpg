/**
 * Main entry point for Kota Eldoria v2.0 — Metro Living World Edition.
 * Coordinates procedural 2880x2880 urban city + 5 enterable interiors,
 * animated city traffic, Day/Sunset/Night + Rain cycles, RNG fishing + Bait + Fishdex,
 * Quests/Level/XP, playable Pixel Zone Arcade mini-game, WebAudio chiptune SFX,
 * synced multiplayer emotes, leaderboard, and mobile touch controls.
 */

import { createAssetAtlas } from './pixelEngine.js';
import { createWorld } from './world.js';
import { createInteriors } from './interiors.js';
import { NpcManager } from './npcsClient.js';
import { NetworkClient } from './network.js';
import { WorldRenderer } from './renderer.js';
import { DialogUI } from './dialogUI.js';
import { FishingController } from './fishing.js';
import { SoundEngine } from './audio.js';
import { QuestManager } from './quests.js';
import { ArcadeMiniGame } from './arcade.js';
import { AuthClient } from './auth.js';
import { OnlineAndAdminUI } from './adminUI.js';
import { CombatAndMiningController, createDungeons } from './dungeons.js';

const DEFAULT_COLORS = [
  { id: 'cobalt', name: 'Jaket Biru', hex: '#3b82f6' },
  { id: 'crimson', name: 'Jaket Merah', hex: '#e04f5f' },
  { id: 'emerald', name: 'Jaket Hijau', hex: '#2da468' },
  { id: 'amber', name: 'Jaket Emas', hex: '#d9962b' },
  { id: 'teal', name: 'Jaket Teal', hex: '#2198a3' },
  { id: 'coral', name: 'Jaket Koral', hex: '#e07a5f' },
];

const BASE_PLAYER_SPEED = 182;

function initGame() {
  const sfx = new SoundEngine();
  const auth = new AuthClient();
  const atlas = createAssetAtlas();
  const outdoorWorld = createWorld(atlas);
  const interiors = createInteriors(atlas);
  const dungeons = createDungeons(atlas);

  function getSpace(roomId) {
    if (!roomId || roomId === 'outdoor') return outdoorWorld;
    return interiors[roomId] || dungeons[roomId] || outdoorWorld;
  }

  const npcManager = new NpcManager(getSpace);

  // DOM Elements — Auth & Entry
  const gameCanvas = document.getElementById('game-canvas');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const minimapTitleEl = document.getElementById('minimap-title');
  const joinScreen = document.getElementById('join-screen');
  const connStatusEl = document.getElementById('connection-status');

  const authResumePanel = document.getElementById('auth-resume-panel');
  const authTabsPanel = document.getElementById('auth-tabs-panel');
  const resumePreviewCanvas = document.getElementById('resume-preview-canvas');
  const resumePreviewCtx = resumePreviewCanvas.getContext('2d');
  const resumeUsernameTag = document.getElementById('resume-username-tag');
  const resumeWelcomeTitle = document.getElementById('resume-welcome-title');
  const resumeStatsLine = document.getElementById('resume-stats-line');
  const resumeColorPickerEl = document.getElementById('resume-color-picker');
  const resumeErrorEl = document.getElementById('resume-error');
  const resumePlayBtn = document.getElementById('resume-play-btn');
  const resumeLogoutBtn = document.getElementById('resume-logout-btn');

  const tabLoginBtn = document.getElementById('tab-login');
  const tabRegisterBtn = document.getElementById('tab-register');
  const tabGuestBtn = document.getElementById('tab-guest');

  const loginForm = document.getElementById('login-form');
  const loginUsernameInput = document.getElementById('login-username');
  const loginPasswordInput = document.getElementById('login-password');
  const loginErrorEl = document.getElementById('login-error');
  const loginBtn = document.getElementById('login-btn');

  const registerForm = document.getElementById('register-form');
  const regUsernameInput = document.getElementById('reg-username');
  const regNicknameInput = document.getElementById('reg-nickname');
  const regPasswordInput = document.getElementById('reg-password');
  const regConfirmInput = document.getElementById('reg-confirm');
  const regColorPickerEl = document.getElementById('reg-color-picker');
  const regErrorEl = document.getElementById('reg-error');
  const regBtn = document.getElementById('reg-btn');

  const joinForm = document.getElementById('join-form');
  const nicknameInput = document.getElementById('nickname-input');
  const colorPickerEl = document.getElementById('color-picker');
  const previewCanvas = document.getElementById('preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const joinErrorEl = document.getElementById('join-error');
  const joinBtn = document.getElementById('join-btn');

  // DOM Elements — HUD, [Tab] Profile, Boss HP, Hotbar & Auto-Fade Chat
  const hudEl = document.getElementById('hud');
  const hudProfilePanel = document.getElementById('hud-profile-panel');
  const hudProfileTabHint = document.getElementById('hud-profile-tab-hint');
  const hudMiniSummaryEl = document.getElementById('hud-mini-summary');
  const hudAvatarCanvas = document.getElementById('hud-avatar-canvas');
  const hudAvatarCtx = hudAvatarCanvas.getContext('2d');
  const hudNameEl = document.getElementById('hud-player-name');
  const hudAccountTagEl = document.getElementById('hud-account-tag');
  const hudAdminBadgeEl = document.getElementById('hud-admin-badge');
  const hudSaveStatusEl = document.getElementById('hud-save-status');
  const hudLogoutBtn = document.getElementById('hud-logout-btn');
  const hudOnlineBtn = document.getElementById('hud-online-btn');
  const hudAdminBtn = document.getElementById('hud-admin-btn');
  const hudZoneEl = document.getElementById('hud-zone-name');
  const hudCoordsEl = document.getElementById('hud-coords');
  const hudOnlineEl = document.getElementById('hud-online-count');
  const hudBuffEl = document.getElementById('hud-buff-pill');
  const hudMuteBtn = document.getElementById('hud-mute-btn');
  const hudTimeTextEl = document.getElementById('hud-time-text');
  const hudWeatherToggleBtn = document.getElementById('hud-env-cycle-btn');
  const hudDoorBtn = document.getElementById('hud-door-btn');
  const hudFishBtn = document.getElementById('hud-fish-btn');

  const bossHpBarEl = document.getElementById('boss-hp-bar');
  const bossHpNameEl = document.getElementById('boss-hp-name');
  const bossHpTextEl = document.getElementById('boss-hp-text');
  const bossHpFillEl = document.getElementById('boss-hp-fill');

  const hudHpFillEl = document.getElementById('hud-hp-fill');
  const hudHpTextEl = document.getElementById('hud-hp-text');
  const hotbarDashBtn = document.getElementById('hotbar-dash-btn');
  const hotbarBurstBtn = document.getElementById('hotbar-burst-btn');
  const hotbarAttackBtn = document.getElementById('hotbar-attack-btn');

  const chatContainerEl = document.getElementById('chat-container');
  const chatLogEl = document.getElementById('chat-log');
  const chatInputWrap = document.getElementById('chat-input-wrap');
  const chatInput = document.getElementById('chat-input');
  const chatHintEl = document.getElementById('chat-hint');

  const renderer = new WorldRenderer(gameCanvas, minimapCanvas, outdoorWorld, atlas);

  // Dynamic Day/Night & Weather State (can also be overridden globally by Admin)
  const envState = {
    gameMinutes: 9 * 60 + 30, // 0..1440
    isNight: false,
    nightStrength: 0,
    sunsetStrength: 0,
    isRaining: false,
    rainTimer: 75,
    serverLocked: false,
    timeLabel: '09:30 • Pagi',
  };

  function computeEnvLighting() {
    const h = envState.gameMinutes / 60;
    let sunset = 0;
    let night = 0;

    if (h >= 16.5 && h < 19.2) {
      sunset = Math.sin(((h - 16.5) / 2.7) * Math.PI);
      night = Math.max(0, (h - 17.8) / 1.4);
    } else if (h >= 19.2 || h < 5.0) {
      night = 1;
    } else if (h >= 5.0 && h < 7.0) {
      night = 1 - (h - 5.0) / 2.0;
      sunset = Math.sin(((h - 5.0) / 2.0) * Math.PI) * 0.65;
    }

    envState.sunsetStrength = Math.max(0, Math.min(1, sunset));
    envState.nightStrength = Math.max(0, Math.min(1, night));
    envState.isNight = night >= 0.45;

    const hh = String(Math.floor(h) % 24).padStart(2, '0');
    const mm = String(Math.floor(envState.gameMinutes % 60)).padStart(2, '0');
    const period =
      h >= 5 && h < 11 ? 'Pagi' : h >= 11 && h < 16.5 ? 'Siang' : h >= 16.5 && h < 19 ? 'Senja' : 'Malam';
    const icon = envState.isRaining ? '🌧️' : envState.isNight ? '🌙' : period === 'Senja' ? '🌆' : '☀️';
    const bonus = envState.isNight || envState.isRaining ? ' • +RNG' : '';
    envState.timeLabel = `${icon} ${hh}:${mm} ${period}${envState.isRaining ? ' (Hujan)' : ''}${bonus}`;
  }

  function applyServerWorldEnv(serverEnv) {
    if (!serverEnv || typeof serverEnv !== 'object') return;
    if (serverEnv.mode === 'manual') {
      envState.serverLocked = true;
      if (Number.isFinite(Number(serverEnv.gameMinutes))) {
        envState.gameMinutes = Number(serverEnv.gameMinutes);
      }
      if (typeof serverEnv.isRaining === 'boolean') {
        envState.isRaining = serverEnv.isRaining;
      }
    } else {
      envState.serverLocked = false;
      if (typeof serverEnv.isRaining === 'boolean') {
        envState.isRaining = serverEnv.isRaining;
      }
    }
    computeEnvLighting();
    if (hudTimeTextEl) hudTimeTextEl.textContent = envState.timeLabel;
  }

  function updateEnvironment(dt) {
    if (!envState.serverLocked) {
      envState.gameMinutes = (envState.gameMinutes + dt * 6) % 1440;
      envState.rainTimer -= dt;
      if (envState.rainTimer <= 0) {
        envState.isRaining = !envState.isRaining;
        envState.rainTimer = envState.isRaining ? 42 : 85;
        if (localPlayer) {
          appendChatLog({
            text: envState.isRaining
              ? '🌧️ Hujan gerimis turun di Kota Eldoria! Peluang ikan langka & eksklusif meningkat!'
              : '☀️ Hujan reda, langit Kota Eldoria kembali cerah.',
            isSystem: true,
          });
        }
      }
    }
    computeEnvLighting();
  }

  // Runtime state
  let localPlayer = null;
  let currentRoom = 'outdoor';
  let colors = DEFAULT_COLORS;
  let selectedColor = DEFAULT_COLORS[0].hex;
  let chatActive = false;
  let chatIdleTimer = null;
  let profilePanelOpen = false;
  let nearestNpc = null;
  let nearestDoor = null;
  let nearestObject = null;
  let fishSpot = null;
  let speedBoostUntil = 0;
  let lastRestBonusAt = 0;
  let adminUI = null;
  let combat = null;
  const pressedKeys = new Set();

  const transition = {
    active: false,
    phase: 'none',
    alpha: 0,
    pendingDoor: null,
  };

  function setProfilePanelOpen(open) {
    profilePanelOpen = Boolean(open);
    hudProfilePanel?.classList.toggle('hidden', !profilePanelOpen);
  }

  hudProfileTabHint?.addEventListener('click', () => {
    if (!localPlayer) return;
    sfx.playUiClick();
    setProfilePanelOpen(!profilePanelOpen);
  });

  function scheduleChatIdleFade() {
    if (chatIdleTimer) window.clearTimeout(chatIdleTimer);
    chatIdleTimer = window.setTimeout(() => {
      if (!chatActive) {
        chatContainerEl?.classList.add('chat-idle');
      }
    }, 4200);
  }

  function wakeChatTemporarily() {
    chatContainerEl?.classList.remove('chat-idle');
    scheduleChatIdleFade();
  }

  function appendChatLog({ nickname, role = 'player', color, text, isSystem = false, isAnnouncement = false }) {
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
      nameSpan.style.color = role === 'admin' ? '#f5c84c' : color || '#f2cf72';
      nameSpan.textContent = role === 'admin' ? `👑 [ADMIN] ${nickname}: ` : `${nickname}: `;

      const msgSpan = document.createElement('span');
      msgSpan.className = 'chat-text';
      msgSpan.textContent = text;

      item.appendChild(nameSpan);
      item.appendChild(msgSpan);
    }

    chatLogEl.appendChild(item);
    while (chatLogEl.children.length > 48) {
      chatLogEl.removeChild(chatLogEl.firstChild);
    }
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
    wakeChatTemporarily();
  }

  function updateOnlineCounter() {
    if (hudOnlineEl) {
      hudOnlineEl.textContent = `${network.getOnlineCount()} Online ▾`;
    }
    syncHotbarUI();
    adminUI?.onPlayersChangedLive?.();
  }

  function drawHudAvatar(colorHex) {
    hudAvatarCtx.imageSmoothingEnabled = false;
    hudAvatarCtx.clearRect(0, 0, hudAvatarCanvas.width, hudAvatarCanvas.height);
    const sprite = atlas.getPlayerSprites(colorHex).down[0];
    hudAvatarCtx.drawImage(sprite, 0, 0, hudAvatarCanvas.width, hudAvatarCanvas.height);
  }

  function updateMuteIcon() {
    if (hudMuteBtn) {
      hudMuteBtn.textContent = sfx.muted ? '🔇' : '🔊';
      hudMuteBtn.title = sfx.muted ? 'Aktifkan Efek Suara' : 'Bisukan Efek Suara';
    }
  }
  updateMuteIcon();
  hudMuteBtn?.addEventListener('click', () => {
    sfx.toggleMute();
    updateMuteIcon();
  });

  // Cycle time/weather preview button on clock strip (lets players enjoy Dusk/Night/Rain anytime!)
  let envPresetIdx = 0;
  hudWeatherToggleBtn?.addEventListener('click', () => {
    sfx.playUiClick();
    envPresetIdx = (envPresetIdx + 1) % 4;
    if (envPresetIdx === 0) {
      envState.gameMinutes = 10 * 60;
      envState.isRaining = false;
    } else if (envPresetIdx === 1) {
      envState.gameMinutes = 17 * 60 + 40;
      envState.isRaining = false;
    } else if (envPresetIdx === 2) {
      envState.gameMinutes = 21 * 60 + 30;
      envState.isRaining = false;
    } else {
      envState.gameMinutes = 22 * 60 + 15;
      envState.isRaining = true;
    }
    envState.rainTimer = 60;
    computeEnvLighting();
    if (hudTimeTextEl) hudTimeTextEl.textContent = envState.timeLabel;
  });

  let saveDebounceTimer = null;
  let saveBadgeTimer = null;

  function collectAccountSave() {
    return {
      fishing: fishing.exportProfile(),
      quests: quests.exportState(),
      arcadeHighScore: arcadeGame.getHighScore(),
      combat: combat?.exportState?.() || null,
    };
  }

  async function flushAccountSave() {
    if (!auth.user || !localPlayer) return;
    if (saveDebounceTimer) {
      window.clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    const ok = await auth.saveProfile({
      nickname: localPlayer.nickname,
      color: localPlayer.color,
      save: collectAccountSave(),
    });
    if (ok && hudSaveStatusEl) {
      hudSaveStatusEl.textContent = '☁️ Tersimpan';
      if (saveBadgeTimer) window.clearTimeout(saveBadgeTimer);
      saveBadgeTimer = window.setTimeout(() => {
        if (hudSaveStatusEl) hudSaveStatusEl.textContent = '';
      }, 2400);
    }
  }

  function scheduleAccountSave() {
    if (!auth.user || !localPlayer) return;
    if (saveDebounceTimer) window.clearTimeout(saveDebounceTimer);
    saveDebounceTimer = window.setTimeout(() => {
      flushAccountSave();
    }, 450);
  }

  // Quests & Level/XP Manager
  const quests = new QuestManager({
    sfx,
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
    onStateChanged: () => {
      syncHotbarUI();
      scheduleAccountSave();
    },
    onRewardClaimed: ({ coins, xp, title }) => {
      fishing.addCoins(coins);
      syncHotbarUI();
      if (localPlayer) {
        renderer.addFloatingText(localPlayer.x, localPlayer.y - 68, `+${coins} Koin • +${xp} XP`, '#ffe58f');
      }
      appendChatLog({
        text: `Hadiah misi "${title}" diklaim: +${coins} Koin & +${xp} XP!`,
        isAnnouncement: true,
      });
    },
    onLevelUp: (newLevel) => {
      combat?.syncMaxHp(true);
      syncHotbarUI();
      if (localPlayer) {
        // Level-Up VFX: Drop an 84px pixel light beam on the hero; flash white, then narrow out.
        renderer.triggerLevelUpBeam(localPlayer.x, localPlayer.y);
        renderer.addFloatingText(localPlayer.x, localPlayer.y - 86, `★ LEVEL ${newLevel}! ★`, '#5eead4');
      }
    },
  });

  // NPC Dialog Controller
  const dialogUI = new DialogUI({
    atlas,
    getPlayerName: () => localPlayer?.nickname || 'Warga',
    onClose: () => {
      npcManager.setTalkingNpc(null, null);
      hudEl.classList.remove('dialog-open');
    },
  });

  // RNG Fishing Controller v2.0
  const fishing = new FishingController({
    atlas,
    sfx,
    getPlayerInfo: () => localPlayer,
    getEnvState: () => envState,
    onProfileChanged: () => {
      syncHotbarUI();
      scheduleAccountSave();
    },
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
    onStateChange: (fishingPayload, facingDir) => {
      if (!localPlayer) return;
      if (facingDir) localPlayer.dir = facingDir;
      localPlayer.moving = false;
      localPlayer.fishing = fishingPayload;
      network.sendMovement(localPlayer, true);
    },
    onFishCaught: (caught) => {
      quests.onFishCaught(caught);
      quests.addXp(caught.xp || 15);
      syncHotbarUI();
      if (localPlayer) {
        renderer.addFloatingText(
          localPlayer.x,
          localPlayer.y - 68,
          `+${caught.coins} Koin • +${caught.xp || 15} XP`,
          caught.rarityColor || '#ffe58f'
        );
      }
    },
    onRodUpgraded: (tier) => {
      quests.onRodUpgraded(tier);
    },
  });

  // Playable Retro Arcade Mini-Game inside Pixel Zone Arcade
  const arcadeGame = new ArcadeMiniGame({
    sfx,
    onFinish: ({ score, coins, xp }) => {
      fishing.addCoins(coins);
      quests.addXp(xp);
      syncHotbarUI();
      scheduleAccountSave();
      if (localPlayer) {
        renderer.addFloatingText(localPlayer.x, localPlayer.y - 68, `Arcade +${coins} Koin!`, '#5eead4');
      }
      appendChatLog({
        text: `Skor Pixel Zone Arcade: ${score} → Mendapat +${coins} Koin & +${xp} XP!`,
        isSystem: true,
      });
    },
  });

  // Starter Pack Hand Items, Pickaxe Mining, Elemental Combat & Dungeon Boss Controller
  combat = new CombatAndMiningController({
    renderer,
    sfx,
    getLocalPlayer: () => localPlayer,
    getActiveSpace: () => getSpace(currentRoom),
    getPlayerLevel: () => quests.state.level,
    onAddCoins: (coins) => fishing.addCoins(coins),
    onAddXp: (xp) => quests.addXp(xp),
    onMineOre: () => quests.onMineOre(),
    onDungeonKill: () => quests.onDungeonKill(),
    onDungeonClear: (dungeonId) => quests.onDungeonClear(dungeonId),
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
    onPlayerDefeated: (dungeonName) => {
      applyDirectTeleport({ room: 'outdoor', x: 1416, y: 1584, dir: 'down', label: null });
      if (localPlayer) {
        renderer.addFloatingText(localPlayer.x, localPlayer.y - 72, '🩹 Dievakuasi ke Alun-Alun!', '#f87171');
      }
      appendChatLog({
        text: `🩹 Kamu tumbang di ${dungeonName} dan dievakuasi kembali ke Alun-Alun Kota dengan HP penuh.`,
        isAnnouncement: true,
      });
      syncHotbarUI();
    },
    onStateChanged: () => {
      syncHotbarUI();
      scheduleAccountSave();
      if (localPlayer) {
        network.sendMovement(localPlayer, true);
      }
    },
  });

  const hotbarItemBtns = Array.from(document.querySelectorAll('[data-equip-item]'));
  const hotbarElBtns = Array.from(document.querySelectorAll('[data-select-element]'));

  function syncHotbarUI() {
    if (hudMiniSummaryEl) {
      const lv = quests?.state?.level || 1;
      const coins = fishing?.profile?.coins || 0;
      const online = network?.getOnlineCount?.() || 1;
      hudMiniSummaryEl.textContent = `Lv.${lv} • ${coins} Koin • ${online} Online`;
    }
    if (!combat) return;
    const hpPct = Math.max(0, Math.min(100, (combat.hp / Math.max(1, combat.maxHp)) * 100));
    if (hudHpFillEl) hudHpFillEl.style.width = `${hpPct}%`;
    if (hudHpTextEl) hudHpTextEl.textContent = `${Math.ceil(combat.hp)}/${combat.maxHp}`;

    hotbarItemBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.equipItem === combat.equippedItem);
    });
    hotbarElBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.selectElement === combat.activeElement);
    });
    hotbarDashBtn?.classList.toggle('on-cooldown', combat.dashCooldown > 0);
    hotbarBurstBtn?.classList.toggle('on-cooldown', combat.burstCooldown > 0);
  }

  function getMoveInputVector() {
    let ix = 0;
    let iy = 0;
    if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) ix -= 1;
    if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) ix += 1;
    if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) iy -= 1;
    if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) iy += 1;
    return { ix, iy };
  }

  function triggerHandAction() {
    if (!localPlayer || transition.active || isAnyModalOpen() || chatActive) return;
    if (fishing.isFishing()) {
      fishing.attemptReel();
      return;
    }
    if (combat.equippedItem === 'rod' && currentRoom === 'outdoor' && fishSpot) {
      pressedKeys.clear();
      fishing.startFishing(fishSpot);
      return;
    }
    combat.triggerPrimaryAction();
  }

  hotbarItemBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!localPlayer || isAnyModalOpen()) return;
      combat.equipItem(btn.dataset.equipItem);
    });
  });

  hotbarElBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!localPlayer || isAnyModalOpen()) return;
      combat.selectElement(btn.dataset.selectElement);
    });
  });

  hotbarDashBtn?.addEventListener('click', () => {
    if (!localPlayer || isAnyModalOpen() || chatActive || fishing.isFishing() || transition.active) return;
    const { ix, iy } = getMoveInputVector();
    combat.triggerDash(ix, iy);
  });

  hotbarBurstBtn?.addEventListener('click', () => {
    if (!localPlayer || isAnyModalOpen() || chatActive || fishing.isFishing() || transition.active) return;
    combat.triggerElementalBurst();
  });

  hotbarAttackBtn?.addEventListener('click', () => triggerHandAction());

  gameCanvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!localPlayer || isAnyModalOpen() || chatActive || fishing.isFishing() || transition.active) return;
    triggerHandAction();
  });

  function isAnyModalOpen() {
    return (
      dialogUI.isOpen ||
      fishing.isBagOpen ||
      fishing.isLeaderboardOpen ||
      quests.isModalOpen ||
      arcadeGame.isOpen ||
      Boolean(adminUI?.isOnlineOpen) ||
      Boolean(adminUI?.isAdminOpen)
    );
  }

  function closeAllModals() {
    dialogUI.close();
    fishing.closeBag();
    fishing.closeLeaderboard();
    quests.closeModal();
    arcadeGame.close();
    adminUI?.closeOnline?.();
    adminUI?.closeAdmin?.();
  }

  function syncAdminHudVisibility() {
    const isAdminNow = localPlayer?.role === 'admin' || auth.isAdmin();
    hudAdminBadgeEl?.classList.toggle('hidden', !isAdminNow);
    hudAdminBtn?.classList.toggle('hidden', !isAdminNow);
  }

  function applyDirectTeleport({ room = 'outdoor', x = null, y = null, dir = 'up', label = null }) {
    if (!localPlayer) return;
    pressedKeys.clear();
    fishing.cancel(true);
    closeAllModals();
    const targetSpace = getSpace(room);
    if (targetSpace.isDungeon) {
      targetSpace.resetEncounter();
    } else {
      bossHpBarEl?.classList.add('hidden');
    }
    currentRoom = room;
    localPlayer.room = room;
    localPlayer.x = x !== null && x !== undefined ? x : targetSpace.spawnX;
    localPlayer.y = y !== null && y !== undefined ? y : targetSpace.spawnY;
    localPlayer.dir = dir || 'up';
    localPlayer.moving = false;
    localPlayer.fishing = null;

    renderer.snapCameraTo(targetSpace, localPlayer);
    network.sendMovement(localPlayer, true);
    sfx.playDoor();

    if (minimapTitleEl) {
      minimapTitleEl.textContent =
        room === 'outdoor'
          ? 'PETA KOTA ELDORIA'
          : targetSpace.isDungeon
            ? `DUNGEON: ${(targetSpace.shortName || targetSpace.name).toUpperCase()}`
            : `RUANG: ${targetSpace.name.toUpperCase()}`;
    }
    hudZoneEl.textContent = targetSpace.getZoneName(localPlayer.x, localPlayer.y);
    hudCoordsEl.textContent = `${Math.round(localPlayer.x)}, ${Math.round(localPlayer.y)}`;
    if (room !== 'outdoor') {
      quests.onEnterRoom(room);
    }
    if (label) {
      appendChatLog({ text: `⚡ Teleport ke ${label}.`, isSystem: true });
    }
  }

  // Trigger Synced Pixel Emote
  function triggerEmote(emoteId) {
    if (!localPlayer || isAnyModalOpen() || chatActive) return;
    localPlayer.emote = { id: emoteId, expiresAt: Date.now() + 3400 };
    sfx.playEmote();
    network.sendMovement(localPlayer, true);
  }

  document.querySelectorAll('.emote-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.emote;
      if (id) triggerEmote(id);
    });
  });

  // Trigger Indoor/Outdoor Station & Dungeon Interaction ([E])
  function interactWithObject(obj) {
    if (!obj || !localPlayer) return;
    if (obj.action === 'coffee') {
      speedBoostUntil = performance.now() + 60000;
      localPlayer.speedBoost = true;
      sfx.playCoffeeBuff();
      triggerEmote('coffee');
      renderer.addFloatingText(localPlayer.x, localPlayer.y - 68, '☕ Speed +25% (60 dtk)!', '#f5c84c');
      appendChatLog({
        text: 'Menikmati Espresso Kafe Kopi Senja! Kecepatan jalan meningkat +25% selama 60 detik.',
        isSystem: true,
      });
    } else if (obj.action === 'play_arcade') {
      pressedKeys.clear();
      sfx.playUiClick();
      arcadeGame.open();
    } else if (obj.action === 'leaderboard') {
      pressedKeys.clear();
      sfx.playUiClick();
      fishing.openLeaderboard();
    } else if (obj.action === 'open_bag') {
      pressedKeys.clear();
      sfx.playUiClick();
      fishing.openBag();
    } else if (obj.action === 'heal_shrine') {
      combat?.healFull(obj.label || 'Kristal Pemulihan');
    } else if (obj.action === 'dungeon_chest') {
      combat?.openDungeonChest(obj);
    } else if (obj.action === 'rest') {
      sfx.playCoffeeBuff();
      combat?.healFull('Apartemen Pelabuhan');
      triggerEmote('heart');
      const nowMs = performance.now();
      if (nowMs - lastRestBonusAt > 45000) {
        lastRestBonusAt = nowMs;
        quests.addXp(15);
        renderer.addFloatingText(localPlayer.x, localPlayer.y - 68, '❤️ Segar kembali! +15 XP', '#fb7185');
      } else {
        renderer.addFloatingText(localPlayer.x, localPlayer.y - 68, '❤️ Nyaman sekali!', '#fb7185');
      }
      appendChatLog({ text: 'Beristirahat sejenak di Apartemen Pelabuhan.', isSystem: true });
    }
  }

  chatHintEl.addEventListener('click', () => openChatInput());

  hudDoorBtn?.addEventListener('click', () => {
    if (transition.active || isAnyModalOpen() || fishing.isFishing()) return;
    if (nearestObject) {
      interactWithObject(nearestObject);
    } else if (nearestDoor) {
      startRoomTransition(nearestDoor);
    }
  });

  hudFishBtn?.addEventListener('click', () => {
    if (fishSpot && !fishing.isFishing() && !isAnyModalOpen() && !transition.active) {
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
    onSelfUpdated: (selfUpdate) => {
      if (!localPlayer || !selfUpdate) return;
      if (selfUpdate.role && selfUpdate.role !== localPlayer.role) {
        localPlayer.role = selfUpdate.role;
        if (auth.user) auth.user.role = selfUpdate.role;
        syncAdminHudVisibility();
      }
      localPlayer.muted = Boolean(selfUpdate.muted);
    },
    onWorldEnvUpdate: (serverEnv) => applyServerWorldEnv(serverEnv),
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
    onAnnouncement: (text) => appendChatLog({ text, isAnnouncement: true }),
    onAdminBroadcast: (msg) => {
      sfx.playLevelUp();
      adminUI?.showBroadcastBanner(msg.nickname, msg.text);
      appendChatLog({
        text: `👑 [PENGUMUMAN ADMIN — ${msg.nickname}]: ${msg.text}`,
        isAnnouncement: true,
      });
    },
    onAdminDirective: (dir) => {
      if (!localPlayer || !dir) return;
      if (dir.type === 'teleport') {
        applyDirectTeleport({
          room: dir.room || 'outdoor',
          x: dir.x,
          y: dir.y,
          dir: 'down',
        });
        appendChatLog({
          text: `⚡ Admin ${dir.by || ''} memindahkan Anda ke lokasi mereka.`,
          isAnnouncement: true,
        });
      } else if (dir.type === 'grant') {
        const coins = Number(dir.coins || 0);
        const xp = Number(dir.xp || 0);
        if (coins > 0) fishing.addCoins(coins);
        if (xp > 0) quests.addXp(xp);
        sfx.playQuestClaim();
        const parts = [];
        if (coins > 0) parts.push(`+${coins} Koin`);
        if (xp > 0) parts.push(`+${xp} XP`);
        if (parts.length > 0) {
          renderer.addFloatingText(localPlayer.x, localPlayer.y - 72, `🎁 ${parts.join(' & ')}!`, '#f5c84c');
          appendChatLog({
            text: `🎁 Admin ${dir.by || ''} memberi Anda hadiah ${parts.join(' & ')}!`,
            isAnnouncement: true,
          });
        }
        flushAccountSave();
      } else if (dir.type === 'mute_status') {
        localPlayer.muted = Boolean(dir.muted);
        appendChatLog({
          text: localPlayer.muted
            ? `🔇 Chat Anda dibisukan (mute) oleh Admin ${dir.by || ''}.`
            : `🔊 Chat Anda telah diaktifkan kembali oleh Admin ${dir.by || ''}.`,
          isAnnouncement: true,
        });
      } else if (dir.type === 'muted_reject') {
        appendChatLog({
          text: `🔇 ${dir.message || 'Anda sedang di-mute oleh Admin dan tidak dapat mengirim chat.'}`,
          isSystem: true,
        });
      } else if (dir.type === 'role_changed') {
        localPlayer.role = dir.role === 'admin' ? 'admin' : 'player';
        if (auth.user) auth.user.role = localPlayer.role;
        syncAdminHudVisibility();
        appendChatLog({
          text:
            localPlayer.role === 'admin'
              ? `👑 Anda dipromosikan menjadi ADMIN oleh ${dir.by || 'Admin'}! Tekan [P] untuk membuka Panel Admin.`
              : `Role akun Anda diubah menjadi Player oleh ${dir.by || 'Admin'}.`,
          isAnnouncement: true,
        });
        if (localPlayer.role !== 'admin') {
          adminUI?.closeAdmin?.();
        }
      }
    },
    onKicked: (reason) => {
      handleForcedKickReturn(reason);
    },
    onChatMessage: (msg) =>
      appendChatLog({
        nickname: msg.nickname,
        role: msg.role || 'player',
        color: msg.color,
        text: msg.text,
      }),
    onLocalSpeech: (text, expiresAt) => {
      if (localPlayer) {
        localPlayer.speechBubble = { text, createdAt: performance.now(), expiresAt };
      }
    },
  });

  // Online Players Roster ([O]) & Authoritative Admin Control Panel ([P])
  adminUI = new OnlineAndAdminUI({
    auth,
    network,
    sfx,
    getLocalPlayer: () => localPlayer,
    getCurrentRoom: () => currentRoom,
    isAdmin: () => localPlayer?.role === 'admin' || auth.isAdmin(),
    onTeleportSelf: (dest) => applyDirectTeleport(dest),
    onSystemMessage: (text) => appendChatLog({ text, isSystem: true }),
  });

  hudOnlineEl?.addEventListener('click', () => {
    if (!localPlayer || fishing.isFishing()) return;
    pressedKeys.clear();
    sfx.playUiClick();
    adminUI.toggleOnline();
  });

  hudOnlineBtn?.addEventListener('click', () => {
    if (!localPlayer || fishing.isFishing()) return;
    pressedKeys.clear();
    sfx.playUiClick();
    adminUI.toggleOnline();
  });

  hudAdminBtn?.addEventListener('click', () => {
    if (!localPlayer || fishing.isFishing()) return;
    pressedKeys.clear();
    sfx.playUiClick();
    adminUI.toggleAdmin();
  });

  // Render Color Swatches across Register, Guest, and Resume pickers
  function renderSwatchesInto(container) {
    if (!container) return;
    container.innerHTML = '';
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
        sfx.playUiClick();
        renderColorSwatches();
      });

      container.appendChild(btn);
    });
  }

  function renderColorSwatches() {
    renderSwatchesInto(colorPickerEl);
    renderSwatchesInto(regColorPickerEl);
    renderSwatchesInto(resumeColorPickerEl);
  }
  renderColorSwatches();

  // Auth Tab Switching (Masuk / Buat Akun / Main Tamu)
  function setActiveAuthTab(tabName) {
    const isLogin = tabName === 'login';
    const isReg = tabName === 'register';
    const isGuest = tabName === 'guest';

    tabLoginBtn?.classList.toggle('active', isLogin);
    tabRegisterBtn?.classList.toggle('active', isReg);
    tabGuestBtn?.classList.toggle('active', isGuest);
    tabLoginBtn?.setAttribute('aria-selected', String(isLogin));
    tabRegisterBtn?.setAttribute('aria-selected', String(isReg));
    tabGuestBtn?.setAttribute('aria-selected', String(isGuest));

    loginForm?.classList.toggle('hidden', !isLogin);
    registerForm?.classList.toggle('hidden', !isReg);
    joinForm?.classList.toggle('hidden', !isGuest);

    if (loginErrorEl) loginErrorEl.textContent = '';
    if (regErrorEl) regErrorEl.textContent = '';
    if (joinErrorEl) joinErrorEl.textContent = '';

    if (isLogin) loginUsernameInput?.focus();
    else if (isReg) regUsernameInput?.focus();
    else nicknameInput?.focus();
  }

  tabLoginBtn?.addEventListener('click', () => {
    sfx.playUiClick();
    setActiveAuthTab('login');
  });
  tabRegisterBtn?.addEventListener('click', () => {
    sfx.playUiClick();
    setActiveAuthTab('register');
  });
  tabGuestBtn?.addEventListener('click', () => {
    sfx.playUiClick();
    setActiveAuthTab('guest');
  });

  function showResumePanel(user) {
    if (!user) {
      authResumePanel?.classList.add('hidden');
      authTabsPanel?.classList.remove('hidden');
      return;
    }
    selectedColor = user.color || selectedColor;
    renderColorSwatches();
    const lv = user.save?.quests?.level || 1;
    const coins = user.save?.fishing?.coins || 0;
    const caught = user.save?.fishing?.totalCaught || 0;
    if (resumeUsernameTag) {
      resumeUsernameTag.textContent =
        user.role === 'admin' ? `@${user.username} • 👑 ADMIN` : `@${user.username}`;
    }
    if (resumeWelcomeTitle) resumeWelcomeTitle.textContent = `Selamat datang kembali, ${user.nickname}!`;
    if (resumeStatsLine) resumeStatsLine.textContent = `Lv.${lv} • ${coins} Koin • ${caught} Ikan Tertangkap`;
    if (resumeErrorEl) resumeErrorEl.textContent = '';
    authTabsPanel?.classList.add('hidden');
    authResumePanel?.classList.remove('hidden');
  }

  // Room Transition Helper
  function startRoomTransition(door) {
    if (!door || !localPlayer || transition.active) return;
    pressedKeys.clear();
    fishing.cancel(true);
    closeAllModals();
    sfx.playDoor();
    transition.active = true;
    transition.phase = 'out';
    transition.alpha = 0;
    transition.pendingDoor = door;
  }

  function applyRoomSwap(door) {
    const targetRoom = door.targetRoom || 'outdoor';
    const targetSpace = getSpace(targetRoom);
    if (targetSpace.isDungeon) {
      targetSpace.resetEncounter();
    } else {
      bossHpBarEl?.classList.add('hidden');
    }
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
        targetRoom === 'outdoor'
          ? 'PETA KOTA ELDORIA'
          : targetSpace.isDungeon
            ? `DUNGEON: ${(targetSpace.shortName || targetSpace.name).toUpperCase()}`
            : `RUANG: ${targetSpace.name.toUpperCase()}`;
    }

    hudZoneEl.textContent = targetSpace.getZoneName(localPlayer.x, localPlayer.y);
    hudCoordsEl.textContent = `${Math.round(localPlayer.x)}, ${Math.round(localPlayer.y)}`;
    quests.onEnterRoom(targetRoom);
    appendChatLog({
      text:
        targetRoom === 'outdoor'
          ? 'Keluar kembali ke jalan raya Kota Eldoria.'
          : targetSpace.isDungeon
            ? `⚔️ Memasuki Dungeon ${targetSpace.name}! Kalahkan Boss untuk membuka Peti Harta Karun!`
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

  // Unified World Entry for Authenticated Account OR Guest
  async function enterWorld({ nickname, color, accountUser = null }) {
    // Hydrate isolated per-account or guest RPG progress BEFORE entering
    if (accountUser) {
      fishing.setAccountScope(accountUser.username, accountUser.save?.fishing || null);
      quests.setAccountScope(accountUser.username, accountUser.save?.quests || null);
      arcadeGame.setAccountScope(
        accountUser.username,
        typeof accountUser.save?.arcadeHighScore === 'number' ? accountUser.save.arcadeHighScore : null
      );
      combat.setAccountState(accountUser.save?.combat || null);
    } else {
      fishing.setAccountScope(null, null);
      quests.setAccountScope(null, null);
      arcadeGame.setAccountScope(null, null);
      combat.setAccountState(null);
    }

    const selfData = await network.joinGame({
      nickname,
      color,
      token: accountUser ? auth.getToken() : null,
    });

    currentRoom = selfData.room || 'outdoor';
    const verifiedRole = selfData.role === 'admin' ? 'admin' : 'player';
    if (accountUser) accountUser.role = verifiedRole;

    localPlayer = {
      id: selfData.id,
      nickname: selfData.nickname,
      username: selfData.username || accountUser?.username || null,
      role: verifiedRole,
      muted: Boolean(selfData.muted),
      color: selfData.color,
      room: currentRoom,
      x: selfData.x,
      y: selfData.y,
      dir: selfData.dir || 'up',
      moving: false,
      fishing: null,
      emote: null,
      speedBoost: false,
      equippedItem: combat.equippedItem,
      element: combat.activeElement,
      swingProgress: 0,
      animTime: 0,
      speechBubble: null,
    };

    combat.syncLocalPlayerHand();
    hudNameEl.textContent = localPlayer.nickname;
    if (hudAccountTagEl) {
      hudAccountTagEl.textContent = accountUser ? `@${accountUser.username}` : 'Tamu';
    }
    if (hudLogoutBtn) {
      hudLogoutBtn.textContent = accountUser ? 'Keluar' : 'Ganti';
    }
    syncAdminHudVisibility();
    drawHudAvatar(localPlayer.color);
    updateOnlineCounter();
    setProfilePanelOpen(false);
    bossHpBarEl?.classList.add('hidden');
    syncHotbarUI();
    renderer.snapCameraTo(getSpace(currentRoom), localPlayer);
    sfx.playQuestClaim();

    if (minimapTitleEl) minimapTitleEl.textContent = 'PETA KOTA ELDORIA';
    joinScreen.classList.add('hidden');
    hudEl.classList.remove('hidden');
    document.activeElement?.blur?.();
    gameCanvas.focus();

    chatLogEl.innerHTML = '';
    appendChatLog({
      text: accountUser
        ? `Selamat datang, ${localPlayer.nickname} (@${accountUser.username})! Tekan [Tab] untuk Profil, [Shift] Dash, [1-3] Starter Pack, [4-7] Elemen.`
        : `Selamat datang, ${localPlayer.nickname} (Mode Tamu)! Tekan [Tab] Profil, [Shift] Dash, [1-3] Joran/Pickaxe/Pedang, [4-7] Elemen.`,
      isSystem: true,
    });
    if (localPlayer.role === 'admin') {
      appendChatLog({
        text: '👑 Mode ADMIN aktif! Tekan [P] untuk Panel Admin (termasuk teleport ke Tambang & 3 Dungeon), dan [O] untuk pemain online.',
        isAnnouncement: true,
      });
    }

    if (accountUser) {
      scheduleAccountSave();
    }
  }

  function resetJoinButtons() {
    if (loginBtn) {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Masuk & Main';
    }
    if (regBtn) {
      regBtn.disabled = false;
      regBtn.textContent = 'Buat Akun & Masuk';
    }
    if (joinBtn) {
      joinBtn.disabled = false;
      joinBtn.textContent = 'Masuk sebagai Tamu';
    }
    if (resumePlayBtn) {
      resumePlayBtn.disabled = false;
      resumePlayBtn.textContent = 'Lanjutkan Bermain';
    }
  }

  function handleForcedKickReturn(reason) {
    pressedKeys.clear();
    fishing.cancel(true);
    closeAllModals();
    closeChatInput(false);
    setProfilePanelOpen(false);
    bossHpBarEl?.classList.add('hidden');

    localPlayer = null;
    currentRoom = 'outdoor';
    speedBoostUntil = 0;
    syncAdminHudVisibility();

    hudEl.classList.add('hidden');
    joinScreen.classList.remove('hidden');
    showResumePanel(null);
    setActiveAuthTab('login');
    resetJoinButtons();

    const msg = reason || 'Anda dikeluarkan dari Kota Eldoria oleh Admin.';
    if (loginErrorEl) loginErrorEl.textContent = `⚠️ ${msg}`;
    if (joinErrorEl) joinErrorEl.textContent = `⚠️ ${msg}`;
  }

  // Unified Clean Logout / Switch Account Flow
  async function handleLogoutAndReturnToMenu() {
    if (auth.user && localPlayer) {
      await flushAccountSave();
    }
    pressedKeys.clear();
    fishing.cancel(true);
    closeAllModals();
    closeChatInput(false);
    setProfilePanelOpen(false);
    bossHpBarEl?.classList.add('hidden');
    await network.leaveGame();
    await auth.logout();

    localPlayer = null;
    currentRoom = 'outdoor';
    speedBoostUntil = 0;
    syncAdminHudVisibility();

    hudEl.classList.add('hidden');
    joinScreen.classList.remove('hidden');
    showResumePanel(null);
    setActiveAuthTab('login');
    resetJoinButtons();
  }

  hudLogoutBtn?.addEventListener('click', () => {
    sfx.playUiClick();
    handleLogoutAndReturnToMenu();
  });

  resumeLogoutBtn?.addEventListener('click', async () => {
    sfx.playUiClick();
    await auth.logout();
    showResumePanel(null);
    setActiveAuthTab('login');
  });

  resumePlayBtn?.addEventListener('click', async () => {
    if (!auth.user) return;
    resumeErrorEl.textContent = '';
    resumePlayBtn.disabled = true;
    resumePlayBtn.textContent = 'Memasuki Kota...';
    try {
      await enterWorld({
        nickname: auth.user.nickname,
        color: selectedColor || auth.user.color,
        accountUser: auth.user,
      });
    } catch (err) {
      resumeErrorEl.textContent = err?.message || 'Gagal masuk ke kota.';
      resumePlayBtn.disabled = false;
      resumePlayBtn.textContent = 'Lanjutkan Bermain';
    }
  });

  // Tab 1: Login Form Submit
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = loginUsernameInput.value.trim();
    const password = loginPasswordInput.value;
    if (!username || !password) {
      loginErrorEl.textContent = 'Isi username dan password terlebih dahulu.';
      return;
    }

    loginErrorEl.textContent = '';
    loginBtn.disabled = true;
    loginBtn.textContent = 'Memeriksa Akun...';

    try {
      const user = await auth.login({ username, password });
      selectedColor = user.color || selectedColor;
      renderColorSwatches();
      loginBtn.textContent = 'Memasuki Kota...';
      await enterWorld({ nickname: user.nickname, color: user.color, accountUser: user });
      loginPasswordInput.value = '';
    } catch (err) {
      loginErrorEl.textContent = err?.message || 'Username atau password salah.';
      loginBtn.disabled = false;
      loginBtn.textContent = 'Masuk & Main';
    }
  });

  // Tab 2: Register Account Form Submit
  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = regUsernameInput.value.trim();
    const nickname = regNicknameInput.value.trim() || username;
    const password = regPasswordInput.value;
    const confirm = regConfirmInput.value;

    if (password !== confirm) {
      regErrorEl.textContent = 'Konfirmasi password tidak cocok.';
      regConfirmInput.focus();
      return;
    }

    regErrorEl.textContent = '';
    regBtn.disabled = true;
    regBtn.textContent = 'Membuat Akun...';

    try {
      const user = await auth.register({
        username,
        password,
        nickname,
        color: selectedColor,
      });
      regBtn.textContent = 'Memasuki Kota...';
      await enterWorld({ nickname: user.nickname, color: user.color, accountUser: user });
      regPasswordInput.value = '';
      regConfirmInput.value = '';
    } catch (err) {
      regErrorEl.textContent = err?.message || 'Gagal membuat akun.';
      regBtn.disabled = false;
      regBtn.textContent = 'Buat Akun & Masuk';
    }
  });

  // Tab 3: Guest Form Submit
  joinForm?.addEventListener('submit', async (e) => {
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
      await enterWorld({ nickname, color: selectedColor, accountUser: null });
    } catch (err) {
      joinErrorEl.textContent = err?.message || 'Tidak bisa terhubung ke server. Coba klik lagi.';
      joinBtn.disabled = false;
      joinBtn.textContent = 'Masuk sebagai Tamu';
    }
  });

  // Connect Socket.io, fetch catalog, and check active session in background
  network.connect();
  fetch('./api/config')
    .then((resp) => (resp.ok ? resp.json() : null))
    .then((cfg) => {
      if (!cfg) return;
      if (Array.isArray(cfg.colors) && cfg.colors.length > 0) {
        colors = cfg.colors;
        if (!colors.some((c) => c.hex === selectedColor)) selectedColor = colors[0].hex;
        renderColorSwatches();
      }
      if (Array.isArray(cfg.npcs) && cfg.npcs.length > 0 && npcManager.npcs.length === 0) {
        npcManager.loadFromData(cfg.npcs);
      }
      fishing.setCatalog({
        rods: cfg.rods,
        baits: cfg.baits,
        fishCatalog: cfg.fishCatalog,
      });
      if (cfg.worldEnv && cfg.worldEnv.version > 0) {
        applyServerWorldEnv(cfg.worldEnv);
      }
    })
    .catch((err) => {
      console.warn('[Init] Menggunakan konfigurasi default:', err);
    });

  auth.checkSession().then((existingUser) => {
    if (existingUser && !localPlayer) {
      showResumePanel(existingUser);
    }
  });

  // Quick Chat Helpers (auto-fades to low opacity when idle, brightens when active/hovered)
  function openChatInput() {
    if (!localPlayer || isAnyModalOpen()) return;
    chatActive = true;
    pressedKeys.clear();
    if (chatIdleTimer) {
      window.clearTimeout(chatIdleTimer);
      chatIdleTimer = null;
    }
    chatContainerEl?.classList.remove('chat-idle');
    chatContainerEl?.classList.add('chat-active');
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
      sfx.playUiClick();
    }
    chatActive = false;
    chatInput.value = '';
    chatInput.blur();
    chatInputWrap.classList.add('hidden');
    chatHintEl.classList.remove('hidden');
    chatContainerEl?.classList.remove('chat-active');
    scheduleChatIdleFade();
    gameCanvas.focus();
  }

  function triggerPrimaryInteract() {
    if (!localPlayer || transition.active || isAnyModalOpen() || fishing.isFishing()) return;
    if (nearestNpc) {
      pressedKeys.clear();
      localPlayer.moving = false;
      network.sendMovement(localPlayer, true);
      npcManager.setTalkingNpc(nearestNpc.id, localPlayer);
      quests.onTalkNpc(nearestNpc.id);
      sfx.playUiClick();
      hudEl.classList.add('dialog-open');
      dialogUI.open(nearestNpc);
      return;
    }
    if (nearestObject) {
      interactWithObject(nearestObject);
      return;
    }
    if (nearestDoor) {
      startRoomTransition(nearestDoor);
    }
  }

  // Mobile / Touch Controls Binding
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const code = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      pressedKeys.add(code);
    };
    const release = (e) => {
      e.preventDefault();
      pressedKeys.delete(code);
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  });

  document.getElementById('touch-btn-e')?.addEventListener('click', () => triggerPrimaryInteract());
  document.getElementById('touch-btn-f')?.addEventListener('click', () => {
    if (fishing.isFishing()) fishing.attemptReel();
    else if (currentRoom === 'outdoor' && fishSpot) fishing.startFishing(fishSpot);
    else triggerHandAction();
  });
  document.getElementById('touch-btn-i')?.addEventListener('click', () => fishing.toggleBag());
  document.getElementById('touch-btn-chat')?.addEventListener('click', () => openChatInput());

  // Global Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (!localPlayer || transition.active) return;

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

    if (arcadeGame.isOpen) return;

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

    if (
      fishing.isBagOpen ||
      fishing.isLeaderboardOpen ||
      quests.isModalOpen ||
      adminUI?.isOnlineOpen ||
      adminUI?.isAdminOpen
    ) {
      const tag = document.activeElement?.tagName;
      const typingInField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        e.preventDefault();
        closeAllModals();
        return;
      }
      if (typingInField) return;

      if ((e.key === 'i' || e.key === 'I') && fishing.isBagOpen) {
        e.preventDefault();
        fishing.closeBag();
        return;
      }
      if ((e.key === 'q' || e.key === 'Q') && quests.isModalOpen) {
        e.preventDefault();
        quests.closeModal();
        return;
      }
      if ((e.key === 'l' || e.key === 'L') && fishing.isLeaderboardOpen) {
        e.preventDefault();
        fishing.closeLeaderboard();
        return;
      }
      if ((e.key === 'o' || e.key === 'O') && adminUI?.isOnlineOpen) {
        e.preventDefault();
        adminUI.closeOnline();
        return;
      }
      if ((e.key === 'p' || e.key === 'P') && adminUI?.isAdminOpen) {
        e.preventDefault();
        adminUI.closeAdmin();
        return;
      }
      return;
    }

    // [Tab] Toggle Hidden Profile HUD Panel
    if (e.key === 'Tab') {
      e.preventDefault();
      sfx.playUiClick();
      setProfilePanelOpen(!profilePanelOpen);
      return;
    }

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

    if (e.key === 'Enter') {
      e.preventDefault();
      openChatInput();
      return;
    }

    // [Shift] Dash — Pops 3 tall air rings along the path (74, 56, 40px radius)
    if (e.key === 'Shift') {
      e.preventDefault();
      if (!e.repeat) {
        const { ix, iy } = getMoveInputVector();
        combat.triggerDash(ix, iy);
      }
      return;
    }

    // [Space] Use Equipped Hand Item (Pickaxe Mine / Elemental Attack / Rod Reel)
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      triggerHandAction();
      return;
    }

    // [R] Elemental Burst AoE Skill
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      combat.triggerElementalBurst();
      return;
    }

    if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      pressedKeys.clear();
      sfx.playUiClick();
      fishing.toggleBag();
      return;
    }

    if (e.key === 'q' || e.key === 'Q') {
      e.preventDefault();
      pressedKeys.clear();
      sfx.playUiClick();
      quests.toggleModal();
      return;
    }

    if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      pressedKeys.clear();
      sfx.playUiClick();
      fishing.toggleLeaderboard();
      return;
    }

    if (e.key === 'o' || e.key === 'O') {
      e.preventDefault();
      pressedKeys.clear();
      sfx.playUiClick();
      adminUI?.toggleOnline();
      return;
    }

    if ((e.key === 'p' || e.key === 'P') && (localPlayer?.role === 'admin' || auth.isAdmin())) {
      e.preventDefault();
      pressedKeys.clear();
      sfx.playUiClick();
      adminUI?.toggleAdmin();
      return;
    }

    if (e.key === 'f' || e.key === 'F') {
      if (currentRoom === 'outdoor' && fishSpot) {
        e.preventDefault();
        pressedKeys.clear();
        combat.equipItem('rod');
        fishing.startFishing(fishSpot);
      }
      return;
    }

    if (e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      triggerPrimaryInteract();
      return;
    }

    // Starter Pack Hand Items ([1] Joran, [2] Pickaxe, [3] Pedang Elemen)
    if (e.key === '1') {
      e.preventDefault();
      combat.equipItem('rod');
      return;
    }
    if (e.key === '2') {
      e.preventDefault();
      combat.equipItem('pickaxe');
      return;
    }
    if (e.key === '3') {
      e.preventDefault();
      combat.equipItem('blade');
      return;
    }

    // Elemental Powers ([4] Api, [5] Es, [6] Petir, [7] Angin)
    if (e.key === '4') {
      e.preventDefault();
      combat.selectElement('fire');
      return;
    }
    if (e.key === '5') {
      e.preventDefault();
      combat.selectElement('ice');
      return;
    }
    if (e.key === '6') {
      e.preventDefault();
      combat.selectElement('lightning');
      return;
    }
    if (e.key === '7') {
      e.preventDefault();
      combat.selectElement('wind');
      return;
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

  window.addEventListener('keyup', (e) => pressedKeys.delete(e.code));
  window.addEventListener('blur', () => pressedKeys.clear());
  window.addEventListener('resize', () => renderer.resize());

  function findNearestTarget(list, player) {
    if (!player || !Array.isArray(list)) return null;
    let best = null;
    let bestDist = Infinity;
    for (const item of list) {
      const dist = Math.hypot(player.x - item.x, player.y - item.y);
      if (dist <= (item.radius || 64) && dist < bestDist) {
        best = item;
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
    if (localPlayer.emote && Date.now() >= localPlayer.emote.expiresAt) {
      localPlayer.emote = null;
      network.sendMovement(localPlayer, true);
    }

    localPlayer.speedBoost = now < speedBoostUntil;

    if (isAnyModalOpen() || chatActive || fishing.isFishing() || transition.active) {
      if (localPlayer.moving) {
        localPlayer.moving = false;
        network.sendMovement(localPlayer, true);
      }
      return;
    }

    if (combat && combat.dashActiveTimer > 0) {
      localPlayer.moving = true;
      localPlayer.animTime += dt * 1.8;
      network.sendMovement(localPlayer, false);
      return;
    }

    let { ix, iy } = getMoveInputVector();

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

      const speed = localPlayer.speedBoost ? BASE_PLAYER_SPEED * 1.25 : BASE_PLAYER_SPEED;
      const nextX = localPlayer.x + ix * speed * dt;
      const nextY = localPlayer.y + iy * speed * dt;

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
    const sprites = atlas.getPlayerSprites(selectedColor);
    const dirs = ['down', 'right', 'up', 'left'];
    const dir = dirs[Math.floor(t / 1.8) % dirs.length];
    const walkCycle = Math.floor(t * 6) % 4;
    const frame = walkCycle === 0 ? 1 : walkCycle === 2 ? 2 : 0;
    const img = sprites[dir][frame];

    if (!authTabsPanel.classList.contains('hidden')) {
      previewCtx.imageSmoothingEnabled = false;
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      previewCtx.drawImage(img, 12, 4, 72, 90);
    }

    if (!authResumePanel.classList.contains('hidden')) {
      resumePreviewCtx.imageSmoothingEnabled = false;
      resumePreviewCtx.clearRect(0, 0, resumePreviewCanvas.width, resumePreviewCanvas.height);
      resumePreviewCtx.drawImage(img, 12, 4, 72, 90);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    elapsed += dt;

    const activeSpace = getSpace(currentRoom);

    updateEnvironment(dt);
    updateTransition(dt);
    updateLocalPlayer(dt, now, activeSpace);
    combat.update(dt, now);
    fishing.update(dt);
    network.updateRemotePlayers(dt);
    npcManager.update(dt, localPlayer, currentRoom);

    // Update polite urban traffic in outdoor city
    const outdoorActors = [
      ...npcManager.getNpcsInRoom('outdoor'),
      ...network.getRemotePlayersInRoom('outdoor'),
      ...(localPlayer && currentRoom === 'outdoor' ? [localPlayer] : []),
    ];
    outdoorWorld.updateTraffic(dt, outdoorActors);

    renderer.updateCamera(activeSpace, localPlayer, dt, elapsed);
    renderer.updateParticles(dt, currentRoom === 'outdoor' && envState.isRaining);

    nearestNpc = localPlayer ? npcManager.findNearestInteractable(localPlayer, currentRoom) : null;
    nearestObject = localPlayer ? findNearestTarget(activeSpace.interactables, localPlayer) : null;
    nearestDoor = localPlayer ? findNearestTarget(activeSpace.doors, localPlayer) : null;
    fishSpot =
      localPlayer && currentRoom === 'outdoor'
        ? outdoorWorld.findFishableWater(localPlayer.x, localPlayer.y)
        : null;

    // Update Top-Center Dungeon Boss HP Gauge
    const activeBoss = localPlayer ? combat.getActiveBoss() : null;
    if (bossHpBarEl) {
      if (activeBoss) {
        bossHpBarEl.classList.remove('hidden');
        if (bossHpNameEl) bossHpNameEl.textContent = `👑 ${activeBoss.name}`;
        if (bossHpTextEl) bossHpTextEl.textContent = `${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp}`;
        if (bossHpFillEl) {
          const pct = Math.max(0, Math.min(100, (activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100));
          bossHpFillEl.style.width = `${pct}%`;
        }
      } else {
        bossHpBarEl.classList.add('hidden');
      }
    }

    // Update contextual bottom-center action buttons
    if (hudDoorBtn) {
      if (!nearestNpc && !isAnyModalOpen() && !fishing.isFishing() && !transition.active) {
        if (nearestObject) {
          hudDoorBtn.classList.remove('hidden');
          hudDoorBtn.textContent = `${nearestObject.label} [E]`;
        } else if (nearestDoor) {
          hudDoorBtn.classList.remove('hidden');
          hudDoorBtn.textContent = `${nearestDoor.label} [E]`;
        } else {
          hudDoorBtn.classList.add('hidden');
        }
      } else {
        hudDoorBtn.classList.add('hidden');
      }
    }
    fishing.setFishButtonAvailable(
      !isAnyModalOpen() && !transition.active && !nearestNpc ? fishSpot : null
    );

    renderer.render({
      activeSpace,
      localPlayer,
      remotePlayers: network.getRemotePlayersInRoom(currentRoom),
      npcs: npcManager.getNpcsInRoom(currentRoom),
      nearestNpc,
      nearestDoor,
      nearestObject,
      fishSpot,
      isFishing: fishing.isFishing(),
      dialogOpen: dialogUI.isOpen,
      envState,
      fadeAlpha: transition.alpha,
      elapsed,
      now,
    });

    renderJoinCharacterPreview(elapsed);

    hudTick += dt;
    if (hudTick >= 0.2) {
      hudTick = 0;
      if (hudTimeTextEl) hudTimeTextEl.textContent = envState.timeLabel;
      if (localPlayer) {
        hudCoordsEl.textContent = `${Math.round(localPlayer.x)}, ${Math.round(localPlayer.y)}`;
        hudZoneEl.textContent = activeSpace.getZoneName(localPlayer.x, localPlayer.y);
        syncHotbarUI();
        if (hudBuffEl) {
          const boostSec = Math.ceil((speedBoostUntil - now) / 1000);
          if (boostSec > 0) {
            hudBuffEl.textContent = `☕ Speed +25% (${boostSec}d)`;
            hudBuffEl.classList.remove('hidden');
          } else {
            hudBuffEl.classList.add('hidden');
          }
        }
      }
    }

    requestAnimationFrame(frame);
  }

  loginUsernameInput?.focus();
  requestAnimationFrame(frame);
}

initGame();
