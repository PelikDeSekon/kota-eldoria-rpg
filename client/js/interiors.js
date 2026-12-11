/**
 * Procedural Enterable Indoor Rooms (5 Interiors) for Kota Eldoria v2.0.
 * Each room includes floorplan tiles, Y-sorted furniture, accurate AABB colliders,
 * interactive indoor stations ([E] Espresso Speed Buff, Arcade Minigame, Tackle Shop,
 * Holographic Leaderboard, Apartment Rest), exit door triggers, and indoor minimaps.
 */

import { TILE_SIZE } from './pixelEngine.js';

const ROOM_COLS = 18;
const ROOM_ROWS = 13;
const ROOM_W = ROOM_COLS * TILE_SIZE; // 864 px
const ROOM_H = ROOM_ROWS * TILE_SIZE; // 624 px

function buildInteriorRoom(atlas, config) {
  const {
    id,
    name,
    floorTile,
    wallTile,
    wallWinTile,
    bgColor,
    exitToOutdoor,
    windowCols = [4, 5, 12, 13],
    furniture = [],
    rugs = [],
    interactables = [],
  } = config;

  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = ROOM_W;
  floorCanvas.height = ROOM_H;
  const ctx = floorCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let ty = 0; ty < ROOM_ROWS; ty += 1) {
    for (let tx = 0; tx < ROOM_COLS; tx += 1) {
      const wx = tx * TILE_SIZE;
      const wy = ty * TILE_SIZE;

      if (ty === 0 || ty === 1) {
        const isWin = ty === 1 && windowCols.includes(tx);
        ctx.drawImage(isWin ? wallWinTile : wallTile, wx, wy);
      } else if (tx === 0 || tx === ROOM_COLS - 1 || ty === ROOM_ROWS - 1) {
        const isExitDoor = ty === ROOM_ROWS - 1 && (tx === 8 || tx === 9);
        if (isExitDoor) {
          ctx.drawImage(floorTile, wx, wy);
          ctx.drawImage(atlas.tiles.exitMat, wx, wy);
        } else {
          ctx.fillStyle = '#1d2430';
          ctx.fillRect(wx, wy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#2d3748';
          ctx.fillRect(wx + 3, wy + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        }
      } else {
        ctx.drawImage(floorTile, wx, wy);
      }
    }
  }

  for (const r of rugs) {
    const rx = r.tx * TILE_SIZE;
    const ry = r.ty * TILE_SIZE;
    const rw = r.tw * TILE_SIZE;
    const rh = r.th * TILE_SIZE;
    ctx.fillStyle = r.borderColor || '#262f3d';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = r.fillColor || '#8c3b46';
    ctx.fillRect(rx + 6, ry + 6, rw - 12, rh - 12);
    ctx.strokeStyle = r.trimColor || '#e3c06d';
    ctx.lineWidth = 3;
    ctx.strokeRect(rx + 12, ry + 12, rw - 24, rh - 24);
  }

  ctx.drawImage(atlas.tiles.exitMat, 8 * TILE_SIZE, (ROOM_ROWS - 2) * TILE_SIZE);
  ctx.drawImage(atlas.tiles.exitMat, 9 * TILE_SIZE, (ROOM_ROWS - 2) * TILE_SIZE);

  const props = [];
  const colliders = [];

  for (const item of furniture) {
    const sprite = atlas.props[item.spriteKey];
    if (!sprite) continue;
    const x = item.x;
    const y = item.y;
    props.push({
      kind: 'prop',
      spriteKey: item.spriteKey,
      x,
      y,
      w: sprite.width,
      h: sprite.height,
      footY: y + sprite.height - 6,
    });
    if (item.solid !== false) {
      colliders.push({
        x: x + (item.padX ?? 6),
        y: y + (item.padTop ?? Math.round(sprite.height * 0.28)),
        w: sprite.width - (item.padX ?? 6) * 2,
        h: sprite.height - (item.padTop ?? Math.round(sprite.height * 0.28)) - 4,
        tag: item.spriteKey,
      });
    }
  }

  const minimapBase = document.createElement('canvas');
  minimapBase.width = 168;
  minimapBase.height = 168;
  const mctx = minimapBase.getContext('2d');
  mctx.fillStyle = '#121821';
  mctx.fillRect(0, 0, 168, 168);
  mctx.drawImage(floorCanvas, 0, 0, 168, 168);
  mctx.fillStyle = '#d4ae66';
  for (const c of colliders) {
    mctx.fillRect(
      Math.round((c.x / ROOM_W) * 168),
      Math.round((c.y / ROOM_H) * 168),
      Math.max(4, Math.round((c.w / ROOM_W) * 168)),
      Math.max(4, Math.round((c.h / ROOM_H) * 168))
    );
  }

  const exitDoor = {
    x: 9 * TILE_SIZE,
    y: (ROOM_ROWS - 1.5) * TILE_SIZE,
    radius: 76,
    label: 'Keluar ke Kota Eldoria',
    targetRoom: 'outdoor',
    targetX: exitToOutdoor.x,
    targetY: exitToOutdoor.y,
    targetDir: 'down',
  };

  function isBlocked(x, y, halfW = 13, halfH = 9) {
    const left = x - halfW;
    const right = x + halfW;
    const top = y - halfH;
    const bottom = y + halfH;

    if (left < TILE_SIZE + 4 || right > ROOM_W - TILE_SIZE - 4) return true;
    if (top < TILE_SIZE * 2 + 4) return true;
    if (bottom > ROOM_H - TILE_SIZE + 8) {
      const inDoorOpening = left > 8 * TILE_SIZE - 6 && right < 10 * TILE_SIZE + 6;
      if (!inDoorOpening || bottom > ROOM_H - 12) return true;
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
    id,
    name,
    width: ROOM_W,
    height: ROOM_H,
    bgColor: bgColor || '#131924',
    floorCanvas,
    props,
    colliders,
    minimapBase,
    spawnX: 9 * TILE_SIZE,
    spawnY: (ROOM_ROWS - 2.35) * TILE_SIZE,
    doors: [exitDoor],
    interactables,
    isBlocked,
    getZoneName: () => `${name} (Ruangan)`,
  };
}

export function createInteriors(atlas) {
  return {
    interior_cafe: buildInteriorRoom(atlas, {
      id: 'interior_cafe',
      name: 'Kafe Kopi Senja',
      floorTile: atlas.tiles.floorCafe,
      wallTile: atlas.tiles.wallCafe,
      wallWinTile: atlas.tiles.wallCafeWin,
      bgColor: '#1a1412',
      exitToOutdoor: { x: 1920, y: 1236 },
      windowCols: [3, 4, 13, 14],
      rugs: [{ tx: 6, ty: 6, tw: 6, th: 4, fillColor: '#7a3b3b', trimColor: '#e6c06e' }],
      furniture: [
        { spriteKey: 'cafeCounter', x: 336, y: 140 },
        { spriteKey: 'pottedPlant', x: 76, y: 108 },
        { spriteKey: 'pottedPlant', x: 740, y: 108 },
        { spriteKey: 'cafeTable', x: 132, y: 268 },
        { spriteKey: 'cafeTable', x: 132, y: 408 },
        { spriteKey: 'cafeTable', x: 644, y: 268 },
        { spriteKey: 'cafeTable', x: 644, y: 408 },
        { spriteKey: 'sofa', x: 372, y: 392 },
      ],
      interactables: [
        {
          id: 'coffee_boost',
          action: 'coffee',
          x: 368,
          y: 205,
          radius: 74,
          label: 'Minum Espresso (+25% Speed)',
          color: '#f5c84c',
        },
      ],
    }),

    interior_cityhall: buildInteriorRoom(atlas, {
      id: 'interior_cityhall',
      name: 'Balai Kota Eldoria',
      floorTile: atlas.tiles.floorMarble,
      wallTile: atlas.tiles.wallHall,
      wallWinTile: atlas.tiles.wallHallWin,
      bgColor: '#131924',
      exitToOutdoor: { x: 1104, y: 1044 },
      windowCols: [3, 4, 8, 9, 13, 14],
      rugs: [{ tx: 7, ty: 3, tw: 4, th: 8, fillColor: '#2c4f82', trimColor: '#f0c456' }],
      furniture: [
        { spriteKey: 'martCounter', x: 336, y: 134 },
        { spriteKey: 'holoMap', x: 360, y: 296 },
        { spriteKey: 'sofa', x: 108, y: 260 },
        { spriteKey: 'sofa', x: 636, y: 260 },
        { spriteKey: 'pottedPlant', x: 78, y: 108 },
        { spriteKey: 'pottedPlant', x: 740, y: 108 },
        { spriteKey: 'pottedPlant', x: 78, y: 488 },
        { spriteKey: 'pottedPlant', x: 740, y: 488 },
      ],
      interactables: [
        {
          id: 'city_leaderboard',
          action: 'leaderboard',
          x: 432,
          y: 344,
          radius: 92,
          label: 'Lihat Papan Skor Kota',
          color: '#5eead4',
        },
      ],
    }),

    interior_mart: buildInteriorRoom(atlas, {
      id: 'interior_mart',
      name: 'Mart 24 & Toko Pancing',
      floorTile: atlas.tiles.floorMart,
      wallTile: atlas.tiles.wallMart,
      wallWinTile: atlas.tiles.wallMartWin,
      bgColor: '#121d24',
      exitToOutdoor: { x: 1896, y: 1860 },
      windowCols: [3, 4, 13, 14],
      rugs: [{ tx: 7, ty: 9, tw: 4, th: 2, fillColor: '#218ea8', trimColor: '#f0c456' }],
      furniture: [
        { spriteKey: 'martCounter', x: 336, y: 134 },
        { spriteKey: 'tackleRack', x: 104, y: 128 },
        { spriteKey: 'tackleRack', x: 616, y: 128 },
        { spriteKey: 'martShelf', x: 112, y: 278 },
        { spriteKey: 'martShelf', x: 112, y: 394 },
        { spriteKey: 'martShelf', x: 608, y: 278 },
        { spriteKey: 'martShelf', x: 608, y: 394 },
        { spriteKey: 'vendingMachine', x: 742, y: 492 },
      ],
      interactables: [
        {
          id: 'tackle_shop_left',
          action: 'open_bag',
          x: 176,
          y: 204,
          radius: 76,
          label: 'Toko Joran & Umpan',
          color: '#5eead4',
        },
        {
          id: 'tackle_shop_right',
          action: 'open_bag',
          x: 688,
          y: 204,
          radius: 76,
          label: 'Toko Joran & Umpan',
          color: '#5eead4',
        },
      ],
    }),

    interior_apartment: buildInteriorRoom(atlas, {
      id: 'interior_apartment',
      name: 'Apartemen Pelabuhan',
      floorTile: atlas.tiles.floorApt,
      wallTile: atlas.tiles.wallApt,
      wallWinTile: atlas.tiles.wallAptWin,
      bgColor: '#191716',
      exitToOutdoor: { x: 1272, y: 2196 },
      windowCols: [4, 5, 11, 12],
      rugs: [{ tx: 9, ty: 5, tw: 6, th: 5, fillColor: '#2d6370', trimColor: '#e3c06d' }],
      furniture: [
        { spriteKey: 'aptBed', x: 96, y: 132 },
        { spriteKey: 'tvDesk', x: 540, y: 134 },
        { spriteKey: 'sofa', x: 540, y: 318 },
        { spriteKey: 'cafeTable', x: 168, y: 356 },
        { spriteKey: 'pottedPlant', x: 254, y: 112 },
        { spriteKey: 'pottedPlant', x: 734, y: 112 },
        { spriteKey: 'pottedPlant', x: 734, y: 492 },
      ],
      interactables: [
        {
          id: 'apt_bed_rest',
          action: 'rest',
          x: 146,
          y: 240,
          radius: 82,
          label: 'Istirahat & Segarkan Stamina',
          color: '#f5c84c',
        },
      ],
    }),

    interior_arcade: buildInteriorRoom(atlas, {
      id: 'interior_arcade',
      name: 'Pixel Zone Arcade',
      floorTile: atlas.tiles.floorArcade,
      wallTile: atlas.tiles.wallArcade,
      wallWinTile: atlas.tiles.wallArcadeWin,
      bgColor: '#101520',
      exitToOutdoor: { x: 1752, y: 804 },
      windowCols: [3, 4, 13, 14],
      rugs: [{ tx: 6, ty: 6, tw: 6, th: 4, fillColor: '#1b3d4a', trimColor: '#5eead4' }],
      furniture: [
        { spriteKey: 'arcadeCabinet', x: 148, y: 130 },
        { spriteKey: 'arcadeCabinetAlt', x: 226, y: 130 },
        { spriteKey: 'arcadeCabinet', x: 304, y: 130 },
        { spriteKey: 'arcadeCabinetAlt', x: 504, y: 130 },
        { spriteKey: 'arcadeCabinet', x: 582, y: 130 },
        { spriteKey: 'arcadeCabinetAlt', x: 660, y: 130 },
        { spriteKey: 'sofa', x: 372, y: 382 },
        { spriteKey: 'vendingMachine', x: 80, y: 468 },
        { spriteKey: 'pottedPlant', x: 742, y: 486 },
      ],
      interactables: [
        {
          id: 'arcade_play_left',
          action: 'play_arcade',
          x: 252,
          y: 214,
          radius: 96,
          label: 'Main Arcade: Tangkap Bintang (+Koin)',
          color: '#5eead4',
        },
        {
          id: 'arcade_play_right',
          action: 'play_arcade',
          x: 608,
          y: 214,
          radius: 96,
          label: 'Main Arcade: Tangkap Bintang (+Koin)',
          color: '#f5c84c',
        },
      ],
    }),
  };
}
