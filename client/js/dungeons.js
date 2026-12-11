/**
 * 3 Enterable Procedural Pixel-Art Dungeons + 4-Element Combat + Pickaxe Ore Mining
 * for Kota Eldoria v3.0:
 *  1. Gua Kristal Goblin (dungeon_crystal, Lv.1+) — Boss: Raja Slime Aether
 *  2. Ruang Bawah Tanah Bara (dungeon_ember, Lv.2+) — Boss: Penjaga Api Eldoria
 *  3. Kuil Badai Kuno (dungeon_storm, Lv.3+) — Boss: Naga Badai Pixel
 */

import { TILE_SIZE } from './pixelEngine.js';

export const STARTER_ITEMS = [
  { id: 'rod', slot: 1, name: 'Joran Pancing', shortName: 'Joran', icon: '🎣', hint: 'Memancing di dermaga [F]' },
  { id: 'pickaxe', slot: 2, name: 'Pickaxe Tambang', shortName: 'Pickaxe', icon: '⛏️', hint: 'Tambang kristal & pukul musuh [Space]' },
  { id: 'blade', slot: 3, name: 'Pedang Elemen', shortName: 'Elemen', icon: '⚔️', hint: 'Serangan elemen [Space] / Burst [R]' },
];

export const ELEMENTS = {
  fire: {
    id: 'fire',
    key: '4',
    name: 'Api',
    icon: '🔥',
    color: '#ff6b35',
    glow: '#fde047',
    dmgMult: 1.22,
    range: 88,
    knockback: 42,
    desc: 'Damage tinggi + membakar musuh (Burn DoT 3 dtk)',
  },
  ice: {
    id: 'ice',
    key: '5',
    name: 'Es',
    icon: '❄️',
    color: '#38bdf8',
    glow: '#e0faff',
    dmgMult: 1.02,
    range: 92,
    knockback: 34,
    desc: 'Membekukan & memperlambat musuh 60% selama 2.8 dtk',
  },
  lightning: {
    id: 'lightning',
    key: '6',
    name: 'Petir',
    icon: '⚡',
    color: '#fde047',
    glow: '#93c5fd',
    dmgMult: 1.08,
    range: 94,
    knockback: 30,
    desc: 'Menyambar berantai (Chain Lightning) ke 2 musuh terdekat!',
  },
  wind: {
    id: 'wind',
    key: '7',
    name: 'Angin',
    icon: '🌪️',
    color: '#4ade80',
    glow: '#d1fae5',
    dmgMult: 0.98,
    range: 112,
    knockback: 115,
    desc: 'Jangkauan tebasan luas + dorongan angin besar (Knockback)',
  },
};

export const ELEMENT_LIST = [ELEMENTS.fire, ELEMENTS.ice, ELEMENTS.lightning, ELEMENTS.wind];

const D_COLS = 26;
const D_ROWS = 18;
const D_W = D_COLS * TILE_SIZE; // 1248 px
const D_H = D_ROWS * TILE_SIZE; // 864 px

