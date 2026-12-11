/**
 * Deterministic 2880x2880 Urban Open World Map ("Kota Eldoria")
 * Features paved asphalt avenues, crosswalks, concrete sidewalks, central city plaza
 * & fountain, 4 enterable city buildings with door portals, harbor canal & bay with
 * 3 fishing piers for RNG fishing, and AABB collision detection.
 */

import { TILE_SIZE } from './pixelEngine.js';

export const MAP_COLS = 84;
export const MAP_ROWS = 84;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 4032 px
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 4032 px

export const TILE_TYPE = {
  GRASS: 0,
  ASPHALT_PLAIN: 1,
  ASPHALT_V: 2,
  ASPHALT_H: 3,
  CROSSWALK_V: 4,
  CROSSWALK_H: 5,
  SIDEWALK: 6,
  PLAZA: 7,
  WATER: 8,
  SEAWALL: 9,
  PIER: 10,
  BRIDGE: 11,
  QUARRY: 12,
  RUIN: 13,
};

function hash2D(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
}

export function createWorld(atlas) {
  const tiles = new Uint8Array(MAP_COLS * MAP_ROWS);
  const colliders = [];
  const props = [];
  const waterTileList = [];
  const doors = []; // Enterable city building doors & dungeon portals
  const fishingSpots = []; // Highlighted pier fishing spots
  const oreNodes = []; // Mineable crystal & mineral veins (for Starter Pickaxe!)
  const interactables = []; // Outdoor interactive stations (Healing Shrine!)

  const setTile = (tx, ty, type) => {
    if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return;
    tiles[ty * MAP_COLS + tx] = type;
  };
  const getTile = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return TILE_TYPE.WATER;
    return tiles[ty * MAP_COLS + tx];
  };

  const fillRect = (x0, y0, x1, y1, type) => {
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        setTile(x, y, type);
      }
    }
  };

  // 1. Base urban city park grass
  fillRect(0, 0, MAP_COLS - 1, MAP_ROWS - 1, TILE_TYPE.GRASS);

  // 1b. Expanded East Crystal Quarry District (tx 57..80, ty 14..48)
  fillRect(57, 14, 80, 48, TILE_TYPE.QUARRY);
  // 1c. Expanded Southeast Ancient Ruins & Dungeon Valley (tx 55..81, ty 51..80)
  fillRect(55, 51, 81, 80, TILE_TYPE.RUIN);

  // 2. Waterfront Canal, Harbor Bay & Expanded Southern Deep-Sea Bay
  for (let ty = 0; ty <= 34; ty += 1) {
    const bend = Math.round(Math.sin(ty * 0.14) * 1.1);
    const rx = 18 + bend;
    fillRect(rx - 1, ty, rx + 1, ty, TILE_TYPE.WATER);
  }
  for (let ty = 34; ty <= 52; ty += 1) {
    for (let tx = 8; tx <= 24; tx += 1) {
      const dx = (tx - 16.5) / 6.8;
      const dy = (ty - 43.2) / 7.4;
      const d = dx * dx + dy * dy;
      if (d <= 0.94) {
        setTile(tx, ty, TILE_TYPE.WATER);
      } else if (d <= 1.25 && getTile(tx, ty) !== TILE_TYPE.WATER) {
        setTile(tx, ty, TILE_TYPE.SEAWALL);
      }
    }
  }
  // Southern Deep-Sea Bay (ty 63..81, tx 6..26) connected smoothly south of Harbor Bay!
  for (let ty = 63; ty <= 81; ty += 1) {
    for (let tx = 6; tx <= 26; tx += 1) {
      const dx = (tx - 15.5) / 9.2;
      const dy = (ty - 73) / 7.8;
      const d = dx * dx + dy * dy;
      if (d <= 0.92) {
        setTile(tx, ty, TILE_TYPE.WATER);
      } else if (d <= 1.2 && getTile(tx, ty) !== TILE_TYPE.WATER) {
        setTile(tx, ty, TILE_TYPE.SEAWALL);
      }
    }
  }

  // Concrete seawall embankments lining the city canal
  for (let ty = 2; ty <= 34; ty += 1) {
    for (let tx = 14; tx <= 22; tx += 1) {
      if (getTile(tx, ty) === TILE_TYPE.GRASS) {
        const adjWater =
          getTile(tx - 1, ty) === TILE_TYPE.WATER || getTile(tx + 1, ty) === TILE_TYPE.WATER;
        if (adjWater) setTile(tx, ty, TILE_TYPE.SEAWALL);
      }
    }
  }

  // 3. Central Urban City Plaza (Alun-Alun Kota Eldoria)
  fillRect(25, 25, 34, 34, TILE_TYPE.PLAZA);

  // 4. Paved Asphalt City Boulevards + Sidewalks + Crosswalks (Extended East & South!)
  // North-South Main Avenue (tx=28..30) extended south to ty=72
  fillRect(27, 3, 31, 24, TILE_TYPE.SIDEWALK);
  fillRect(28, 3, 30, 24, TILE_TYPE.ASPHALT_V);
  fillRect(28, 24, 30, 24, TILE_TYPE.CROSSWALK_H);

  fillRect(27, 35, 31, 72, TILE_TYPE.SIDEWALK);
  fillRect(28, 35, 30, 72, TILE_TYPE.ASPHALT_V);
  fillRect(28, 35, 30, 35, TILE_TYPE.CROSSWALK_H);

  // East-West Harbor Boulevard (ty=28..30) extended east into Crystal Quarry (tx=65)
  fillRect(35, 27, 65, 31, TILE_TYPE.SIDEWALK);
  fillRect(35, 28, 65, 30, TILE_TYPE.ASPHALT_H);
  fillRect(35, 28, 35, 30, TILE_TYPE.CROSSWALK_V);

  fillRect(8, 27, 24, 31, TILE_TYPE.SIDEWALK);
  fillRect(8, 28, 24, 30, TILE_TYPE.ASPHALT_H);
  fillRect(24, 28, 24, 30, TILE_TYPE.CROSSWALK_V);

  // Quarry-to-Ruins Connector Road (Southbound tx 63..65, ty 31..62) & South-to-Ruins Avenue (ty 61..63, tx 31..65)
  fillRect(62, 31, 66, 63, TILE_TYPE.SIDEWALK);
  fillRect(63, 31, 65, 62, TILE_TYPE.ASPHALT_V);
  fillRect(31, 60, 65, 64, TILE_TYPE.SIDEWALK);
  fillRect(31, 61, 65, 63, TILE_TYPE.ASPHALT_H);
  fillRect(31, 61, 31, 63, TILE_TYPE.CROSSWALK_V);

  // Modern steel-concrete Harbor Bridge across the canal
  fillRect(15, 28, 21, 30, TILE_TYPE.BRIDGE);
  fillRect(16, 27, 20, 27, TILE_TYPE.SIDEWALK);
  fillRect(16, 31, 20, 31, TILE_TYPE.SIDEWALK);

  // Urban storefront sidewalks & plazas around the 5 enterable buildings
  fillRect(20, 21, 26, 24, TILE_TYPE.SIDEWALK); // Balai Kota forecourt
  fillRect(36, 25, 43, 27, TILE_TYPE.SIDEWALK); // Kafe Kopi Senja forecourt
  fillRect(36, 34, 43, 39, TILE_TYPE.SIDEWALK); // Mart 24 forecourt
  fillRect(32, 37, 36, 38, TILE_TYPE.SIDEWALK); // Connector sidewalk to Mart 24
  fillRect(23, 44, 29, 46, TILE_TYPE.SIDEWALK); // Apartemen Pelabuhan forecourt
  fillRect(10, 31, 12, 36, TILE_TYPE.SIDEWALK); // West Harbor Promenade
  fillRect(32, 16, 40, 17, TILE_TYPE.SIDEWALK); // Pixel Zone Arcade forecourt & avenue connector
  fillRect(25, 70, 35, 74, TILE_TYPE.PLAZA); // Southern Lighthouse Boardwalk Plaza

  // 5. Four Harbor Wooden Fishing Piers jutting right over the water!
  // Pier 1 — Dermaga Kanal Tengah (closest to Alun-Alun, right south of bridge!)
  fillRect(20, 32, 24, 33, TILE_TYPE.SIDEWALK);
  fillRect(18, 32, 20, 33, TILE_TYPE.PIER);
  fishingSpots.push({
    id: 'pier_central',
    name: 'Dermaga Kanal Tengah',
    x: 18.5 * TILE_SIZE,
    y: 32.5 * TILE_SIZE,
    bobberX: 16.7 * TILE_SIZE,
    bobberY: 32.5 * TILE_SIZE,
    dir: 'left',
  });

  // Pier 2 — Dermaga Pelabuhan Barat (near Kael!)
  fillRect(10, 36, 13, 37, TILE_TYPE.PIER);
  fishingSpots.push({
    id: 'pier_west',
    name: 'Dermaga Pelabuhan Barat',
    x: 12.6 * TILE_SIZE,
    y: 36.5 * TILE_SIZE,
    bobberX: 14.3 * TILE_SIZE,
    bobberY: 37.2 * TILE_SIZE,
    dir: 'right',
  });

  // Pier 3 — Dermaga Teluk Selatan (near Apartemen Pelabuhan!)
  fillRect(19, 42, 22, 43, TILE_TYPE.PIER);
  fillRect(22, 42, 23, 45, TILE_TYPE.SIDEWALK);
  fishingSpots.push({
    id: 'pier_south',
    name: 'Dermaga Teluk Selatan',
    x: 19.6 * TILE_SIZE,
    y: 42.5 * TILE_SIZE,
    bobberX: 17.8 * TILE_SIZE,
    bobberY: 42.5 * TILE_SIZE,
    dir: 'left',
  });

  // Pier 4 — Dermaga Laut Dalam (Expanded Southern Lighthouse Bay!)
  fillRect(21, 71, 25, 72, TILE_TYPE.PIER);
  fishingSpots.push({
    id: 'pier_deepsea',
    name: 'Dermaga Laut Dalam',
    x: 21.8 * TILE_SIZE,
    y: 71.5 * TILE_SIZE,
    bobberX: 19.6 * TILE_SIZE,
    bobberY: 71.5 * TILE_SIZE,
    dir: 'left',
  });

  // Collect water colliders & animated water tile coordinates
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      if (getTile(tx, ty) === TILE_TYPE.WATER) {
        waterTileList.push({ tx, ty });
        colliders.push({
          x: tx * TILE_SIZE + 4,
          y: ty * TILE_SIZE + 4,
          w: TILE_SIZE - 8,
          h: TILE_SIZE - 8,
          tag: 'water',
        });
      }
    }
  }

  // Helper to place urban buildings with optional enterable door portal
  const addBuilding = (spriteKey, tx, ty, tilesW, tilesH, doorConfig = null) => {
    const x = tx * TILE_SIZE;
    const y = ty * TILE_SIZE;
    const w = tilesW * TILE_SIZE;
    const h = tilesH * TILE_SIZE;

    props.push({
      kind: 'building',
      spriteKey,
      x,
      y,
      w,
      h,
      footY: y + h - 8,
      label: doorConfig?.buildingLabel || null,
    });

    colliders.push({
      x: x + 8,
      y: y + Math.round(h * 0.28),
      w: w - 16,
      h: Math.round(h * 0.68),
      tag: 'building',
    });

    if (doorConfig) {
      doors.push({
        x: x + w / 2,
        y: y + h + 12,
        radius: 64,
        label: `Masuk: ${doorConfig.buildingLabel}`,
        buildingLabel: doorConfig.buildingLabel,
        targetRoom: doorConfig.targetRoom,
        targetX: doorConfig.targetX,
        targetY: doorConfig.targetY,
        targetDir: 'up',
      });
    }
  };

  // 6. Place 5 Enterable City Buildings + Northern Metro Gate!
  addBuilding('cityHall', 20, 17, 6, 4, {
    buildingLabel: 'Balai Kota Eldoria',
    targetRoom: 'interior_cityhall',
  });
  addBuilding('cafe', 37, 21, 6, 4, {
    buildingLabel: 'Kafe Kopi Senja',
    targetRoom: 'interior_cafe',
  });
  addBuilding('mart', 37, 34, 5, 4, {
    buildingLabel: 'Mart 24 & Toko Pancing',
    targetRoom: 'interior_mart',
  });
  addBuilding('apartment', 24, 40, 5, 5, {
    buildingLabel: 'Apartemen Pelabuhan',
    targetRoom: 'interior_apartment',
  });
  // Gedung ke-5: Pixel Zone Arcade (Northeast Avenue!)
  addBuilding('arcade', 34, 12, 5, 4, {
    buildingLabel: 'Pixel Zone Arcade',
    targetRoom: 'interior_arcade',
  });
  addBuilding('metroGate', 24, 9, 4, 3);
  addBuilding('metroGate', 31, 9, 4, 3);

  // 7. Central City Square Illuminated Fountain (tx 28..30, ty 28..30)
  {
    const fx = 28 * TILE_SIZE;
    const fy = 28 * TILE_SIZE;
    props.push({
      kind: 'fountain',
      x: fx,
      y: fy,
      w: 144,
      h: 144,
      footY: fy + 124,
    });
    colliders.push({
      x: fx + 18,
      y: fy + 44,
      w: 108,
      h: 78,
      tag: 'fountain',
    });
  }

  // Prop placement helper
  const addProp = (spriteKey, tx, ty, colBox) => {
    const img = atlas.props[spriteKey];
    const x = tx * TILE_SIZE + Math.round((TILE_SIZE - img.width) / 2);
    const y = ty * TILE_SIZE + TILE_SIZE - img.height;
    props.push({
      kind: 'prop',
      spriteKey,
      x,
      y,
      w: img.width,
      h: img.height,
      footY: ty * TILE_SIZE + TILE_SIZE - 6,
    });
    if (colBox) {
      colliders.push({
        x: tx * TILE_SIZE + colBox.ox,
        y: ty * TILE_SIZE + colBox.oy,
        w: colBox.w,
        h: colBox.h,
        tag: spriteKey,
      });
    }
  };

  // 8. Urban Streetlamps, Benches, Vending Machines, Hydrants, Bollards & Fishing Signs
  const lampTiles = [
    [25, 25], [34, 25], [25, 34], [34, 34],
    [27, 13], [31, 13], [27, 20], [31, 20],
    [36, 27], [43, 27], [48, 27],
    [14, 27], [22, 27], [10, 31],
    [27, 39], [31, 39], [36, 38], [42, 38],
  ];
  for (const [tx, ty] of lampTiles) {
    addProp('streetLamp', tx, ty, { ox: 14, oy: 28, w: 20, h: 16 });
  }

  const benchTiles = [
    [26, 27], [33, 27], [26, 32], [33, 32],
    [13, 26], [35, 24], [22, 44],
  ];
  for (const [tx, ty] of benchTiles) {
    addProp('bench', tx, ty, { ox: 4, oy: 18, w: 40, h: 22 });
  }

  const vendingTiles = [
    [43, 24], [42, 36], [26, 20],
  ];
  for (const [tx, ty] of vendingTiles) {
    addProp('vendingMachine', tx, ty, { ox: 8, oy: 12, w: 32, h: 30 });
  }

  const hydrantTiles = [[27, 24], [35, 31], [31, 35]];
  for (const [tx, ty] of hydrantTiles) {
    addProp('hydrant', tx, ty, { ox: 14, oy: 22, w: 20, h: 18 });
  }

  const planterTiles = [[25, 28], [34, 28], [37, 25], [42, 25], [20, 21], [25, 21]];
  for (const [tx, ty] of planterTiles) {
    addProp('planter', tx, ty, { ox: 6, oy: 18, w: 36, h: 24 });
  }

  // Harbor mooring bollards & blue Fishing Spot Signposts right next to each pier!
  const bollardTiles = [[20, 31], [10, 35], [22, 41]];
  for (const [tx, ty] of bollardTiles) {
    addProp('bollard', tx, ty, { ox: 14, oy: 24, w: 20, h: 18 });
  }

  const fishingSignTiles = [[21, 31], [11, 35], [21, 41], [24, 70]];
  for (const [tx, ty] of fishingSignTiles) {
    addProp('fishingSign', tx, ty, { ox: 14, oy: 24, w: 20, h: 18 });
  }

  // 8b. Expanded Landmarks: 3 Dungeon Portals, Coastal Lighthouse, Ruin Pillars & Healing Shrines!
  const addDungeonPortal = (spriteKey, tx, ty, dungeonRoom, label) => {
    const x = tx * TILE_SIZE;
    const y = ty * TILE_SIZE;
    const w = 144;
    const h = 144;
    props.push({
      kind: 'portal',
      spriteKey,
      x,
      y,
      w,
      h,
      footY: y + h - 8,
      label,
    });
    colliders.push({
      x: x + 14,
      y: y + 24,
      w: w - 28,
      h: h - 42,
      tag: 'portal',
    });
    doors.push({
      x: x + w / 2,
      y: y + h + 12,
      radius: 72,
      label: `Masuk Dungeon: ${label}`,
      buildingLabel: label,
      isDungeonPortal: true,
      targetRoom: dungeonRoom,
      targetDir: 'up',
    });
  };

  // Dungeon 1 — Gua Kristal Goblin (East Quarry)
  addDungeonPortal('dungeonPortal_crystal', 73, 21, 'dungeon_crystal', 'Gua Kristal (Lv.1+)');
  // Dungeon 2 — Ruang Bawah Tanah Bara (Southeast Ancient Ruins)
  addDungeonPortal('dungeonPortal_ember', 61, 68, 'dungeon_ember', 'Ruang Bara (Lv.2+)');
  // Dungeon 3 — Kuil Badai Kuno (Far Southeast Ruin Temple)
  addDungeonPortal('dungeonPortal_storm', 73, 68, 'dungeon_storm', 'Kuil Badai (Lv.3+)');

  // Southern Harbor Lighthouse
  {
    const lx = 33 * TILE_SIZE;
    const ly = 65 * TILE_SIZE;
    props.push({
      kind: 'building',
      spriteKey: 'lighthouse',
      x: lx,
      y: ly,
      w: 144,
      h: 240,
      footY: ly + 232,
      label: 'Mercusuar Pelabuhan',
    });
    colliders.push({ x: lx + 18, y: ly + 130, w: 108, h: 98, tag: 'lighthouse' });
  }

  // Ancient Ruin Pillars & Dungeon Torches
  const ruinPillarTiles = [
    [57, 53], [79, 53], [57, 77], [79, 77],
    [60, 67], [64, 67], [72, 67], [76, 67],
    [72, 20], [76, 20],
  ];
  for (const [tx, ty] of ruinPillarTiles) {
    addProp('ruinPillar', tx, ty, { ox: 10, oy: 36, w: 28, h: 28 });
  }
  const ruinTorchTiles = [[71, 24], [77, 24], [60, 71], [65, 71], [72, 71], [77, 71]];
  for (const [tx, ty] of ruinTorchTiles) {
    addProp('dungeonTorch', tx, ty, { ox: 10, oy: 24, w: 16, h: 16 });
  }

  // Two Outdoor Healing Shrines (Alun-Alun Northeast + Ancient Ruins Hub)
  const shrineTiles = [
    { tx: 34, ty: 25, label: 'Kristal Pemulihan Kota' },
    { tx: 68, ty: 56, label: 'Altar Pemulihan Reruntuhan' },
  ];
  for (const sh of shrineTiles) {
    addProp('healShrine', sh.tx, sh.ty, { ox: 10, oy: 30, w: 28, h: 24 });
    interactables.push({
      id: `shrine_${sh.tx}_${sh.ty}`,
      x: (sh.tx + 0.5) * TILE_SIZE,
      y: (sh.ty + 1.1) * TILE_SIZE,
      radius: 74,
      label: `Pulihkan HP (${sh.label})`,
      action: 'heal_shrine',
      color: '#34d399',
    });
  }

  // 8c. Mineable Crystal & Mineral Ore Veins (For Starter Pickaxe [2]!)
  const ORE_SPECS = {
    ore_iron: { name: 'Bijih Besi', maxHp: 3, coins: 18, xp: 15, color: '#cbd5e1' },
    ore_crystal: { name: 'Kristal Biru', maxHp: 4, coins: 34, xp: 26, color: '#38bdf8' },
    ore_gold: { name: 'Bijih Emas', maxHp: 5, coins: 55, xp: 40, color: '#f5c84c' },
    ore_aether: { name: 'Kristal Aether', maxHp: 6, coins: 85, xp: 62, color: '#c084fc' },
  };
  const orePlacements = [
    // East Crystal Quarry (easily reachable by walking east down Harbor Boulevard!)
    { tx: 58, ty: 24, type: 'ore_iron' },
    { tx: 61, ty: 22, type: 'ore_iron' },
    { tx: 64, ty: 18, type: 'ore_crystal' },
    { tx: 68, ty: 20, type: 'ore_crystal' },
    { tx: 60, ty: 34, type: 'ore_iron' },
    { tx: 58, ty: 40, type: 'ore_crystal' },
    { tx: 69, ty: 34, type: 'ore_gold' },
    { tx: 73, ty: 36, type: 'ore_crystal' },
    { tx: 76, ty: 42, type: 'ore_gold' },
    { tx: 71, ty: 44, type: 'ore_aether' },
    // Ruins Highlands & Southern Quarry Edge
    { tx: 58, ty: 57, type: 'ore_gold' },
    { tx: 75, ty: 56, type: 'ore_aether' },
    { tx: 77, ty: 61, type: 'ore_aether' },
    { tx: 46, ty: 58, type: 'ore_iron' },
  ];
  orePlacements.forEach((p, idx) => {
    const spec = ORE_SPECS[p.type];
    oreNodes.push({
      id: `outdoor_ore_${idx}`,
      type: p.type,
      name: spec.name,
      x: (p.tx + 0.5) * TILE_SIZE,
      y: (p.ty + 0.5) * TILE_SIZE,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      coins: spec.coins,
      xp: spec.xp,
      color: spec.color,
      respawnAt: 0,
      hitFlash: 0,
    });
  });

  // 9. Manicured Urban Park Trees & Perimeter Skyline Greenery
  const reservedRects = [
    { x0: 24, y0: 24, x1: 35, y1: 35 }, // Central Plaza
    { x0: 26, y0: 2, x1: 32, y1: 75 }, // North-South Boulevard
    { x0: 7, y0: 25, x1: 68, y1: 33 }, // East-West Boulevard & Quarry Road
    { x0: 60, y0: 30, x1: 68, y1: 66 }, // Quarry-Ruins Connector
    { x0: 30, y0: 59, x1: 68, y1: 66 }, // South-to-Ruins Avenue
    { x0: 19, y0: 16, x1: 27, y1: 25 }, // Balai Kota
    { x0: 36, y0: 20, x1: 44, y1: 28 }, // Kafe Kopi Senja
    { x0: 35, y0: 33, x1: 44, y1: 40 }, // Mart 24
    { x0: 18, y0: 39, x1: 30, y1: 47 }, // Apartemen + South Pier
    { x0: 9, y0: 31, x1: 15, y1: 39 }, // West Pier + Promenade
    { x0: 17, y0: 31, x1: 25, y1: 35 }, // Central Pier
    { x0: 22, y0: 8, x1: 36, y1: 14 }, // Metro Gate
    { x0: 32, y0: 11, x1: 41, y1: 18 }, // Pixel Zone Arcade
    { x0: 55, y0: 13, x1: 82, y1: 81 }, // Quarry & Ancient Ruins Zone
    { x0: 20, y0: 64, x1: 39, y1: 76 }, // Lighthouse & Deep-Sea Pier
  ];

  const isReserved = (tx, ty) =>
    reservedRects.some((r) => tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1);

  const occupiedTreeTiles = new Set();

  // Outer world border treeline
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      const isEdge = tx <= 1 || ty <= 1 || tx >= MAP_COLS - 2 || ty >= MAP_ROWS - 2;
      if (!isEdge) continue;
      if (getTile(tx, ty) !== TILE_TYPE.GRASS) continue;
      if ((tx + ty) % 2 === 0 || tx === 0 || ty === 0 || tx === MAP_COLS - 1 || ty === MAP_ROWS - 1) {
        addProp(ty < 28 ? 'pineTree' : 'oakTree', tx, ty, { ox: 10, oy: 24, w: 28, h: 20 });
        occupiedTreeTiles.add(`${tx},${ty}`);
      }
    }
  }

  // City parks & expanded outer woodlands
  for (let ty = 3; ty < MAP_ROWS - 3; ty += 1) {
    for (let tx = 3; tx < MAP_COLS - 3; tx += 1) {
      if (getTile(tx, ty) !== TILE_TYPE.GRASS) continue;
      if (isReserved(tx, ty)) continue;

      const hasNeighbor =
        occupiedTreeTiles.has(`${tx - 1},${ty}`) ||
        occupiedTreeTiles.has(`${tx},${ty - 1}`) ||
        occupiedTreeTiles.has(`${tx - 1},${ty - 1}`);

      const h = hash2D(tx, ty) % 100;
      if (!hasNeighbor && h < 14) {
        addProp(ty < 24 || tx > 50 ? 'pineTree' : 'oakTree', tx, ty, { ox: 10, oy: 26, w: 28, h: 18 });
        occupiedTreeTiles.add(`${tx},${ty}`);
      }
    }
  }

  // 10. Pre-bake static terrain into 4x4 chunk canvases (21x21 tiles = 1008x1008 each)
  const CHUNK_TILES = 21;
  const CHUNK_PX = CHUNK_TILES * TILE_SIZE;
  const CHUNKS_PER_AXIS = MAP_COLS / CHUNK_TILES;
  const terrainChunks = [];

  for (let cy = 0; cy < CHUNKS_PER_AXIS; cy += 1) {
    for (let cx = 0; cx < CHUNKS_PER_AXIS; cx += 1) {
      const c = document.createElement('canvas');
      c.width = CHUNK_PX;
      c.height = CHUNK_PX;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      for (let ly = 0; ly < CHUNK_TILES; ly += 1) {
        for (let lx = 0; lx < CHUNK_TILES; lx += 1) {
          const tx = cx * CHUNK_TILES + lx;
          const ty = cy * CHUNK_TILES + ly;
          const type = getTile(tx, ty);
          const v = hash2D(tx, ty);

          let tileImg;
          if (type === TILE_TYPE.GRASS) tileImg = atlas.tiles.grass[v % atlas.tiles.grass.length];
          else if (type === TILE_TYPE.ASPHALT_PLAIN) tileImg = atlas.tiles.asphaltPlain;
          else if (type === TILE_TYPE.ASPHALT_V) tileImg = atlas.tiles.asphaltV;
          else if (type === TILE_TYPE.ASPHALT_H) tileImg = atlas.tiles.asphaltH;
          else if (type === TILE_TYPE.CROSSWALK_V) tileImg = atlas.tiles.crosswalkV;
          else if (type === TILE_TYPE.CROSSWALK_H) tileImg = atlas.tiles.crosswalkH;
          else if (type === TILE_TYPE.SIDEWALK) tileImg = atlas.tiles.sidewalk;
          else if (type === TILE_TYPE.PLAZA) tileImg = atlas.tiles.plaza[v % atlas.tiles.plaza.length];
          else if (type === TILE_TYPE.WATER) tileImg = atlas.tiles.water[0];
          else if (type === TILE_TYPE.SEAWALL) tileImg = atlas.tiles.seawall;
          else if (type === TILE_TYPE.PIER) tileImg = atlas.tiles.pier;
          else if (type === TILE_TYPE.QUARRY) tileImg = atlas.tiles.quarryDirt;
          else if (type === TILE_TYPE.RUIN) tileImg = atlas.tiles.ruinStone;
          else tileImg = atlas.tiles.bridge;

          ctx.drawImage(tileImg, lx * TILE_SIZE, ly * TILE_SIZE);
        }
      }

      terrainChunks.push({ canvas: c, x: cx * CHUNK_PX, y: cy * CHUNK_PX, size: CHUNK_PX });
    }
  }

  // 11. Pre-bake outdoor expanded Minimap base (168x168)
  const minimapBase = document.createElement('canvas');
  minimapBase.width = MAP_COLS * 2;
  minimapBase.height = MAP_ROWS * 2;
  const mctx = minimapBase.getContext('2d');
  mctx.imageSmoothingEnabled = false;

  const miniColors = {
    [TILE_TYPE.GRASS]: '#457d42',
    [TILE_TYPE.ASPHALT_PLAIN]: '#333a47',
    [TILE_TYPE.ASPHALT_V]: '#333a47',
    [TILE_TYPE.ASPHALT_H]: '#333a47',
    [TILE_TYPE.CROSSWALK_V]: '#5a6475',
    [TILE_TYPE.CROSSWALK_H]: '#5a6475',
    [TILE_TYPE.SIDEWALK]: '#8d96a6',
    [TILE_TYPE.PLAZA]: '#b4b9c2',
    [TILE_TYPE.WATER]: '#236da8',
    [TILE_TYPE.SEAWALL]: '#6f7987',
    [TILE_TYPE.PIER]: '#a87042',
    [TILE_TYPE.BRIDGE]: '#6c7a8f',
    [TILE_TYPE.QUARRY]: '#7a6f62',
    [TILE_TYPE.RUIN]: '#58626e',
  };

  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      mctx.fillStyle = miniColors[getTile(tx, ty)] || '#457d42';
      mctx.fillRect(tx * 2, ty * 2, 2, 2);
    }
  }

  for (const p of props) {
    if (p.kind === 'building') {
      mctx.fillStyle = p.label ? '#e68c5c' : '#8592a6';
      mctx.fillRect(
        Math.round((p.x / WORLD_WIDTH) * minimapBase.width),
        Math.round((p.y / WORLD_HEIGHT) * minimapBase.height),
        Math.max(4, Math.round((p.w / WORLD_WIDTH) * minimapBase.width)),
        Math.max(4, Math.round((p.h / WORLD_HEIGHT) * minimapBase.height))
      );
    } else if (p.kind === 'portal') {
      mctx.fillStyle = '#c084fc';
      mctx.fillRect(
        Math.round((p.x / WORLD_WIDTH) * minimapBase.width),
        Math.round((p.y / WORLD_HEIGHT) * minimapBase.height),
        7,
        7
      );
    } else if (p.kind === 'fountain') {
      mctx.fillStyle = '#73d6ff';
      mctx.fillRect(
        Math.round((p.x / WORLD_WIDTH) * minimapBase.width),
        Math.round((p.y / WORLD_HEIGHT) * minimapBase.height),
        7,
        7
      );
    }
  }

  // Highlight ore quarry veins on minimap
  for (const ore of oreNodes) {
    mctx.fillStyle = ore.color || '#f5c84c';
    mctx.fillRect(
      Math.round((ore.x / WORLD_WIDTH) * minimapBase.width) - 1,
      Math.round((ore.y / WORLD_HEIGHT) * minimapBase.height) - 1,
      3,
      3
    );
  }

  // Highlight fishing piers with cyan dots on minimap
  for (const spot of fishingSpots) {
    mctx.fillStyle = '#5eead4';
    mctx.fillRect(
      Math.round((spot.x / WORLD_WIDTH) * minimapBase.width) - 2,
      Math.round((spot.y / WORLD_HEIGHT) * minimapBase.height) - 2,
      5,
      5
    );
  }

  function isBlocked(x, y, halfW = 13, halfH = 9) {
    const left = x - halfW;
    const right = x + halfW;
    const top = y - halfH;
    const bottom = y + halfH;

    if (left < TILE_SIZE * 1.5 || right > WORLD_WIDTH - TILE_SIZE * 1.5) return true;
    if (top < TILE_SIZE * 1.5 || bottom > WORLD_HEIGHT - TILE_SIZE * 1.5) return true;

    for (let i = 0; i < colliders.length; i += 1) {
      const c = colliders[i];
      if (left < c.x + c.w && right > c.x && top < c.y + c.h && bottom > c.y) {
        return true;
      }
    }
    return false;
  }

  function findFishableWater(x, y) {
    for (const spot of fishingSpots) {
      if (Math.hypot(x - spot.x, y - spot.y) <= 92) {
        return {
          spotName: spot.name,
          dir: spot.dir,
          bobberX: spot.bobberX,
          bobberY: spot.bobberY,
        };
      }
    }

    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    const currentTile = getTile(tx, ty);
    if (
      currentTile !== TILE_TYPE.PIER &&
      currentTile !== TILE_TYPE.SEAWALL &&
      currentTile !== TILE_TYPE.SIDEWALK
    ) {
      return null;
    }

    const dirs = [
      { dx: -1, dy: 0, dir: 'left' },
      { dx: 1, dy: 0, dir: 'right' },
      { dx: 0, dy: 1, dir: 'down' },
      { dx: 0, dy: -1, dir: 'up' },
    ];
    for (const d of dirs) {
      if (getTile(tx + d.dx, ty + d.dy) === TILE_TYPE.WATER) {
        const castDist = getTile(tx + d.dx * 2, ty + d.dy * 2) === TILE_TYPE.WATER ? 1.85 : 1.1;
        return {
          spotName: 'Tepi Kanal Pelabuhan',
          dir: d.dir,
          bobberX: (tx + 0.5 + d.dx * castDist) * TILE_SIZE,
          bobberY: (ty + 0.5 + d.dy * castDist) * TILE_SIZE,
        };
      }
    }
    return null;
  }

  function getZoneName(x, y) {
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    if (tx >= 55 && ty >= 50) return 'Lembah Reruntuhan & Dungeon';
    if (tx >= 55 && ty >= 12 && ty < 50) return 'Distrik Tambang Kristal';
    if (ty >= 63 && tx <= 40) return 'Tanjung Mercusuar & Laut Dalam';
    if (tx >= 24 && tx <= 35 && ty >= 24 && ty <= 35) return 'Alun-Alun Kota Eldoria';
    if (tx >= 22 && tx <= 37 && ty <= 15) return 'Gerbang Metro Utara';
    if (tx >= 35 && tx < 55 && ty >= 20 && ty <= 32) return 'Distrik Kafe Timur';
    if (tx >= 35 && tx < 55 && ty >= 33 && ty <= 42) return 'Kawasan Mart 24';
    if (tx <= 15 && ty >= 24 && ty <= 39) return 'Dermaga Pelabuhan Barat';
    if (tx >= 15 && tx <= 29 && ty >= 31 && ty <= 50) return 'Teluk & Dermaga Selatan';
    if (ty <= 22) return 'Taman Kota Utara';
    return 'Jalan Raya Kota Eldoria';
  }

  // 12. Animated Urban City Traffic (extended onto Quarry & South boulevards!)
  const cars = [
    { id: 'c1', type: 'taxi', axis: 'h', dir: 'right', x: 1840, y: 1418, min: 1720, max: 3040, speed: 108 },
    { id: 'c2', type: 'sedanRed', axis: 'h', dir: 'left', x: 2560, y: 1372, min: 1720, max: 3040, speed: 96 },
    { id: 'c3', type: 'vanCyan', axis: 'h', dir: 'right', x: 520, y: 1418, min: 420, max: 1120, speed: 88 },
    { id: 'c4', type: 'coupeWhite', axis: 'h', dir: 'left', x: 1020, y: 1372, min: 420, max: 1120, speed: 94 },
    { id: 'c5', type: 'taxi', axis: 'v', dir: 'down', x: 1372, y: 1800, min: 1720, max: 3320, speed: 102 },
    { id: 'c6', type: 'coupeWhite', axis: 'v', dir: 'up', x: 1456, y: 2920, min: 1720, max: 3320, speed: 92 },
    { id: 'c7', type: 'sedanRed', axis: 'v', dir: 'down', x: 1372, y: 240, min: 180, max: 1120, speed: 90 },
    { id: 'c8', type: 'vanCyan', axis: 'h', dir: 'right', x: 1800, y: 3002, min: 1580, max: 3020, speed: 94 },
  ];

  function updateTraffic(dt, actorsInOutdoor = []) {
    for (const car of cars) {
      let blocked = false;
      for (let i = 0; i < actorsInOutdoor.length; i += 1) {
        const a = actorsInOutdoor[i];
        if (!a) continue;
        const dx = a.x - car.x;
        const dy = a.y - car.y;
        if (car.dir === 'right' && dx > 0 && dx < 92 && Math.abs(dy) < 36) blocked = true;
        if (car.dir === 'left' && dx < 0 && dx > -92 && Math.abs(dy) < 36) blocked = true;
        if (car.dir === 'down' && dy > 0 && dy < 92 && Math.abs(dx) < 36) blocked = true;
        if (car.dir === 'up' && dy < 0 && dy > -92 && Math.abs(dx) < 36) blocked = true;
        if (blocked) break;
      }
      if (blocked) continue;

      if (car.axis === 'h') {
        if (car.dir === 'right') {
          car.x += car.speed * dt;
          if (car.x > car.max) car.x = car.min;
        } else {
          car.x -= car.speed * dt;
          if (car.x < car.min) car.x = car.max;
        }
      } else if (car.dir === 'down') {
        car.y += car.speed * dt;
        if (car.y > car.max) car.y = car.min;
      } else {
        car.y -= car.speed * dt;
        if (car.y < car.min) car.y = car.max;
      }
    }
  }

  return {
    id: 'outdoor',
    name: 'Kota Eldoria',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    tileSize: TILE_SIZE,
    tiles,
    props,
    colliders,
    doors,
    interactables,
    fishingSpots,
    oreNodes,
    cars,
    waterTileList,
    terrainChunks,
    minimapBase,
    isBlocked,
    findFishableWater,
    updateTraffic,
    getZoneName,
  };
}