function buildDungeonSpace(atlas, cfg) {
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = D_W;
  floorCanvas.height = D_H;
  const ctx = floorCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let ty = 0; ty < D_ROWS; ty += 1) {
    for (let tx = 0; tx < D_COLS; tx += 1) {
      const wx = tx * TILE_SIZE;
      const wy = ty * TILE_SIZE;
      const isExit = ty === D_ROWS - 1 && (tx === 12 || tx === 13);
      if (ty <= 1 || tx === 0 || tx === D_COLS - 1 || (ty === D_ROWS - 1 && !isExit)) {
        ctx.drawImage(cfg.wallTile, wx, wy);
      } else {
        ctx.drawImage(cfg.floorTile, wx, wy);
        if (isExit) {
          ctx.drawImage(atlas.tiles.exitMat, wx, wy);
        }
      }
    }
  }

  // Boss arena sacred rune circle in the north center
  ctx.save();
  ctx.strokeStyle = cfg.runeColor;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(D_W / 2, 5.4 * TILE_SIZE, 175, 92, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(D_W / 2, 5.4 * TILE_SIZE, 118, 58, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Entrance exit mat tiles
  ctx.drawImage(atlas.tiles.exitMat, 12 * TILE_SIZE, (D_ROWS - 2) * TILE_SIZE);
  ctx.drawImage(atlas.tiles.exitMat, 13 * TILE_SIZE, (D_ROWS - 2) * TILE_SIZE);

  const props = [];
  const colliders = [];

  // Tactical dungeon pillars & flickering braziers
  const pillarCoords = [
    [5, 5], [20, 5], [5, 11], [20, 11], [9, 9], [16, 9],
  ];
  for (const [tx, ty] of pillarCoords) {
    const x = tx * TILE_SIZE;
    const y = ty * TILE_SIZE - 24;
    props.push({ kind: 'prop', spriteKey: 'ruinPillar', x, y, w: 48, h: 72, footY: y + 66 });
    colliders.push({ x: x + 8, y: y + 34, w: 32, h: 30, tag: 'pillar' });
  }
  const torchCoords = [[3, 2], [9, 2], [16, 2], [22, 2], [10, 15], [15, 15]];
  for (const [tx, ty] of torchCoords) {
    const x = tx * TILE_SIZE + 6;
    const y = ty * TILE_SIZE;
    props.push({ kind: 'prop', spriteKey: 'dungeonTorch', x, y, w: 36, h: 48, footY: y + 42 });
  }

  // Entrance Healing Shrine
  {
    const sx = 8 * TILE_SIZE;
    const sy = 14 * TILE_SIZE;
    props.push({ kind: 'prop', spriteKey: 'healShrine', x: sx, y: sy, w: 48, h: 60, footY: sy + 54 });
    colliders.push({ x: sx + 10, y: sy + 30, w: 28, h: 24, tag: 'shrine' });
  }

  // Minimap base
  const minimapBase = document.createElement('canvas');
  minimapBase.width = 168;
  minimapBase.height = 168;
  const mctx = minimapBase.getContext('2d');
  mctx.fillStyle = '#0f141e';
  mctx.fillRect(0, 0, 168, 168);
  mctx.drawImage(floorCanvas, 0, 0, 168, 168);

  const doors = [
    {
      x: 13 * TILE_SIZE,
      y: (D_ROWS - 1.3) * TILE_SIZE,
      radius: 66,
      label: 'Keluar ke Kota Eldoria',
      targetRoom: 'outdoor',
      targetX: cfg.exitX,
      targetY: cfg.exitY,
      targetDir: 'down',
    },
  ];

  const interactables = [
    {
      id: `${cfg.id}_heal`,
      x: 8.5 * TILE_SIZE,
      y: 15.2 * TILE_SIZE,
      radius: 68,
      label: 'Pulihkan HP 100%',
      action: 'heal_shrine',
      color: '#34d399',
    },
  ];

  const oreNodes = cfg.ores.map((o, i) => ({
    id: `${cfg.id}_ore_${i}`,
    type: o.type,
    name: o.name,
    x: (o.tx + 0.5) * TILE_SIZE,
    y: (o.ty + 0.5) * TILE_SIZE,
    hp: o.maxHp,
    maxHp: o.maxHp,
    coins: o.coins,
    xp: o.xp,
    color: o.color,
    respawnAt: 0,
    hitFlash: 0,
  }));

  const state = {
    enemies: [],
    bossDefeated: false,
    chestOpened: false,
    chestPos: { x: D_W / 2, y: 3.4 * TILE_SIZE },
  };

  function spawnEncounter() {
    state.enemies = cfg.spawns.map((s, idx) => ({
      id: `${cfg.id}_mob_${idx}`,
      spriteId: s.spriteId,
      name: s.name,
      isBoss: Boolean(s.isBoss),
      x: s.tx * TILE_SIZE,
      y: s.ty * TILE_SIZE,
      homeX: s.tx * TILE_SIZE,
      homeY: s.ty * TILE_SIZE,
      hp: s.hp,
      maxHp: s.hp,
      atk: s.atk,
      speed: s.speed,
      radius: s.isBoss ? 32 : 20,
      xpReward: s.xp,
      coinReward: s.coins,
      hitFlash: 0,
      attackCd: 0.6 + Math.random() * 0.6,
      windup: 0,
      burnTimer: 0,
      burnTick: 0,
      freezeTimer: 0,
      vx: 0,
      vy: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2,
      alive: true,
    }));
    state.bossDefeated = false;
    state.chestOpened = false;
    // Remove stale chest interactable if re-spawning
    for (let i = interactables.length - 1; i >= 0; i -= 1) {
      if (interactables[i].action === 'dungeon_chest') {
        interactables.splice(i, 1);
      }
    }
  }

  spawnEncounter();

  function unlockChest() {
    if (state.bossDefeated) return;
    state.bossDefeated = true;
    interactables.push({
      id: `${cfg.id}_chest`,
      x: state.chestPos.x,
      y: state.chestPos.y + 18,
      radius: 74,
      label: `Buka Peti Harta ${cfg.shortName}`,
      action: 'dungeon_chest',
      dungeonId: cfg.id,
      rewardCoins: cfg.clearCoins,
      rewardXp: cfg.clearXp,
      color: '#f5c84c',
    });
  }

  function isBlocked(x, y, halfW = 13, halfH = 9) {
    const left = x - halfW;
    const right = x + halfW;
    const top = y - halfH;
    const bottom = y + halfH;

    if (left < TILE_SIZE || right > D_W - TILE_SIZE) return true;
    if (top < TILE_SIZE * 2 || bottom > D_H - TILE_SIZE + 8) {
      const inExit = x >= 11.7 * TILE_SIZE && x <= 14.3 * TILE_SIZE && bottom <= D_H - 4;
      if (!inExit) return true;
    }

    for (let i = 0; i < colliders.length; i += 1) {
      const c = colliders[i];
      if (left < c.x + c.w && right > c.x && top < c.y + c.h && bottom > c.y) {
        return true;
      }
    }
    return false;
  }

  return {
    id: cfg.id,
    name: cfg.name,
    shortName: cfg.shortName,
    recommendedLevel: cfg.recommendedLevel,
    isDungeon: true,
    width: D_W,
    height: D_H,
    tileSize: TILE_SIZE,
    bgColor: cfg.bgColor,
    floorCanvas,
    minimapBase,
    props,
    colliders,
    doors,
    interactables,
    oreNodes,
    dungeonState: state,
    spawnX: 13 * TILE_SIZE,
    spawnY: (D_ROWS - 2.6) * TILE_SIZE,
    isBlocked,
    resetEncounter: spawnEncounter,
    unlockChest,
    getZoneName: () => `${cfg.name} (Dungeon Lv.${cfg.recommendedLevel}+)`,
  };
}

export function createDungeons(atlas) {
  return {
    dungeon_crystal: buildDungeonSpace(atlas, {
      id: 'dungeon_crystal',
      name: 'Gua Kristal Goblin',
      shortName: 'Gua Kristal',
      recommendedLevel: 1,
      bgColor: '#101826',
      runeColor: '#38bdf8',
      floorTile: atlas.tiles.dungeonFloorCrystal,
      wallTile: atlas.tiles.dungeonWallCrystal,
      exitX: 74.5 * TILE_SIZE,
      exitY: 25.4 * TILE_SIZE,
      clearCoins: 140,
      clearXp: 120,
      ores: [
        { tx: 3, ty: 13, type: 'ore_crystal', name: 'Kristal Biru', maxHp: 3, coins: 34, xp: 26, color: '#38bdf8' },
        { tx: 22, ty: 13, type: 'ore_crystal', name: 'Kristal Biru', maxHp: 3, coins: 34, xp: 26, color: '#38bdf8' },
      ],
      spawns: [
        { spriteId: 'slime_crystal', name: 'Slime Kristal', tx: 8, ty: 11, hp: 58, atk: 8, speed: 66, xp: 22, coins: 16 },
        { spriteId: 'slime_crystal', name: 'Slime Kristal', tx: 18, ty: 11, hp: 58, atk: 8, speed: 66, xp: 22, coins: 16 },
        { spriteId: 'goblin_miner', name: 'Goblin Penambang', tx: 7, ty: 7, hp: 76, atk: 11, speed: 84, xp: 30, coins: 24 },
        { spriteId: 'goblin_miner', name: 'Goblin Penambang', tx: 19, ty: 7, hp: 76, atk: 11, speed: 84, xp: 30, coins: 24 },
        { spriteId: 'boss_slime', name: 'Raja Slime Aether', isBoss: true, tx: 13, ty: 5.3, hp: 230, atk: 16, speed: 74, xp: 95, coins: 85 },
      ],
    }),
    dungeon_ember: buildDungeonSpace(atlas, {
      id: 'dungeon_ember',
      name: 'Ruang Bawah Tanah Bara',
      shortName: 'Ruang Bara',
      recommendedLevel: 2,
      bgColor: '#1c1115',
      runeColor: '#f97316',
      floorTile: atlas.tiles.dungeonFloorEmber,
      wallTile: atlas.tiles.dungeonWallEmber,
      exitX: 62.5 * TILE_SIZE,
      exitY: 72.4 * TILE_SIZE,
      clearCoins: 240,
      clearXp: 210,
      ores: [
        { tx: 3, ty: 13, type: 'ore_gold', name: 'Bijih Emas', maxHp: 4, coins: 55, xp: 40, color: '#f5c84c' },
        { tx: 22, ty: 13, type: 'ore_gold', name: 'Bijih Emas', maxHp: 4, coins: 55, xp: 40, color: '#f5c84c' },
      ],
      spawns: [
        { spriteId: 'ember_skeleton', name: 'Tengkorak Bara', tx: 8, ty: 11, hp: 86, atk: 12, speed: 82, xp: 34, coins: 26 },
        { spriteId: 'ember_skeleton', name: 'Tengkorak Bara', tx: 18, ty: 11, hp: 86, atk: 12, speed: 82, xp: 34, coins: 26 },
        { spriteId: 'magma_knight', name: 'Ksatria Magma', tx: 7, ty: 7, hp: 118, atk: 15, speed: 78, xp: 46, coins: 38 },
        { spriteId: 'magma_knight', name: 'Ksatria Magma', tx: 19, ty: 7, hp: 118, atk: 15, speed: 78, xp: 46, coins: 38 },
        { spriteId: 'boss_fire', name: 'Penjaga Api Eldoria', isBoss: true, tx: 13, ty: 5.3, hp: 340, atk: 21, speed: 82, xp: 145, coins: 130 },
      ],
    }),
    dungeon_storm: buildDungeonSpace(atlas, {
      id: 'dungeon_storm',
      name: 'Kuil Badai Kuno',
      shortName: 'Kuil Badai',
      recommendedLevel: 3,
      bgColor: '#121024',
      runeColor: '#fde047',
      floorTile: atlas.tiles.dungeonFloorStorm,
      wallTile: atlas.tiles.dungeonWallStorm,
      exitX: 74.5 * TILE_SIZE,
      exitY: 72.4 * TILE_SIZE,
      clearCoins: 400,
      clearXp: 340,
      ores: [
        { tx: 3, ty: 13, type: 'ore_aether', name: 'Kristal Aether', maxHp: 5, coins: 85, xp: 62, color: '#c084fc' },
        { tx: 22, ty: 13, type: 'ore_aether', name: 'Kristal Aether', maxHp: 5, coins: 85, xp: 62, color: '#c084fc' },
      ],
      spawns: [
        { spriteId: 'frost_wraith', name: 'Roh Es Kuno', tx: 8, ty: 11, hp: 112, atk: 15, speed: 92, xp: 48, coins: 40 },
        { spriteId: 'frost_wraith', name: 'Roh Es Kuno', tx: 18, ty: 11, hp: 112, atk: 15, speed: 92, xp: 48, coins: 40 },
        { spriteId: 'storm_golem', name: 'Golem Petir', tx: 7, ty: 7, hp: 155, atk: 18, speed: 74, xp: 62, coins: 52 },
        { spriteId: 'storm_golem', name: 'Golem Petir', tx: 19, ty: 7, hp: 155, atk: 18, speed: 74, xp: 62, coins: 52 },
        { spriteId: 'boss_dragon', name: 'Naga Badai Pixel', isBoss: true, tx: 13, ty: 5.3, hp: 480, atk: 25, speed: 88, xp: 220, coins: 210 },
      ],
    }),
  };
}

// =========================================================================
// Real-Time Dungeon Combat, Elemental Skills & Pickaxe Mining Controller
// =========================================================================

export class CombatAndMiningController {
  constructor(deps) {
    this.renderer = deps.renderer;
    this.sfx = deps.sfx;
    this.getLocalPlayer = deps.getLocalPlayer;
    this.getActiveSpace = deps.getActiveSpace;
    this.getPlayerLevel = deps.getPlayerLevel;
    this.onAddCoins = deps.onAddCoins;
    this.onAddXp = deps.onAddXp;
    this.onMineOre = deps.onMineOre;
    this.onDungeonKill = deps.onDungeonKill;
    this.onDungeonClear = deps.onDungeonClear;
    this.onSystemMessage = deps.onSystemMessage;
    this.onPlayerDefeated = deps.onPlayerDefeated;
    this.onStateChanged = deps.onStateChanged;

    this.equippedItem = 'pickaxe'; // 'rod' | 'pickaxe' | 'blade' (Starter Pack!)
    this.activeElement = 'fire'; // 'fire' | 'ice' | 'lightning' | 'wind'
    this.hp = 100;
    this.maxHp = 100;
    this.oresCollected = 0;
    this.dungeonsCleared = {};

    this.attackCooldown = 0;
    this.burstCooldown = 0;
    this.invulnTimer = 0;
    this.swingTimer = 0;
    this.swingDuration = 0.24;

    // Dash state
    this.dashCooldown = 0;
    this.dashActiveTimer = 0;
    this.dashVx = 0;
    this.dashVy = 0;
  }

  getMaxHp() {
    const lv = Math.max(1, Number(this.getPlayerLevel?.() || 1));
    return 100 + (lv - 1) * 15;
  }

  syncMaxHp(healOnLevelUp = false) {
    const nextMax = this.getMaxHp();
    if (nextMax > this.maxHp && healOnLevelUp) {
      this.maxHp = nextMax;
      this.hp = nextMax;
    } else {
      this.maxHp = nextMax;
      this.hp = Math.min(this.hp, this.maxHp);
    }
  }

  setAccountState(saved) {
    this.maxHp = this.getMaxHp();
    this.hp = this.maxHp;
    if (saved && typeof saved === 'object') {
      if (['rod', 'pickaxe', 'blade'].includes(saved.equippedItem)) {
        this.equippedItem = saved.equippedItem;
      } else {
        this.equippedItem = 'pickaxe';
      }
      if (ELEMENTS[saved.activeElement]) {
        this.activeElement = saved.activeElement;
      } else {
        this.activeElement = 'fire';
      }
      this.oresCollected = Math.max(0, Number(saved.oresCollected) || 0);
      this.dungeonsCleared =
        saved.dungeonsCleared && typeof saved.dungeonsCleared === 'object'
          ? { ...saved.dungeonsCleared }
          : {};
    } else {
      this.equippedItem = 'pickaxe';
      this.activeElement = 'fire';
      this.oresCollected = 0;
      this.dungeonsCleared = {};
    }
    this.syncLocalPlayerHand();
    this.onStateChanged?.();
  }

  exportState() {
    return {
      equippedItem: this.equippedItem,
      activeElement: this.activeElement,
      oresCollected: this.oresCollected,
      dungeonsCleared: { ...this.dungeonsCleared },
    };
  }

  syncLocalPlayerHand() {
    const p = this.getLocalPlayer?.();
    if (!p) return;
    p.equippedItem = this.equippedItem;
    p.element = this.activeElement;
    p.swingProgress = this.swingTimer > 0 ? 1 - this.swingTimer / this.swingDuration : 0;
  }

  equipItem(itemId) {
    if (!['rod', 'pickaxe', 'blade'].includes(itemId)) return;
    this.equippedItem = itemId;
    this.syncLocalPlayerHand();
    this.sfx?.playUiClick();
    this.onStateChanged?.();
  }

  selectElement(elId) {
    if (!ELEMENTS[elId]) return;
    this.activeElement = elId;
    // Automatically pull out Elemental Blade when choosing an element for seamless flow
    if (this.equippedItem === 'rod') {
      this.equippedItem = 'blade';
    }
    this.syncLocalPlayerHand();
    this.sfx?.playUiClick();
    const p = this.getLocalPlayer?.();
    if (p) {
      const el = ELEMENTS[elId];
      this.renderer.addFloatingText(p.x, p.y - 68, `${el.icon} Elemen ${el.name}`, el.color);
    }
    this.onStateChanged?.();
  }

  healFull(sourceLabel = 'Kristal Pemulihan') {
    this.syncMaxHp(false);
    this.hp = this.maxHp;
    this.sfx?.playCoffeeBuff();
    const p = this.getLocalPlayer?.();
    if (p) {
      this.renderer.addFloatingText(p.x, p.y - 68, `💚 HP Penuh (${this.hp}/${this.maxHp})!`, '#34d399');
    }
    this.onSystemMessage?.(`HP dipulihkan penuh melalui ${sourceLabel}!`);
    this.onStateChanged?.();
  }

  /**
   * Shift Dash: bursts hero forward & pops 3 tall air rings along the path (74, 56, 40px radius).
   */
  triggerDash(dirX, dirY) {
    const p = this.getLocalPlayer?.();
    const space = this.getActiveSpace?.();
    if (!p || !space || this.dashCooldown > 0) return false;

    let dx = dirX;
    let dy = dirY;
    if (dx === 0 && dy === 0) {
      if (p.dir === 'right') dx = 1;
      else if (p.dir === 'left') dx = -1;
      else if (p.dir === 'up') dy = -1;
      else dy = 1;
    } else {
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
    }

    const startX = p.x;
    const startY = p.y;
    const dashDist = 164;
    const steps = 12;
    let curX = p.x;
    let curY = p.y;

    for (let i = 1; i <= steps; i += 1) {
      const stepX = startX + (dx * dashDist * i) / steps;
      const stepY = startY + (dy * dashDist * i) / steps;
      if (!space.isBlocked(stepX, curY)) curX = stepX;
      if (!space.isBlocked(curX, stepY)) curY = stepY;
    }

    // Smooth rapid glide over 0.14s toward safe destination + 0.3s dash invulnerability!
    const actualDx = curX - startX;
    const actualDy = curY - startY;
    this.dashActiveTimer = 0.14;
    this.dashVx = actualDx / this.dashActiveTimer;
    this.dashVy = actualDy / this.dashActiveTimer;
    this.dashCooldown = 1.05;
    this.invulnTimer = Math.max(this.invulnTimer, 0.32);

    // Pop 3 tall pixel air rings along the path: 74px, 56px, and 40px in radius!
    this.renderer.triggerDashRings(startX, startY, curX, curY, p.color);
    this.sfx?.playDash();
    this.onStateChanged?.();
    return true;
  }

  getFacingVector(player) {
    if (player.dir === 'right') return { fx: 1, fy: 0 };
    if (player.dir === 'left') return { fx: -1, fy: 0 };
    if (player.dir === 'up') return { fx: 0, fy: -1 };
    return { fx: 0, fy: 1 };
  }

  /**
   * Primary Action ([Space] or Canvas Left-Click):
   * - If holding Pickaxe near an Ore Vein: mines the ore!
   * - If inside Dungeon (or holding Blade/Pickaxe): performs Elemental Strike!
   */
  triggerPrimaryAction() {
    const p = this.getLocalPlayer?.();
    const space = this.getActiveSpace?.();
    if (!p || !space || this.attackCooldown > 0) return false;

    this.swingTimer = this.swingDuration;
    this.attackCooldown = 0.34;
    this.syncLocalPlayerHand();

    // 1. Check Mineable Ore Veins first when holding Pickaxe (or near ore outside dungeon)
    const activeOres = space.oreNodes || [];
    let minedOre = false;
    if (this.equippedItem === 'pickaxe' && activeOres.length > 0) {
      let bestOre = null;
      let bestDist = 92;
      for (const ore of activeOres) {
        if (ore.hp <= 0) continue;
        const d = Math.hypot(ore.x - p.x, ore.y - p.y);
        if (d <= bestDist) {
          bestDist = d;
          bestOre = ore;
        }
      }
      if (bestOre) {
        minedOre = true;
        bestOre.hp -= 1;
        bestOre.hitFlash = 0.16;
        this.renderer.spawnElementalHit(bestOre.x, bestOre.y - 10, 'mine', bestOre.color);
        this.renderer.addScreenShake(3, 0.1);

        if (bestOre.hp <= 0) {
          bestOre.respawnAt = performance.now() + 18000;
          this.oresCollected += 1;
          this.sfx?.playOreBreak();
          this.onAddCoins?.(bestOre.coins);
          this.onAddXp?.(bestOre.xp);
          this.onMineOre?.(bestOre);
          this.renderer.addFloatingText(
            bestOre.x,
            bestOre.y - 26,
            `⛏️ ${bestOre.name} +${bestOre.coins} Koin +${bestOre.xp} XP!`,
            bestOre.color
          );
          this.onSystemMessage?.(`Menambang ${bestOre.name}! (+${bestOre.coins} Koin, +${bestOre.xp} XP)`);
          this.onStateChanged?.();
        } else {
          this.sfx?.playPickaxeHit();
          this.renderer.addFloatingText(bestOre.x, bestOre.y - 24, `⛏️ ${bestOre.hp}/${bestOre.maxHp}`, '#f5e7c4');
        }
      }
    }

    if (minedOre) return true;

    // 2. Combat Elemental Slash / Strike!
    const el = ELEMENTS[this.activeElement] || ELEMENTS.fire;
    const { fx, fy } = this.getFacingVector(p);
    const strikeX = p.x + fx * 42;
    const strikeY = p.y - 10 + fy * 42;

    this.renderer.spawnSlashArc(strikeX, strikeY, p.dir, el.color, el.glow, el.id === 'wind' ? 68 : 50);
    this.sfx?.playElementHit(el.id);

    const enemies = space.dungeonState?.enemies || [];
    const lv = Math.max(1, Number(this.getPlayerLevel?.() || 1));
    const itemBonus = this.equippedItem === 'blade' ? 1.15 : this.equippedItem === 'pickaxe' ? 0.92 : 0.72;
    const baseDmg = (20 + lv * 5) * el.dmgMult * itemBonus;

    let hitCount = 0;
    const struckEnemies = [];

    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const dist = Math.hypot(enemy.x - strikeX, enemy.y - strikeY);
      if (dist <= el.range * 0.78 + enemy.radius) {
        this.applyDamageToEnemy(enemy, baseDmg, el, p, false);
        struckEnemies.push(enemy);
        hitCount += 1;
      }
    }

    // Lightning Element Special: Chain Lightning bounces up to 2 nearby enemies!
    if (el.id === 'lightning' && struckEnemies.length > 0) {
      const primary = struckEnemies[0];
      const chained = new Set(struckEnemies.map((e) => e.id));
      let chainsLeft = 2;
      let anchor = primary;
      for (const candidate of enemies) {
        if (chainsLeft <= 0) break;
        if (!candidate.alive || chained.has(candidate.id)) continue;
        if (Math.hypot(candidate.x - anchor.x, candidate.y - anchor.y) <= 195) {
          this.renderer.spawnLightningBolt(anchor.x, anchor.y - 14, candidate.x, candidate.y - 14);
          this.applyDamageToEnemy(candidate, baseDmg * 0.72, el, p, false);
          chained.add(candidate.id);
          anchor = candidate;
          chainsLeft -= 1;
        }
      }
    }

    if (hitCount > 0) {
      this.renderer.addScreenShake(4.5, 0.12);
    }
    return true;
  }

  /**
   * Elemental Burst Skill ([R], 4s cooldown): 360° Elemental AoE Nova!
   */
  triggerElementalBurst() {
    const p = this.getLocalPlayer?.();
    const space = this.getActiveSpace?.();
    if (!p || !space || this.burstCooldown > 0) return false;

    const el = ELEMENTS[this.activeElement] || ELEMENTS.fire;
    this.burstCooldown = 4.0;
    this.swingTimer = this.swingDuration;
    this.renderer.spawnElementalBurst(p.x, p.y - 10, el.id, el.color, el.glow, 155);
    this.renderer.addScreenShake(7, 0.22);
    this.sfx?.playElementHit(el.id);

    const enemies = space.dungeonState?.enemies || [];
    const lv = Math.max(1, Number(this.getPlayerLevel?.() || 1));
    const burstDmg = (38 + lv * 8) * el.dmgMult;

    let hits = 0;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (Math.hypot(enemy.x - p.x, enemy.y - p.y) <= 160 + enemy.radius) {
        if (el.id === 'lightning') {
          this.renderer.spawnLightningBolt(p.x, p.y - 16, enemy.x, enemy.y - 14);
        }
        this.applyDamageToEnemy(enemy, burstDmg, el, p, true);
        hits += 1;
      }
    }

    this.renderer.addFloatingText(p.x, p.y - 74, `${el.icon} LEDAKAN ${el.name.toUpperCase()}!`, el.glow);
    if (hits > 0) {
      this.onSystemMessage?.(`${el.icon} Ledakan ${el.name} menghantam ${hits} musuh!`);
    }
    this.onStateChanged?.();
    return true;
  }

  applyDamageToEnemy(enemy, rawDamage, el, player, isBurst) {
    const isCrit = Math.random() < (isBurst ? 0.35 : 0.2);
    const dmg = Math.max(1, Math.round(rawDamage * (isCrit ? 1.45 : 1) * (0.92 + Math.random() * 0.16)));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlash = 0.16;

    // Knockback away from player
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    const kbScale = enemy.isBoss ? 0.42 : 1.0;
    enemy.vx += (dx / len) * el.knockback * 3.8 * kbScale;
    enemy.vy += (dy / len) * el.knockback * 3.8 * kbScale;

    // Elemental Status Effects + Particle Hit Burst!
    this.renderer.spawnElementalHit(enemy.x, enemy.y - 14, el.id, el.color, el.glow);
    let tag = el.icon;
    if (el.id === 'fire') {
      enemy.burnTimer = 3.1;
      enemy.burnTick = 0.75;
    } else if (el.id === 'ice') {
      enemy.freezeTimer = 2.8;
      tag = '❄️ BEKU';
    } else if (el.id === 'wind') {
      tag = '🌪️';
    } else if (el.id === 'lightning') {
      tag = '⚡';
    }

    this.renderer.addFloatingText(
      enemy.x + (Math.random() - 0.5) * 18,
      enemy.y - (enemy.isBoss ? 52 : 34),
      isCrit ? `CRIT -${dmg} ${tag}!` : `-${dmg} ${tag}`,
      isCrit ? '#fde047' : el.color
    );

    if (enemy.hp <= 0) {
      this.handleEnemyDefeat(enemy);
    }
  }

  handleEnemyDefeat(enemy) {
    if (!enemy.alive) return;
    enemy.alive = false;
    const space = this.getActiveSpace?.();

    this.renderer.spawnElementalBurst(
      enemy.x,
      enemy.y - 14,
      this.activeElement,
      enemy.isBoss ? '#f5c84c' : '#cbd5e1',
      '#ffffff',
      enemy.isBoss ? 120 : 58
    );

    this.onAddCoins?.(enemy.coinReward);
    this.onAddXp?.(enemy.xpReward);
    this.onDungeonKill?.(enemy, this.activeElement);

    this.renderer.addFloatingText(
      enemy.x,
      enemy.y - 44,
      `+${enemy.coinReward} Koin • +${enemy.xpReward} XP`,
      '#f5c84c'
    );

    if (enemy.isBoss) {
      this.sfx?.playBossDefeat();
      this.renderer.addScreenShake(9, 0.3);
      space?.unlockChest?.();
      this.onSystemMessage?.(
        `🏆 BOSS ${enemy.name} DIKALAHKAN! Peti Harta Karun muncul di utara arena — dekati & tekan [E]!`
      );
    }
  }

  openDungeonChest(chestObj) {
    const space = this.getActiveSpace?.();
    if (!space?.dungeonState || space.dungeonState.chestOpened) return;
    space.dungeonState.chestOpened = true;
    // Remove chest interactable
    const idx = space.interactables.findIndex((i) => i.id === chestObj.id);
    if (idx >= 0) space.interactables.splice(idx, 1);

    const dungeonId = chestObj.dungeonId || space.id;
    this.dungeonsCleared[dungeonId] = (this.dungeonsCleared[dungeonId] || 0) + 1;

    this.sfx?.playBossDefeat();
    this.onAddCoins?.(chestObj.rewardCoins || 150);
    this.onAddXp?.(chestObj.rewardXp || 120);
    this.onDungeonClear?.(dungeonId, space.name);

    const p = this.getLocalPlayer?.();
    if (p) {
      this.renderer.addFloatingText(
        p.x,
        p.y - 74,
        `💎 HARTA DUNGEON +${chestObj.rewardCoins} Koin +${chestObj.rewardXp} XP!`,
        '#fde047'
      );
    }
    this.onSystemMessage?.(
      `💎 Menaklukkan ${space.name}! Mendapat +${chestObj.rewardCoins} Koin & +${chestObj.rewardXp} XP!`
    );
    this.onStateChanged?.();
  }

  update(dt, nowMs) {
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.burstCooldown > 0) this.burstCooldown = Math.max(0, this.burstCooldown - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);

    const p = this.getLocalPlayer?.();
    const space = this.getActiveSpace?.();

    // Update Dash velocity glide
    if (this.dashActiveTimer > 0 && p && space) {
      const stepDt = Math.min(dt, this.dashActiveTimer);
      this.dashActiveTimer = Math.max(0, this.dashActiveTimer - dt);
      const nx = p.x + this.dashVx * stepDt;
      const ny = p.y + this.dashVy * stepDt;
      if (!space.isBlocked(nx, p.y)) p.x = nx;
      if (!space.isBlocked(p.x, ny)) p.y = ny;
    }

    this.syncLocalPlayerHand();

    // Update Ore respawns & hit flash
    if (space?.oreNodes) {
      for (const ore of space.oreNodes) {
        if (ore.hitFlash > 0) ore.hitFlash = Math.max(0, ore.hitFlash - dt);
        if (ore.hp <= 0 && ore.respawnAt > 0 && nowMs >= ore.respawnAt) {
          ore.hp = ore.maxHp;
          ore.respawnAt = 0;
        }
      }
    }

    // Gentle HP regen outdoors
    if (space && !space.isDungeon && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + dt * 4);
    }

    // Update Dungeon Enemies AI & Status Effects
    if (!space?.isDungeon || !space.dungeonState || !p) return;

    for (const enemy of space.dungeonState.enemies) {
      if (!enemy.alive) continue;

      if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      if (enemy.freezeTimer > 0) enemy.freezeTimer = Math.max(0, enemy.freezeTimer - dt);

      // Fire Burn DoT tick
      if (enemy.burnTimer > 0) {
        enemy.burnTimer = Math.max(0, enemy.burnTimer - dt);
        enemy.burnTick -= dt;
        if (enemy.burnTick <= 0) {
          enemy.burnTick = 0.85;
          const burnDmg = Math.max(4, Math.round(enemy.maxHp * 0.045));
          enemy.hp = Math.max(0, enemy.hp - burnDmg);
          enemy.hitFlash = 0.08;
          this.renderer.spawnElementalHit(enemy.x, enemy.y - 12, 'fire', '#ff6b35', '#fde047');
          this.renderer.addFloatingText(enemy.x, enemy.y - 34, `-${burnDmg} 🔥`, '#fb923c');
          if (enemy.hp <= 0) {
            this.handleEnemyDefeat(enemy);
            continue;
          }
        }
      }

      // Apply knockback decay
      if (Math.abs(enemy.vx) > 2 || Math.abs(enemy.vy) > 2) {
        const kx = enemy.x + enemy.vx * dt;
        const ky = enemy.y + enemy.vy * dt;
        if (!space.isBlocked(kx, enemy.y, enemy.radius * 0.65, enemy.radius * 0.5)) enemy.x = kx;
        if (!space.isBlocked(enemy.x, ky, enemy.radius * 0.65, enemy.radius * 0.5)) enemy.y = ky;
        enemy.vx *= Math.exp(-9 * dt);
        enemy.vy *= Math.exp(-9 * dt);
      }

      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      const aggroRange = enemy.isBoss ? 440 : 300;
      const speedMult = enemy.freezeTimer > 0 ? 0.4 : 1.0;

      if (dist <= aggroRange && dist > enemy.radius + 14) {
        const mx = (dx / dist) * enemy.speed * speedMult * dt;
        const my = (dy / dist) * enemy.speed * speedMult * dt;
        if (!space.isBlocked(enemy.x + mx, enemy.y, 14, 10)) enemy.x += mx;
        if (!space.isBlocked(enemy.x, enemy.y + my, 14, 10)) enemy.y += my;
      } else if (dist > aggroRange) {
        enemy.wanderTimer -= dt;
        if (enemy.wanderTimer <= 0) {
          enemy.wanderAngle = Math.random() * Math.PI * 2;
          enemy.wanderTimer = 1.6 + Math.random() * 2;
        }
        const wx = enemy.x + Math.cos(enemy.wanderAngle) * enemy.speed * 0.35 * speedMult * dt;
        const wy = enemy.y + Math.sin(enemy.wanderAngle) * enemy.speed * 0.35 * speedMult * dt;
        if (Math.hypot(wx - enemy.homeX, wy - enemy.homeY) < 90 && !space.isBlocked(wx, wy, 14, 10)) {
          enemy.x = wx;
          enemy.y = wy;
        }
      }

      // Enemy Attack Hit Check
      if (enemy.attackCd > 0) enemy.attackCd = Math.max(0, enemy.attackCd - dt);
      if (dist <= enemy.radius + 26 && enemy.attackCd <= 0) {
        enemy.attackCd = enemy.isBoss ? 1.15 : 1.35;
        if (this.invulnTimer <= 0) {
          this.hp = Math.max(0, this.hp - enemy.atk);
          this.invulnTimer = 0.65;
          this.sfx?.playPlayerHurt();
          this.renderer.addScreenShake(6, 0.16);
          this.renderer.addFloatingText(p.x, p.y - 62, `-${enemy.atk} HP`, '#f87171');
          this.onStateChanged?.();

          if (this.hp <= 0) {
            this.hp = this.maxHp;
            this.onPlayerDefeated?.(space.name);
            return;
          }
        }
      }
    }
  }

  getActiveBoss() {
    const space = this.getActiveSpace?.();
    if (!space?.isDungeon || !space.dungeonState) return null;
    return space.dungeonState.enemies.find((e) => e.isBoss && e.alive) || null;
  }
}
