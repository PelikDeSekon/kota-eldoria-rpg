/**
 * Procedural Pixel-Matrix Art Engine for Kota Eldoria (Urban Harbor City RPG).
 * Generates 100% procedural urban terrain tiles, modern enterable city buildings,
 * indoor floors/walls/furniture, harbor piers, animated water/fountain, 4-dir sprites,
 * NPC portraits, and pixel fish icons with ZERO external image URLs.
 */

import { createDungeonAndWorldAssets } from './dungeonSprites.js';

export const PIXEL = 3; // 1 virtual pixel = 3x3 world px
export const TILE_PIXELS = 16;
export const TILE_SIZE = TILE_PIXELS * PIXEL; // 48x48 px per tile

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

export function renderMatrix(rows, palette, scale = PIXEL) {
  const height = rows.length;
  const width = rows[0].length;
  const { canvas, ctx } = createCanvas(width * scale, height * scale);

  for (let y = 0; y < height; y += 1) {
    const row = rows[y];
    for (let x = 0; x < width; x += 1) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return canvas;
}

export function shadeHex(hex, amount) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// ============================================================
// 1. URBAN & WATERFRONT TERRAIN TILES (16x16 -> 48x48 px)
// ============================================================

const PARK_GRASS_PALETTE = {
  g: '#53994a',
  h: '#64ad58',
  d: '#43823d',
  y: '#f5d76e',
  w: '#f7f4e8',
  b: '#7cc6f0',
};

const PARK_GRASS_MATRICES = [
  [
    'gggggggggggggggg',
    'gghggggggggggggg',
    'gggggdgggggghggg',
    'gggggggggggggggg',
    'gggggggggghggggg',
    'ggdggggggggggggg',
    'ggggggggggggdggg',
    'ggggghgggggggggg',
    'gggggggggggggggg',
    'gggggggggdgggggg',
    'gghggggggggggggg',
    'ggggggggggggghgg',
    'ggggdggggggggggg',
    'ggggggggggdggggg',
    'gggggggggggggggg',
    'ggghgggggggggggg',
  ],
  [
    'gggggggggggggggg',
    'gggggdgggggggggg',
    'gggwggggggghgggg',
    'ggwywggggggggggg',
    'gggwggggggggdggg',
    'ggggggggghhggggg',
    'gggggggggdgggggg',
    'gghggggggggggggg',
    'gggggdgggggggggg',
    'ggggggggggggbggg',
    'gggggggggggbwbgg',
    'ggghggggggggbggg',
    'gggdggggghgggggg',
    'gggggggggggggggg',
    'ggggggdggggggggg',
    'gggggggggggggggg',
  ],
];

const ASPHALT_PALETTE = {
  a: '#363d49',
  d: '#2c323d',
  l: '#434b59',
  y: '#ecc14b',
  w: '#dde3ec',
  c: '#566070',
};

const ASPHALT_PLAIN_MATRIX = [
  'aaalaaaaaaaaaada',
  'aaaaaaaaaaaaaaaa',
  'aaadaaaaaalaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaadaaa',
  'aalaaaaaaaaaaaaa',
  'aaaaaaaaaadaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaadaaaaaaaaaa',
  'aaaaaaaaaaalaaaa',
  'aaaaaaaaaaaaaaaa',
  'aadaaaaaalaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaadaa',
  'aaalaaaaaaaaaaaa',
  'aaaaaaaaadaaaaaa',
];

const ASPHALT_V_MATRIX = [
  'aaalaaaayaaaaada',
  'aaaaaaaayaaaaaaa',
  'aaadaaaayalaaaaa',
  'aaaaaaaayaaaaaaa',
  'aaaaaaaayaaadaaa',
  'aalaaaaaaaaaaaaa',
  'aaaaaaaaaadaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaadaayaaaaaaa',
  'aaaaaaaayaaalaaa',
  'aaaaaaaayaaaaaaa',
  'aadaaaaaylaaaaaa',
  'aaaaaaaayaaaaaaa',
  'aaaaaaaaaaaaadaa',
  'aaalaaaaaaaaaaaa',
  'aaaaaaaaadaaaaaa',
];

const ASPHALT_H_MATRIX = [
  'aaalaaaaaaaaaada',
  'aaaaaaaaaaaaaaaa',
  'aaadaaaaaalaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaadaaa',
  'aalaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'yyyyyaaaayyyyyaa',
  'yyyyyaaaayyyyyaa',
  'aaaaaaaaaaalaaaa',
  'aaaaaaaaaaaaaaaa',
  'aadaaaaaalaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaadaa',
  'aaalaaaaaaaaaaaa',
  'aaaaaaaaadaaaaaa',
];

const CROSSWALK_V_MATRIX = [
  'aaalaaaaaaaaaada',
  'awwwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwwa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'awwwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwwa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'awwwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwwa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'awwwwwwwwwwwwwwa',
  'awwwwwwwwwwwwwwa',
  'aaaaaaaaadaaaaaa',
];

const CROSSWALK_H_MATRIX = [
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
  'awwaawwaawwaawwa',
];

const SIDEWALK_PALETTE = {
  s: '#9ca5b2',
  l: '#b6bfc9',
  d: '#7f8896',
  m: '#666e7a',
};

const SIDEWALK_MATRIX = [
  'mmmmmmmmmmmmmmmm',
  'mllllllmlllllllm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mssssddmsssssddm',
  'mmmmmmmmmmmmmmmm',
  'mllllllmlllllllm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mlsssssmlssssssm',
  'mssssddmsssssddm',
];

const PLAZA_PALETTE = {
  m: '#757d8a',
  a: '#b7bcc4',
  h: '#cdd3dc',
  b: '#d6ccb4',
  d: '#98a0ad',
};

const PLAZA_MATRICES = [
  [
    'mmmmmmmmmmmmmmmm',
    'mhhhhhhmmbbbbbbm',
    'mhaaaaammbbbbbbm',
    'mhaaaaammbbbbbbm',
    'mhaaaaammbbbbbbm',
    'mhaaaaammbbbbbbm',
    'mhaadddmmbbbbbbm',
    'mmmmmmmmmmmmmmmm',
    'mmmmmmmmmmmmmmmm',
    'mbbbbbbmmhhhhhhm',
    'mbbbbbbmmhaaaaam',
    'mbbbbbbmmhaaaaam',
    'mbbbbbbmmhaaaaam',
    'mbbbbbbmmhaaaaam',
    'mbbbbbbmmhaadddm',
    'mmmmmmmmmmmmmmmm',
  ],
  [
    'mmmmmmmmmmmmmmmm',
    'mhhhhhhmmhhhhhhm',
    'mhaaaaammhaaaaam',
    'mhaaaaammhaaaaam',
    'mhaaaaammhaaaaam',
    'mhaaaaammhaaaaam',
    'mhaadddmmhaadddm',
    'mmmmmmmmmmmmmmmm',
    'mmmmmmmmmmmmmmmm',
    'mhhhhhhmmhhhhhhm',
    'mhaaaaammhaaaaam',
    'mhaaaaammhaaaaam',
    'mhaaaaammhaaaaam',
    'mhaaaaammhaaaaam',
    'mhaadddmmhaadddm',
    'mmmmmmmmmmmmmmmm',
  ],
];

const WATER_PALETTE = {
  w: '#236da8',
  d: '#1b588c',
  l: '#3286c4',
  s: '#6ec8f2',
  f: '#d9f4ff',
};

const WATER_MATRICES = [
  [
    'wwwwwwwwwwwwwwww',
    'wwlllwwwwwwwwddd',
    'wwwwwwsssfwwwwww',
    'wdddwwwwwwwwlllw',
    'wwwwwwwwwwwwwwww',
    'wwwwllwwwwwwdddw',
    'wwwwwsswwwwwwwww',
    'wwwwwwwwwwlllwww',
    'wddwwwwwwwwwwwww',
    'wwwwwwwlllwwwwww',
    'wwwwwwwwssfwwwww',
    'wwwdddwwwwwwwwww',
    'wwwwwwwwwwwwlllw',
    'wwllwwwwddwwwwww',
    'wwwsswwwwwwwwwww',
    'wwwwwwwwwwwwwwww',
  ],
  [
    'wwwwwwwwwwwwwwww',
    'wwwwlllwwwwwwwww',
    'ddddwwwwsssfwwww',
    'wwwwwwwwwwwwlllw',
    'wwwddwwwwwwwwwww',
    'wwwwwwllwwwwwwww',
    'wwwwwwwsswwwwddd',
    'wwwwwwwwwwwwlllw',
    'wwwwddwwwwwwwwww',
    'wwwwwwwwwlllwwww',
    'wwwwwwwwwwssfwww',
    'wwwwwdddwwwwwwww',
    'wllwwwwwwwwwwwww',
    'wwwwllwwwwddwwww',
    'wwwwwsswwwwwwwww',
    'wwwwwwwwwwwwwwww',
  ],
  [
    'wwwwwwwwwwwwwwww',
    'wwwwwwlllwwwwwww',
    'wwddwwwwwwsssfww',
    'llwwwwwwwwwwwwdd',
    'wwwwwddwwwwwwwww',
    'wwwwwwwwllwwwwww',
    'dwwwwwwwwsswwwww',
    'llwwwwwwwwwwwwdd',
    'wwwwwwddwwwwwwww',
    'lwwwwwwwwwwlllww',
    'sfwwwwwwwwwwssww',
    'wwwwwwwdddwwwwww',
    'wwwllwwwwwwwwwww',
    'wwwwwwllwwwwddww',
    'wwwwwwwsswwwwwww',
    'wwwwwwwwwwwwwwww',
  ],
];

const SEAWALL_PALETTE = {
  o: '#48515e',
  m: '#7d8896',
  l: '#a5b0bd',
  d: '#5f6875',
  y: '#e6bd53',
};

const SEAWALL_MATRIX = [
  'oooooooooooooooo',
  'llllllllllllllll',
  'mmmmmmmmmmmmmmmm',
  'mmmymmmmmmymmmmm',
  'mmmmmmmmmmmmmmmm',
  'dddddddddddddddd',
  'oooooooooooooooo',
  'llllllolllllllol',
  'mmmmmmommmmmmmom',
  'mmmmmmommmmmmmom',
  'dddddmomddddddom',
  'oooooooooooooooo',
  'llllllllllllllll',
  'mmmmmmmmmmmmmmmm',
  'dddddddddddddddd',
  'oooooooooooooooo',
];

const PIER_PALETTE = {
  k: '#3d2515',
  d: '#6b4326',
  m: '#915e38',
  l: '#b0794d',
  r: '#4f5866',
};

const PIER_MATRIX = [
  'kkkkkkkkkkkkkkkk',
  'kllmmmkllmmmkllm',
  'krmmmdkrmmmdkrmm',
  'kmmdddkmmdddkmmd',
  'kkkkkkkkkkkkkkkk',
  'kllmmmkllmmmkllm',
  'kmmdddkmmdddkmmd',
  'kmmdddkmmdddkmmd',
  'kkkkkkkkkkkkkkkk',
  'kllmmmkllmmmkllm',
  'kmmdddkmmdddkmmd',
  'kmmdddkmmdddkmmd',
  'kkkkkkkkkkkkkkkk',
  'krmmmdkrmmmdkrmm',
  'kdddddkdddddkddd',
  'kkkkkkkkkkkkkkkk',
];

const BRIDGE_PALETTE = {
  k: '#2e3642',
  d: '#525e70',
  m: '#728094',
  l: '#98a6b8',
  y: '#e8c152',
};

const BRIDGE_MATRIX = [
  'kkkkkkkkkkkkkkkk',
  'llllllllllllllll',
  'kmmmmmmmmmmmmmmk',
  'kddddddddddddddk',
  'kmmmmmmmmmmmmmmk',
  'kmmmmmmmmmmmmmmk',
  'kddddddddddddddk',
  'kmmyyyymmmyyyymk',
  'kmmyyyymmmyyyymk',
  'kddddddddddddddk',
  'kmmmmmmmmmmmmmmk',
  'kmmmmmmmmmmmmmmk',
  'kddddddddddddddk',
  'kmmmmmmmmmmmmmmk',
  'llllllllllllllll',
  'kkkkkkkkkkkkkkkk',
];

// ============================================================
// 2. INDOOR FLOOR & WALL TILES (16x16 -> 48x48 px)
// ============================================================

const FLOOR_CAFE_PALETTE = { k: '#5e3d24', m: '#8a5d3b', l: '#a6744c', d: '#754c2e' };
const FLOOR_CAFE_MATRIX = [
  'kkkkkkkkkkkkkkkk',
  'lllllllkmmmmmmmk',
  'mmmmmmmkdddddddk',
  'dddddddkmmmmmmmk',
  'kkkkkkkkkkkkkkkk',
  'mmmklllllllkmmmm',
  'dddkmmmmmmmkdddd',
  'mmmkdddddddkmmmm',
  'kkkkkkkkkkkkkkkk',
  'lllllllkmmmmmmmk',
  'mmmmmmmkdddddddk',
  'dddddddkmmmmmmmk',
  'kkkkkkkkkkkkkkkk',
  'mmmklllllllkmmmm',
  'dddkmmmmmmmkdddd',
  'mmmkdddddddkmmmm',
];

const FLOOR_MARBLE_PALETTE = { a: '#d9dde3', h: '#eceff4', b: '#495569', d: '#3c4657', m: '#9ba4b2' };
const FLOOR_MARBLE_MATRIX = [
  'hhhhhhhhbbbbbbbb',
  'haaaaaahbddddddm',
  'haaaaaahbddddddb',
  'haaaaaahbddddddb',
  'haaaaaahbddddddb',
  'haaaaaahbddddddb',
  'haaaaaahbddddddb',
  'mmmmmmmmbbbbbbbb',
  'bbbbbbbbhhhhhhhh',
  'bddddddbhaaaaaah',
  'bddddddbhaaaaaah',
  'bddddddbhaaaaaah',
  'bddddddbhaaaaaah',
  'bddddddbhaaaaaah',
  'bddddddbhaaaaaah',
  'bbbbbbbbmmmmmmmm',
];

const FLOOR_MART_PALETTE = { a: '#dce7eb', h: '#eef5f7', c: '#c2d8e0', m: '#9eb8c2' };
const FLOOR_MART_MATRIX = [
  'mmmmmmmmmmmmmmmm',
  'mhhhhhhmhhhhhhhm',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mccccccmcccccccm',
  'mmmmmmmmmmmmmmmm',
  'mhhhhhhmhhhhhhhm',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mhaaaaamhaaaaaam',
  'mccccccmcccccccm',
];

const FLOOR_APT_PALETTE = { k: '#47362b', m: '#6e5645', l: '#876b57', d: '#5c4637' };
const FLOOR_APT_MATRIX = FLOOR_CAFE_MATRIX;

const EXIT_MAT_PALETTE = {
  o: '#2e1d11',
  g: '#e6b84c',
  r: '#b53f47',
  d: '#8a2b32',
  w: '#fff3d4',
};

const EXIT_MAT_MATRIX = [
  '................',
  '.oooooooooooooo.',
  '.oggggggggggggo.',
  '.ogrrrrrrrrrrgo.',
  '.ogrddddddddrgo.',
  '.ogrdwwdwwddrgo.',
  '.ogrdwddwwddrgo.',
  '.ogrdwwdwwddrgo.',
  '.ogrddddddddrgo.',
  '.ogrrrrrrrrrrgo.',
  '.oggggggggggggo.',
  '.oooooooooooooo.',
  '................',
  '................',
  '................',
  '................',
];

function buildInteriorWallTile(topColor, midColor, trimColor, withWindow = false) {
  const { canvas, ctx } = createCanvas(TILE_SIZE, TILE_SIZE);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(0, 0, 16, 3, '#1f2530');
  px(0, 3, 16, 10, midColor);
  px(0, 3, 16, 2, topColor);
  px(0, 13, 16, 3, trimColor);
  px(0, 15, 16, 1, '#1f2530');

  if (withWindow) {
    px(2, 4, 12, 8, '#283242');
    px(3, 5, 10, 6, '#79c2eb');
    px(3, 5, 4, 3, '#bce8ff');
    px(3, 9, 10, 2, '#4d7ba3');
    px(7, 5, 2, 6, '#283242');
  }
  return canvas;
}

// ============================================================
// 3. URBAN PROPS, STREET FURNITURE & INDOOR FURNITURE
// ============================================================

const OAK_TREE_PALETTE = {
  o: '#1d3625',
  d: '#2c5934',
  m: '#3f7d44',
  l: '#5ca352',
  h: '#7ec468',
  t: '#5c3c24',
  b: '#7c5333',
  k: '#3d2514',
  s: 'rgba(18, 28, 20, 0.28)',
};

const OAK_TREE_MATRIX = [
  '.......oooooooo.........',
  '.....oohhhhhllloo.......',
  '....ohhhhlllllmmdo......',
  '...ohhhllllmmmmmmmo.....',
  '..ohhhlllmmllmmmmmmo....',
  '..ohlllmmllllmmmmmdo....',
  '.ohllmmmlllmmmmmmmddo...',
  '.olmmmmmmmmmmmllmmddo...',
  '.olmmmmmllmmmlllmmddo...',
  '.ommmmmlllmmmmmmmdddo...',
  '.ommmmmmllmmmmmmddddo...',
  '.odmmmmmmmmmmmmdddddo...',
  '..odmmmmmmmmmmdddddo....',
  '..ooddmmmmmmmdddddoo....',
  '...ooodddddddddddoo.....',
  '.....ooodddddddooo......',
  '.......ookbbtkoo........',
  '.........kbbtk..........',
  '.........kbbtk..........',
  '.........kbbtk..........',
  '........kkbbtkk.........',
  '.......skkbbtkks........',
  '......ssskbbtksss.......',
  '.......sssssssss........',
];

const PINE_TREE_PALETTE = {
  o: '#162d26',
  d: '#214a3c',
  m: '#2e6752',
  l: '#43886b',
  h: '#62aa85',
  t: '#5a3a24',
  b: '#784e31',
  k: '#382213',
  s: 'rgba(14, 24, 22, 0.28)',
};

const PINE_TREE_MATRIX = [
  '..........oo..........',
  '.........ohho.........',
  '........ohllmo........',
  '.......ohllmmmo.......',
  '......ohllmmmmdo......',
  '.......odmmmmmo.......',
  '......ohllmmmmmo......',
  '.....ohllmmmmmdmo.....',
  '....ohllmmmmmddddo....',
  '.....oodmmmmdddoo.....',
  '....ohllmmmmmmmmdo....',
  '...ohllmmmmmmmmddmo...',
  '..ohllmmmmmmmmdddddo..',
  '....oodmmmmmmdddooo...',
  '...ohllmmmmmmmmmmmdo..',
  '..ohllmmmmmmmmmmddmdo.',
  '.ohllmmmmmmmmmmddddddo',
  '..ooodddddddddddddooo.',
  '......ooodddddooo.....',
  '.........kbbtk........',
  '.........kbbtk........',
  '........skbbtks.......',
  '.......ssskbtsss......',
  '........sssssss.......',
];

const STREETLAMP_PALETTE = {
  o: '#1e242e',
  i: '#465063',
  h: '#6e7c94',
  g: '#ffd873',
  w: '#fff9d6',
  s: 'rgba(18, 22, 28, 0.28)',
};

const STREETLAMP_MATRIX = [
  '...oooooo...',
  '..oigwwwio..',
  '..oigwwwio..',
  '..oiaggggo..',
  '...oihhio...',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '....oiio....',
  '...oihhio...',
  '..oiiiiiio..',
  '..soooooos..',
  '...ssssss...',
];

const BENCH_PALETTE = {
  o: '#22262e',
  i: '#485261',
  w: '#9c683d',
  l: '#bd8555',
  d: '#704728',
  s: 'rgba(16, 20, 26, 0.24)',
};

const BENCH_MATRIX = [
  '................',
  '................',
  '................',
  '.oooooooooooooo.',
  '.ollllllllllllo.',
  '.owwwwwwwwwwwwo.',
  '.oddddddddddddo.',
  '.ooioooooooiooo.',
  '.ollllllllllllo.',
  '.owwwwwwwwwwwwo.',
  '.ooioooooooiooo.',
  '..oio......oio..',
  '..oio......oio..',
  '..soo......soo..',
  '..sss......sss..',
  '................',
];

const VENDING_PALETTE = {
  o: '#1d2430',
  b: '#3569b8',
  l: '#528be0',
  d: '#244a85',
  w: '#d9f0ff',
  r: '#e65555',
  g: '#4ec47d',
  y: '#f2ca52',
  k: '#2a303c',
  s: 'rgba(16, 20, 26, 0.28)',
};

const VENDING_MATRIX = [
  '..oooooooooooo..',
  '.ollllllllllllo.',
  '.olbbbbbbbbbblo.',
  '.obwwwwwwwbbbbo.',
  '.obwrgywrgbbbbo.',
  '.obwwwwwwwbbbbo.',
  '.obwgyrwgybbbbo.',
  '.obwwwwwwwbkybo.',
  '.obwrgwgyrbkkbo.',
  '.obwwwwwwwbbbbo.',
  '.odbbbbbbbbbbdo.',
  '.odbbkkkkkkbbdo.',
  '.odbbkkkkkkbbdo.',
  '.oddddddddddddo.',
  '..oooooooooooo..',
  '..ssssssssssss..',
];

const HYDRANT_PALETTE = {
  o: '#241b1c',
  r: '#cf3c43',
  l: '#eb5e65',
  d: '#96272c',
  m: '#cfd6e0',
  s: 'rgba(16, 18, 22, 0.26)',
};

const HYDRANT_MATRIX = [
  '................',
  '................',
  '......oooo......',
  '.....olrrro.....',
  '....oorrrroo....',
  '....omlrrrmo....',
  '.....olrrdo.....',
  '.....olrrdo.....',
  '.....olrrdo.....',
  '.....olrrdo.....',
  '....oorrrroo....',
  '....oddddddo....',
  '....soooooos....',
  '.....ssssss.....',
  '................',
  '................',
];

const BOLLARD_PALETTE = {
  o: '#1d222b',
  m: '#5a6475',
  l: '#838fa3',
  y: '#e8c152',
  s: 'rgba(16, 18, 24, 0.26)',
};

const BOLLARD_MATRIX = [
  '................',
  '................',
  '................',
  '................',
  '.....oooooo.....',
  '....ollmmmmo....',
  '....oyyyyyyo....',
  '.....olmmmo.....',
  '.....olmmmo.....',
  '.....olmmmo.....',
  '....oolmmmoo....',
  '....oooooooo....',
  '....ssssssss....',
  '................',
  '................',
  '................',
];

const FISHING_SIGN_PALETTE = {
  o: '#242b36',
  w: '#3a79c9',
  l: '#63a7f5',
  c: '#e8f4ff',
  p: '#7c5333',
  d: '#573820',
  s: 'rgba(16, 18, 24, 0.26)',
};

const FISHING_SIGN_MATRIX = [
  '................',
  '..oooooooooooo..',
  '.ollllllllllllo.',
  '.olwwwwwwwwwwlo.',
  '.olwwccwwcwwwlo.',
  '.olwcccccccwwlo.',
  '.olwwccwwcwwwlo.',
  '.olwwwwwwwwwwlo.',
  '..ooooopdooooo..',
  '.......pdo......',
  '.......pdo......',
  '.......pdo......',
  '......opdoo.....',
  '.....sooooos....',
  '......sssss.....',
  '................',
];

const PLANTER_PALETTE = {
  o: '#2e3440',
  c: '#9aa3b0',
  l: '#bcc5d1',
  d: '#707885',
  g: '#3f8746',
  h: '#67b85e',
  r: '#e66363',
  y: '#f2d057',
  s: 'rgba(16, 20, 24, 0.24)',
};

const PLANTER_MATRIX = [
  '................',
  '....oooooooo....',
  '...ohhhghhhho...',
  '..ohhyhghhrhho..',
  '..ogghgggghggo..',
  '..oooggggggooo..',
  '.oolllllllllloo.',
  '.olccccccccccco.',
  '.occcccccccccdo.',
  '.ocdddddddddddo.',
  '.oddddddddddddo.',
  '..oooooooooooo..',
  '..ssssssssssss..',
  '................',
  '................',
  '................',
];

const POTTED_PLANT_PALETTE = {
  o: '#1c2b22',
  g: '#2f6e45',
  l: '#4ea662',
  h: '#75c97a',
  p: '#b36640',
  d: '#804528',
  s: 'rgba(16, 18, 22, 0.22)',
};

const POTTED_PLANT_MATRIX = [
  '.....oo..oo.....',
  '...oohloohloo...',
  '..ohlggolgglho..',
  '...ogggoggggo...',
  '....ooggggoo....',
  '..oohlgggglhoo..',
  '...oggggggggo...',
  '....ooggogoo....',
  '....ooppppoo....',
  '....opppppdo....',
  '.....opppdo.....',
  '.....opdddo.....',
  '.....soooos.....',
  '......ssss......',
  '................',
  '................',
];

// ============================================================
// 4. PROCEDURAL PIXEL-ART FISH ICONS (16x16 -> 48x48 px)
// ============================================================

function makeFishMatrix(main, light, dark, fin, eye = '#141922') {
  const palette = { o: '#161b24', m: main, l: light, d: dark, f: fin, e: eye, w: '#ffffff' };
  const rows = [
    '................',
    '................',
    '.......ooo......',
    '......offfo.....',
    '.....ooolllo....',
    '..oooolllllmo...',
    '.offoollmmemmo..',
    '.offfommmdmmmo..',
    '.offoommmddmmo..',
    '..oooommdddoo...',
    '.....oooddo.....',
    '......offo......',
    '.......oo.......',
    '................',
    '................',
    '................',
  ];
  return renderMatrix(rows, palette, 3);
}

const CRAB_FISH_ICON = renderMatrix(
  [
    '................',
    '..oo........oo..',
    '.orra......arro.',
    '.oroo..oo..ooro.',
    '..oroorrrrooro..',
    '...orllllllro...',
    '..orrlerrrelro..',
    '..orrrrrrrrrro..',
    '..oddddddddddo..',
    '.oooddddddddooo.',
    '.oro.oo..oo.oro.',
    '.....oo..oo.....',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#1c1518', r: '#d94848', l: '#f2726b', d: '#9c2c2c', a: '#f59d7a', e: '#14171f' },
  3
);

const OCTOPUS_ICON = renderMatrix(
  [
    '................',
    '.....oooooo.....',
    '....ollllllo....',
    '...olllmmlllo...',
    '...olmmbbmmlo...',
    '...omemmmmemo...',
    '...ommmmmmmmo...',
    '....omddddmo....',
    '...omomddmomo...',
    '..omoomddmoomo..',
    '..om.om..mo.mo..',
    '..oo.oo..oo.oo..',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#181c2b', l: '#6aa4f2', m: '#3c74c9', d: '#274d8f', b: '#7ef2ff', e: '#12151f' },
  3
);

const LEGEND_DRAGON_ICON = renderMatrix(
  [
    '................',
    '...oo....ooo....',
    '..oyyo..oyyyo...',
    '...oyyoorrrro...',
    '....oyrrlllrro..',
    '..ooorrllrelro..',
    '.oyyorrrllrrro..',
    '.oyyoorrrrrrro..',
    '..ooyorrrddro...',
    '....ooyydddo....',
    '.....oooyyo.....',
    '.......ooo......',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#1c141c', r: '#e84364', l: '#ff7d95', d: '#a6213f', y: '#ffd452', e: '#141821' },
  3
);

const JUNK_BOOT_ICON = renderMatrix(
  [
    '................',
    '.....oooooo.....',
    '.....olmmmo.....',
    '.....olmmmo.....',
    '.....olmmmo.....',
    '.....olmmmo.....',
    '.....olmmmo.....',
    '.....olmmmo.....',
    '....oolmmmoo....',
    '...olmmmmmmmo...',
    '..olmmmmmmmmmo..',
    '..oddddddddddo..',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
  ],
  { o: '#1b1817', l: '#8c6b4d', m: '#6b5038', d: '#473424' },
  3
);

// ============================================================
// 5. ANIMATED CITY SQUARE FOUNTAIN & ENTERABLE URBAN BUILDINGS
// ============================================================

function buildFountainFrames() {
  const frames = [];
  const W = 48;
  const H = 48;

  for (let f = 0; f < 3; f += 1) {
    const { canvas, ctx } = createCanvas(W * PIXEL, H * PIXEL);
    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };

    px(4, 38, 40, 8, 'rgba(18, 22, 28, 0.25)');
    px(6, 44, 36, 3, 'rgba(18, 22, 28, 0.18)');

    // Sleek granite city fountain basin
    px(8, 12, 32, 30, '#3a424f');
    px(5, 16, 38, 22, '#3a424f');
    px(9, 13, 30, 28, '#9aa4b2');
    px(6, 17, 36, 20, '#9aa4b2');
    px(9, 13, 30, 3, '#d0d8e3');
    px(6, 17, 36, 2, '#bcc6d4');
    px(9, 36, 30, 5, '#6b7485');
    px(6, 33, 36, 4, '#778191');

    for (let x = 12; x <= 36; x += 6) {
      px(x, 36, 1, 5, '#505969');
    }

    // Illuminated cyan water pool
    px(10, 17, 28, 18, '#1e699e');
    px(8, 19, 32, 14, '#2983bf');
    px(10, 19, 28, 13, '#389cd9');

    const rippleOffset = f * 2;
    px(12 + (rippleOffset % 4), 21, 5, 1, '#85dcf7');
    px(30 - (rippleOffset % 4), 23, 5, 1, '#85dcf7');
    px(14, 29, 7, 1, f === 1 ? '#e0f8ff' : '#85dcf7');
    px(27, 30, 6, 1, f === 2 ? '#e0f8ff' : '#85dcf7');

    // Tiered modern spire
    px(20, 21, 8, 9, '#4c5666');
    px(21, 21, 6, 8, '#b4becb');
    px(21, 21, 2, 8, '#dce3ec');
    px(18, 18, 12, 4, '#3f4857');
    px(19, 18, 10, 3, '#c4cdd9');
    px(20, 18, 8, 1, '#7ae0ff');
    px(21, 10, 6, 9, '#3f4857');
    px(22, 10, 4, 8, '#cdd6e3');
    px(22, 10, 2, 8, '#e8eef5');
    px(22, 8, 4, 3, '#9aa4b2');

    // Animated water arcs
    const topY = 4 + (f === 1 ? -1 : 0);
    px(23, topY, 2, 5, '#9be6ff');
    px(23, topY + 1, 2, 2, '#ffffff');
    px(20, 6 + (f % 2), 3, 2, '#8cdff9');
    px(25, 6 + (f % 2), 3, 2, '#8cdff9');
    px(17, 9 + (f % 2), 3, 2, '#b9efff');
    px(28, 9 + (f % 2), 3, 2, '#b9efff');
    px(15, 13 + (f % 2), 2, 4, '#7fd6f5');
    px(31, 13 + (f % 2), 2, 4, '#7fd6f5');
    px(14, 18 + (f % 2), 2, 6, '#a9ebff');
    px(32, 18 + (f % 2), 2, 6, '#a9ebff');
    px(13, 24, 4, 1, '#e8fbff');
    px(31, 24, 4, 1, '#e8fbff');

    frames.push(canvas);
  }
  return frames;
}

/**
 * Generates modern pixel-art urban buildings (all enterable via highlighted front doors!).
 */
function buildUrbanBuilding(kind) {
  const specs = {
    cityHall: { tw: 6, th: 4 },
    cafe: { tw: 6, th: 4 },
    mart: { tw: 5, th: 4 },
    apartment: { tw: 5, th: 5 },
    arcade: { tw: 5, th: 4 },
    metroGate: { tw: 4, th: 3 },
  };
  const { tw, th } = specs[kind];
  const pw = tw * TILE_PIXELS;
  const ph = th * TILE_PIXELS;
  const { canvas, ctx } = createCanvas(pw * PIXEL, ph * PIXEL);

  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };

  if (kind === 'metroGate') {
    px(2, ph - 5, pw - 4, 5, 'rgba(15, 20, 28, 0.28)');
    px(4, 6, pw - 8, ph - 10, '#2a3240');
    px(5, 7, pw - 10, ph - 12, '#7d8a9c');
    px(5, 7, 5, ph - 12, '#9ca9ba');
    px(pw - 11, 7, 6, ph - 12, '#5c687a');
    // Illuminated modern top cornice
    px(2, 3, pw - 4, 6, '#2a3240');
    px(3, 4, pw - 6, 4, '#b5c1d1');
    px(4, 8, pw - 8, 2, '#f0c456');
    // Glass watch window & crest
    const cx = Math.floor(pw / 2);
    px(cx - 8, 15, 16, 9, '#242c38');
    px(cx - 7, 16, 14, 7, '#64c1eb');
    px(cx - 6, 17, 5, 3, '#c7f0ff');
    px(cx - 6, 28, 12, 10, '#284a82');
    px(cx - 4, 30, 8, 6, '#f0c456');
    return canvas;
  }

  // Ground shadow
  px(2, ph - 5, pw - 4, 5, 'rgba(15, 20, 28, 0.3)');

  if (kind === 'cityHall') {
    // Balai Kota Eldoria — sleek civic stone + glass tower
    px(3, 6, pw - 6, ph - 9, '#2b3442');
    px(4, 7, pw - 8, ph - 11, '#c9d1dc');
    px(4, 7, pw - 8, 5, '#e3e8f0');
    // Roof trim & clock pediment
    px(2, 4, pw - 4, 5, '#3b4a61');
    px(3, 5, pw - 6, 3, '#5c7394');
    const cx = Math.floor(pw / 2);
    px(cx - 12, 1, 24, 12, '#2b3442');
    px(cx - 11, 2, 22, 10, '#dde3ec');
    px(cx - 4, 4, 8, 8, '#2b3442');
    px(cx - 3, 5, 6, 6, '#f6e7c1');
    px(cx, 6, 1, 3, '#1e2530');
    px(cx, 8, 2, 1, '#1e2530');

    // Stone pillars
    for (const colX of [8, 22, pw - 26, pw - 12]) {
      px(colX, 15, 4, ph - 21, '#9ca6b5');
      px(colX, 15, 2, ph - 21, '#eef2f7');
    }
    // Tall glass civic windows
    for (const wx of [13, 28, pw - 38, pw - 23]) {
      px(wx, 18, 8, 14, '#243042');
      px(wx + 1, 19, 6, 12, '#69b4e3');
      px(wx + 2, 20, 2, 4, '#c7ecff');
      px(wx, 35, 8, 14, '#243042');
      px(wx + 1, 36, 6, 12, '#f5c767');
    }
    // Grand double glass entrance door
    px(cx - 10, ph - 23, 20, 20, '#222b38');
    px(cx - 9, ph - 22, 18, 18, '#66b9eb');
    px(cx - 1, ph - 22, 2, 18, '#222b38');
    px(cx - 7, ph - 20, 4, 5, '#cef2ff');
    px(cx + 3, ph - 20, 4, 5, '#cef2ff');
    // Illuminated door canopy
    px(cx - 13, ph - 25, 26, 3, '#335c9c');
    px(cx - 12, ph - 24, 24, 1, '#f0c456');
    return canvas;
  }

  if (kind === 'cafe') {
    // Kafe Kopi Senja — warm brick urban bistro with striped awning & coffee sign
    px(3, 8, pw - 6, ph - 11, '#2d1e1b');
    px(4, 9, pw - 8, ph - 13, '#b55d47'); // brick facade
    // Rooftop flat parapet & AC unit
    px(2, 4, pw - 4, 6, '#3a3438');
    px(3, 5, pw - 6, 4, '#6e656b');
    px(10, 1, 12, 6, '#485261');
    px(11, 2, 10, 4, '#8b97a8');
    px(13, 3, 3, 2, '#2d3540');

    // Brick texture lines
    for (let y = 13; y < ph - 8; y += 5) {
      px(5, y, pw - 10, 1, '#944735');
    }
    // Upper dark cafe signboard with warm gold coffee emblem
    const cx = Math.floor(pw / 2);
    px(cx - 22, 12, 44, 10, '#1e222b');
    px(cx - 21, 13, 42, 8, '#2e3542');
    px(cx - 18, 15, 7, 5, '#f2c95c'); // coffee cup icon
    px(cx - 11, 16, 2, 2, '#f2c95c');
    px(cx - 6, 16, 22, 2, '#f5ebd6'); // "KOPI SENJA" pixel bars
    px(cx - 6, 19, 16, 1, '#d9a441');

    // Striped emerald & cream awning
    for (let x = 6; x < pw - 6; x += 4) {
      const col = ((x - 6) / 4) % 2 === 0 ? '#2b7a52' : '#f2ead8';
      px(x, 24, 4, 8, col);
      px(x, 32, 4, 1, '#1c4d34');
    }

    // Large glowing cafe windows
    for (const wx of [9, pw - 31]) {
      px(wx, 35, 22, 18, '#29221f');
      px(wx + 1, 36, 20, 16, '#f7cd74');
      px(wx + 2, 37, 6, 6, '#fff3c4');
      px(wx + 10, 36, 2, 16, '#593927');
      px(wx + 1, 47, 20, 5, '#9e6238'); // window bar counter inside
    }

    // Center glass entrance door
    px(cx - 8, ph - 22, 16, 19, '#29201c');
    px(cx - 7, ph - 21, 14, 17, '#6b4228');
    px(cx - 5, ph - 19, 10, 10, '#f5c767');
    px(cx + 3, ph - 10, 2, 2, '#f0c456');
    return canvas;
  }

  if (kind === 'mart') {
    // Mart 24 & Toko Pancing — modern bright cyan-white urban convenience store
    px(3, 8, pw - 6, ph - 11, '#24303d');
    px(4, 9, pw - 8, ph - 13, '#e3edf2');
    // Flat roof + glowing cyan/amber convenience stripe
    px(2, 5, pw - 4, 6, '#283645');
    px(3, 6, pw - 6, 4, '#3d5166');
    px(4, 11, pw - 8, 6, '#1f9bb8');
    px(4, 17, pw - 8, 2, '#f09436');
    px(4, 19, pw - 8, 2, '#3cb371');

    // Illuminated "24" badge on marquee
    const cx = Math.floor(pw / 2);
    px(cx - 12, 10, 24, 11, '#182430');
    px(cx - 11, 11, 22, 9, '#23b5d3');
    px(cx - 7, 13, 5, 5, '#ffffff');
    px(cx + 2, 13, 5, 5, '#ffe073');

    // Wide bright storefront glass + automatic door
    px(8, 26, pw - 16, ph - 30, '#273545');
    px(9, 27, pw - 18, ph - 32, '#8ed8f2');
    px(10, 28, 12, 10, '#d8f6ff');
    // Shelves visible through storefront glass
    px(11, 42, 14, 12, '#4f8db8');
    px(pw - 25, 42, 14, 12, '#4f8db8');
    // Sliding automatic double door
    px(cx - 9, ph - 24, 18, 21, '#24303d');
    px(cx - 8, ph - 23, 16, 19, '#b8ecff');
    px(cx - 1, ph - 23, 2, 19, '#24303d');
    px(cx - 6, ph - 20, 4, 4, '#ffffff');
    return canvas;
  }

  if (kind === 'arcade') {
    // Pixel Zone Arcade — sleek slate facade with glowing amber & cyan pixel marquee
    px(3, 7, pw - 6, ph - 10, '#181e2b');
    px(4, 8, pw - 8, ph - 12, '#2d374a');
    px(4, 8, pw - 8, 4, '#3e4c66');
    // Illuminated cyan + gold rooftop neon strip
    px(2, 4, pw - 4, 5, '#1b2230');
    px(3, 5, pw - 6, 2, '#38d9c0');
    px(3, 7, pw - 6, 1, '#f5c84c');
    // Central pixel marquee with star emblem
    const cx = Math.floor(pw / 2);
    px(cx - 24, 11, 48, 12, '#141924');
    px(cx - 23, 12, 46, 10, '#222b3d');
    px(cx - 21, 14, 6, 6, '#f5c84c'); // pixel star badge
    px(cx - 19, 15, 2, 4, '#fff7cf');
    px(cx - 12, 15, 28, 2, '#5eead4'); // glowing title bar
    px(cx - 12, 19, 20, 1, '#f5c84c');
    // Display windows showing lit arcade cabinets inside
    for (const wx of [7, pw - 27]) {
      px(wx, 27, 20, 20, '#141924');
      px(wx + 1, 28, 18, 18, '#1e3547');
      px(wx + 3, 32, 6, 12, '#38bdf8');
      px(wx + 4, 34, 4, 4, '#e0f7ff');
      px(wx + 11, 32, 6, 12, '#f59e0b');
      px(wx + 12, 34, 4, 4, '#fff4c2');
    }
    // Glowing glass entrance door
    px(cx - 9, ph - 24, 18, 21, '#141924');
    px(cx - 8, ph - 23, 16, 19, '#48c9d9');
    px(cx - 1, ph - 23, 2, 19, '#141924');
    px(cx - 6, ph - 20, 4, 5, '#d6fbff');
    px(cx - 11, ph - 26, 22, 2, '#f5c84c');
    return canvas;
  }

  // Apartemen Pelabuhan (5x5 tiles = 240x240 px) — 3-story harbor residential mid-rise
  px(3, 6, pw - 6, ph - 9, '#262d38');
  px(4, 7, pw - 8, ph - 11, '#d9cfc0');
  px(4, 7, 4, ph - 11, '#ebe3d5');
  px(pw - 8, 7, 4, ph - 11, '#b8ad9c');
  // Roof terrace & skylight
  px(2, 4, pw - 4, 5, '#3b4554');
  px(3, 5, pw - 6, 3, '#68768a');
  px(12, 1, 20, 5, '#475569');
  px(14, 2, 16, 3, '#7bc8f2');

  // 2 upper floors of windows & balconies
  for (const floorY of [14, 34]) {
    for (const wx of [10, 32, 54]) {
      px(wx, floorY, 16, 14, '#2a3340');
      px(wx + 1, floorY + 1, 14, 11, floorY === 14 ? '#6db7e3' : '#f7cd74');
      px(wx + 2, floorY + 2, 5, 4, floorY === 14 ? '#c7ecff' : '#fff4c7');
      // Balcony railing
      px(wx - 1, floorY + 11, 18, 4, '#4c5766');
      px(wx, floorY + 12, 16, 2, '#7d8a9c');
    }
  }
  // Stone ground floor lobby + canopy + glass doors
  px(4, ph - 26, pw - 8, 22, '#697485');
  const cx = Math.floor(pw / 2);
  px(cx - 14, ph - 26, 28, 4, '#2f5c8f');
  px(cx - 13, ph - 25, 26, 2, '#f0c456');
  px(cx - 9, ph - 22, 18, 19, '#1f2630');
  px(cx - 8, ph - 21, 16, 17, '#75c4eb');
  px(cx - 1, ph - 21, 2, 17, '#1f2630');
  return canvas;
}

/**
 * Generates crisp pixel-grid indoor furniture sprites for the 4 enterable rooms.
 */
function buildFurniture(kind) {
  if (kind === 'cafeCounter') {
    const { canvas, ctx } = createCanvas(192, 60);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 5, 62, 14, '#291b12');
    px(2, 6, 60, 5, '#c9935f'); // wood bar top
    px(2, 11, 60, 7, '#7a4d2c'); // counter front
    for (let x = 8; x < 60; x += 8) px(x, 11, 1, 7, '#5c381f');
    // Espresso machine
    px(8, 1, 10, 8, '#363d4a');
    px(9, 2, 8, 5, '#aeb8c7');
    px(11, 3, 4, 2, '#5ce0a0');
    // Pastry glass display dome
    px(42, 2, 14, 7, '#344152');
    px(43, 3, 12, 5, '#b8ebff');
    px(45, 5, 3, 2, '#e69f4c');
    px(50, 5, 3, 2, '#e67575');
    return canvas;
  }

  if (kind === 'cafeTable') {
    const { canvas, ctx } = createCanvas(72, 60);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    // Left & right chairs
    px(1, 8, 5, 8, '#593822');
    px(18, 8, 5, 8, '#593822');
    // Table top & pedestal
    px(5, 4, 14, 10, '#2b1b12');
    px(6, 5, 12, 8, '#b57d4c');
    px(7, 6, 10, 6, '#cfa06e');
    px(10, 14, 4, 5, '#4f321e');
    // Two coffee cups
    px(8, 7, 2, 2, '#ffffff');
    px(14, 8, 2, 2, '#ffffff');
    return canvas;
  }

  if (kind === 'martShelf') {
    const { canvas, ctx } = createCanvas(144, 60);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 2, 46, 17, '#27313d');
    px(2, 3, 44, 15, '#c7d5e0');
    const items = ['#e04f5f', '#3b82f6', '#4ec47d', '#f5b841', '#f07855', '#38bdf8'];
    for (let row = 0; row < 3; row += 1) {
      const y = 4 + row * 5;
      px(3, y + 3, 42, 1, '#68798c');
      for (let i = 0; i < 10; i += 1) {
        px(4 + i * 4, y, 3, 3, items[(i + row * 2) % items.length]);
      }
    }
    return canvas;
  }

  if (kind === 'tackleRack') {
    const { canvas, ctx } = createCanvas(144, 66);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 2, 46, 19, '#1f2b38');
    px(2, 3, 44, 17, '#345270');
    px(4, 4, 40, 3, '#f0c456'); // header banner
    // Vertical displayed fishing rods (bamboo, carbon, gold!)
    const rodColors = ['#b38248', '#b38248', '#465466', '#465466', '#f2c94c', '#f2c94c'];
    for (let i = 0; i < 6; i += 1) {
      px(6 + i * 6, 8, 2, 11, rodColors[i]);
      px(5 + i * 6, 15, 4, 2, '#d8e3ed'); // reel
    }
    return canvas;
  }

  if (kind === 'martCounter') {
    const { canvas, ctx } = createCanvas(192, 60);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 5, 62, 14, '#1f2b38');
    px(2, 6, 60, 4, '#eef5f7');
    px(2, 10, 60, 8, '#239cb8');
    px(2, 14, 60, 2, '#f09436');
    // Cash register monitor
    px(26, 1, 10, 7, '#27303d');
    px(27, 2, 8, 4, '#7af0c2');
    return canvas;
  }

  if (kind === 'holoMap') {
    const { canvas, ctx } = createCanvas(144, 84);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(2, 4, 44, 22, '#242e3b');
    px(3, 5, 42, 20, '#6c7a8c');
    px(5, 7, 38, 16, '#183752');
    // Glowing miniature city roads & harbor water
    px(7, 9, 10, 12, '#34a3eb');
    px(17, 13, 24, 3, '#7be8ff');
    px(26, 8, 3, 14, '#7be8ff');
    px(25, 12, 5, 5, '#ffd452');
    return canvas;
  }

  if (kind === 'sofa') {
    const { canvas, ctx } = createCanvas(120, 54);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 2, 38, 15, '#192630');
    px(2, 3, 36, 6, '#2e6a7a');
    px(4, 9, 32, 7, '#3c8596');
    px(2, 6, 4, 10, '#245461');
    px(34, 6, 4, 10, '#245461');
    px(19, 9, 2, 7, '#245461');
    return canvas;
  }

  if (kind === 'aptBed') {
    const { canvas, ctx } = createCanvas(96, 108);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(2, 2, 28, 32, '#2e1f15');
    px(3, 3, 26, 6, '#7a4f30'); // headboard
    px(3, 9, 26, 24, '#f0eadc'); // mattress sheet
    px(5, 10, 9, 6, '#ffffff'); // pillow L
    px(18, 10, 9, 6, '#ffffff'); // pillow R
    px(3, 18, 26, 15, '#3b6ca8'); // cozy blanket
    px(3, 18, 26, 3, '#5889c4');
    return canvas;
  }

  if (kind === 'arcadeCabinet' || kind === 'arcadeCabinetAlt') {
    const { canvas, ctx } = createCanvas(54, 72);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    const body = kind === 'arcadeCabinet' ? '#2c5ba8' : '#b8424a';
    const bodyLight = kind === 'arcadeCabinet' ? '#497fd4' : '#db5c65';
    const screen = kind === 'arcadeCabinet' ? '#5eead4' : '#f5c84c';
    px(2, 1, 14, 22, '#141924');
    px(3, 2, 12, 20, body);
    px(3, 2, 12, 3, bodyLight);
    px(4, 3, 10, 2, '#fff5cc'); // marquee header
    px(4, 6, 10, 7, '#141b26'); // CRT bezel
    px(5, 7, 8, 5, screen); // glowing game screen
    px(6, 8, 3, 2, '#ffffff');
    px(3, 14, 12, 3, '#252d3b'); // control deck
    px(5, 14, 2, 2, '#ff5d73'); // joystick
    px(9, 15, 2, 1, '#f5c84c'); // buttons
    px(12, 15, 2, 1, '#5eead4');
    px(6, 19, 6, 2, '#19202b'); // coin slot
    return canvas;
  }

  // tvDesk
  const { canvas, ctx } = createCanvas(120, 60);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(2, 7, 36, 12, '#29201a');
  px(3, 8, 34, 6, '#8f6343');
  px(3, 14, 34, 4, '#63432c');
  // Widescreen pixel monitor
  px(10, 1, 20, 9, '#19202b');
  px(11, 2, 18, 7, '#4fa9eb');
  px(13, 4, 6, 3, '#a6e3ff');
  px(21, 5, 5, 2, '#f5d262');
  return canvas;
}

/**
 * Generates crisp 4-directional urban vehicle sprites (taxis, sedans, delivery vans).
 */
function buildCarSprites(mainColor, isTaxi = false) {
  const light = shadeHex(mainColor, 26);
  const dark = shadeHex(mainColor, -30);

  const makeHorizontal = (facingRight) => {
    const { canvas, ctx } = createCanvas(84, 48); // 28x16 virtual px
    const px = (x, y, w, h, c) => {
      const rx = facingRight ? x : 28 - x - w;
      ctx.fillStyle = c;
      ctx.fillRect(rx * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 13, 26, 3, 'rgba(12, 16, 22, 0.35)'); // shadow
    px(2, 5, 24, 9, '#1a202c'); // outline
    px(3, 6, 22, 7, mainColor);
    px(3, 6, 22, 2, light);
    px(3, 11, 22, 2, dark);
    // Cabin roof & glass windows
    px(7, 2, 13, 5, '#1a202c');
    px(8, 3, 11, 4, light);
    px(9, 4, 4, 3, '#7cd4f5');
    px(14, 4, 4, 3, '#a8e8ff');
    if (isTaxi) {
      px(11, 1, 5, 2, '#fff5b8'); // taxi roof sign
      px(6, 9, 16, 1, '#1f2530'); // checker stripe
      for (let sx = 6; sx < 22; sx += 2) px(sx, 9, 1, 1, '#fff5b8');
    }
    // Headlight (front = right side) & Taillight (back = left side)
    px(24, 7, 2, 3, '#fff6b8');
    px(2, 7, 2, 3, '#f04b53');
    // Wheels
    px(5, 11, 5, 4, '#1b2029');
    px(6, 12, 3, 2, '#9ca6b5');
    px(18, 11, 5, 4, '#1b2029');
    px(19, 12, 3, 2, '#9ca6b5');
    return canvas;
  };

  const makeVertical = (facingDown) => {
    const { canvas, ctx } = createCanvas(48, 78); // 16x26 virtual px
    const px = (x, y, w, h, c) => {
      const ry = facingDown ? y : 26 - y - h;
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, ry * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(1, 2, 14, 23, 'rgba(12, 16, 22, 0.32)');
    px(2, 1, 12, 23, '#1a202c');
    px(3, 2, 10, 21, mainColor);
    px(3, 2, 3, 21, light);
    px(11, 2, 2, 21, dark);
    // Roof & windshields
    px(4, 7, 8, 10, light);
    px(4, 15, 8, 4, '#8adbf7'); // front windshield
    px(4, 5, 8, 3, '#4c7fa3'); // rear window
    if (isTaxi) {
      px(5, 10, 6, 3, '#fff5b8');
    }
    // Front headlights (bottom when facingDown) & rear taillights (top)
    px(3, 22, 3, 2, '#fff6b8');
    px(10, 22, 3, 2, '#fff6b8');
    px(3, 2, 3, 2, '#f04b53');
    px(10, 2, 3, 2, '#f04b53');
    // Side wheels
    px(1, 5, 1, 4, '#1b2029');
    px(14, 5, 1, 4, '#1b2029');
    px(1, 16, 1, 4, '#1b2029');
    px(14, 16, 1, 4, '#1b2029');
    return canvas;
  };

  return {
    right: makeHorizontal(true),
    left: makeHorizontal(false),
    down: makeVertical(true),
    up: makeVertical(false),
  };
}

const LANTERN_FISH_ICON = renderMatrix(
  [
    '................',
    '.........ooo....',
    '........o.oyyo..',
    '.......o..oywy..',
    '.....oooo..oo...',
    '...oolllloo.....',
    '..ollmmmmemo....',
    '.oommddddmmo....',
    '.oommddddwww....',
    '..oomddddmmo....',
    '...ooddddoo.....',
    '.....oooo.......',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141926', l: '#4e679e', m: '#2d4170', d: '#1d2b4f', e: '#88e8ff', y: '#f5c84c', w: '#fffbe0' },
  3
);

const LEVIATHAN_FISH_ICON = renderMatrix(
  [
    '................',
    '....oo....ooo...',
    '...occo..ocyyo..',
    '..occccoocclyo..',
    '...ooccccllelo..',
    '..ooocclllccco..',
    '.oyyocccclccco..',
    '.oyyoocccddco...',
    '..ooyoccddoo....',
    '....ooyddo......',
    '.....oooyo......',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#101c26', c: '#22b8cf', l: '#6ef2ff', d: '#146e82', y: '#ffd452', e: '#ffffff' },
  3
);

// ============================================================
// 6. 4-DIRECTION ANIMATED CHARACTERS & LARGE NPC PORTRAITS
// ============================================================

export function buildCharacterSpriteSet(options) {
  const {
    tunic = '#3b82f6',
    hair = '#4a3121',
    skin = '#f0c49b',
    pants = '#3a4252',
    boots = '#4b301c',
    accent = '#e6bd53',
    hat = null,
    hatColor = '#7d8a99',
    plumeColor = '#d64545',
    beardColor = null,
    item = null,
  } = options;

  const tunicLight = shadeHex(tunic, 28);
  const tunicDark = shadeHex(tunic, -30);
  const hairDark = shadeHex(hair, -26);
  const skinDark = shadeHex(skin, -24);
  const outline = '#1b1d24';

  const dirs = ['down', 'up', 'left', 'right'];
  const sprites = {};

  for (const dir of dirs) {
    sprites[dir] = [0, 1, 2].map((frame) => {
      const { canvas, ctx } = createCanvas(16 * PIXEL, 20 * PIXEL);
      const px = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
      };

      const bob = frame === 0 ? 0 : -1;
      const stepL = frame === 1 ? -1 : frame === 2 ? 1 : 0;
      const stepR = -stepL;

      px(3, 18, 10, 2, 'rgba(15, 20, 26, 0.30)');
      px(4, 17, 8, 1, 'rgba(15, 20, 26, 0.18)');

      if (item === 'quiver' && dir !== 'up') {
        px(11, 8 + bob, 2, 6, '#6e4526');
        px(11, 7 + bob, 2, 1, '#e8e0cc');
      }

      if (dir === 'left' || dir === 'right') {
        const legFrontX = 6 + stepL;
        const legBackX = 6 + stepR;
        px(legBackX, 14, 3, 3, pants);
        px(legBackX, 16, 3, 2, boots);
        px(legFrontX, 14, 3, 3, shadeHex(pants, 15));
        px(legFrontX, 16, 3, 2, shadeHex(boots, 14));
      } else {
        px(5, 14 + (frame === 1 ? -1 : 0), 3, 3, pants);
        px(5, 16 + (frame === 1 ? -1 : 0), 3, 2, boots);
        px(8, 14 + (frame === 2 ? -1 : 0), 3, 3, pants);
        px(8, 16 + (frame === 2 ? -1 : 0), 3, 2, boots);
      }

      px(4, 9 + bob, 8, 6, outline);
      px(5, 9 + bob, 6, 5, tunic);
      px(5, 9 + bob, 3, 4, tunicLight);
      px(9, 10 + bob, 2, 4, tunicDark);

      px(5, 13 + bob, 6, 1, '#3b2618');
      if (dir !== 'up') {
        px(7, 13 + bob, 2, 1, accent);
      }

      if (item === 'apron' && dir !== 'up') {
        px(6, 11 + bob, 4, 4, '#f0e6d2');
        px(6, 11 + bob, 4, 1, '#d6c8ad');
      }
      if (hat === 'helm') {
        px(3, 9 + bob, 2, 3, '#b8c4d4');
        px(11, 9 + bob, 2, 3, '#9aa6b8');
      }

      if (dir === 'down' || dir === 'up') {
        px(3, 10 + bob + (frame === 1 ? 1 : 0), 2, 4, tunicDark);
        px(3, 13 + bob + (frame === 1 ? 1 : 0), 2, 1, skin);
        px(11, 10 + bob + (frame === 2 ? 1 : 0), 2, 4, tunicLight);
        px(11, 13 + bob + (frame === 2 ? 1 : 0), 2, 1, skin);
      } else {
        const armX = dir === 'right' ? 7 + stepR : 6 + stepL;
        px(armX, 10 + bob, 3, 4, tunicLight);
        px(armX, 13 + bob, 2, 1, skin);
      }

      px(4, 2 + bob, 8, 7, outline);
      px(5, 3 + bob, 6, 6, skin);
      px(5, 8 + bob, 6, 1, skinDark);

      if (dir === 'down') {
        px(4, 2 + bob, 8, 3, hair);
        px(5, 2 + bob, 6, 1, shadeHex(hair, 18));
        px(4, 4 + bob, 1, 3, hairDark);
        px(11, 4 + bob, 1, 3, hairDark);
        px(6, 6 + bob, 1, 2, '#1d222b');
        px(9, 6 + bob, 1, 2, '#1d222b');
        if (beardColor) {
          px(5, 7 + bob, 6, 2, beardColor);
          px(6, 9 + bob, 4, 1, beardColor);
        }
      } else if (dir === 'up') {
        px(4, 2 + bob, 8, 7, hair);
        px(5, 3 + bob, 6, 4, shadeHex(hair, 14));
        px(5, 7 + bob, 6, 2, hairDark);
      } else if (dir === 'left') {
        px(4, 2 + bob, 8, 3, hair);
        px(9, 4 + bob, 3, 5, hairDark);
        px(6, 6 + bob, 1, 2, '#1d222b');
        if (beardColor) px(5, 7 + bob, 3, 2, beardColor);
      } else if (dir === 'right') {
        px(4, 2 + bob, 8, 3, hair);
        px(4, 4 + bob, 3, 5, hairDark);
        px(9, 6 + bob, 1, 2, '#1d222b');
        if (beardColor) px(8, 7 + bob, 3, 2, beardColor);
      }

      if (hat === 'helm') {
        px(4, 2 + bob, 8, 4, hatColor);
        px(5, 2 + bob, 5, 2, '#d5dee8');
        px(7, 0 + bob, 2, 2, plumeColor);
      } else if (hat === 'elder') {
        px(4, 1 + bob, 8, 3, hatColor);
        px(3, 3 + bob, 10, 1, shadeHex(hatColor, -22));
      } else if (hat === 'bandana') {
        px(4, 2 + bob, 8, 2, hatColor);
        px(11, 3 + bob, 2, 2, shadeHex(hatColor, -18));
      } else if (hat === 'hood') {
        px(3, 1 + bob, 10, 4, hatColor);
        px(3, 4 + bob, 2, 5, shadeHex(hatColor, -20));
        px(11, 4 + bob, 2, 5, shadeHex(hatColor, -20));
        if (dir === 'up') px(4, 2 + bob, 8, 8, hatColor);
      } else if (hat === 'visor') {
        px(4, 1 + bob, 8, 3, hatColor);
        px(3, 3 + bob, 10, 1, '#e8f4ff');
      }

      if (item === 'staff') {
        const sx = dir === 'left' ? 2 : 13;
        px(sx, 5 + bob, 1, 12, '#734a28');
        px(sx, 4 + bob, 2, 2, '#f0c456');
      } else if (item === 'spear') {
        const sx = dir === 'left' ? 2 : 13;
        px(sx, 3 + bob, 1, 14, '#6b4528');
        px(sx - 1, 1 + bob, 3, 3, '#cfd8e3');
      }

      return canvas;
    });
  }

  return sprites;
}

const PORTRAIT_DATA = {
  pemandu_desa: {
    palette: {
      b: '#233342', g: '#2e4457', o: '#1b1b22', h: '#7c5333', l: '#a37146',
      s: '#f0c49b', d: '#d4a177', w: '#e8e8e4', c: '#c2c5c8', e: '#1f2630',
      r: '#c98e2c', y: '#e8b654', t: '#2d7a53',
    },
    rows: [
      'bbbbbbbbbbbbbbbbbbbbbbbb',
      'bggggggggggggggggggggggb',
      'bggggggooooooooooggggggb',
      'bgggggoolllllllloogggggb',
      'bggggolllhhhhhhhlloggggb',
      'bgggohhhhhhhhhhhhhhogggb',
      'bgggoooowwwwwwwwoooogggb',
      'bggggowwsssssssswwoggggb',
      'bggggowsssssssssswoggggb',
      'bggggowsseessseeswoggggb',
      'bggggowsssesssssewoggggb',
      'bggggowsssdsssdsswoggggb',
      'bggggowwsssssssswwoggggb',
      'bggggowwwcwwwwcwwwoggggb',
      'bgggggowwwwwwwwwwogggggb',
      'bgggggoccwwwwwwccogggggb',
      'bggggoooccwwwwccoooggggb',
      'bggoorrrroccccorrrrooggb',
      'bgoorryyrrrooorryyrroogb',
      'bgorrrryyrrtttrryyrrrogb',
      'bgorrrrrrrytttyrrrrrrogb',
      'bgorrrrrrrytttyrrrrrrogb',
      'bgoooooooooooooooooooogb',
      'bbbbbbbbbbbbbbbbbbbbbbbb',
    ],
  },
  penjaga_gerbang: {
    palette: {
      b: '#1d293b', g: '#293a54', o: '#151821', p: '#d4424b', q: '#f06a6a',
      m: '#9ba6b5', l: '#cfd8e3', d: '#697485', s: '#ebc098', e: '#1b222e',
      c: '#2e5da8', y: '#e6bd53',
    },
    rows: [
      'bbbbbbbbbbbbbbbbbbbbbbbb',
      'bgggggggggoooogggggggggb',
      'bggggggggoqqppoogggggggb',
      'bgggggggoqqppppogggggggb',
      'bggggggoollllllooggggggb',
      'bgggggollmmmmmmllogggggb',
      'bggggolmmmmmmmmmmloggggb',
      'bggggolmmddddddmmloggggb',
      'bggggomdssssssssdmoggggb',
      'bggggomdsseesseedmoggggb',
      'bggggomdssessssedmoggggb',
      'bggggomdssssssssdmoggggb',
      'bggggomddssddssddmoggggb',
      'bgggggomdssssssdmogggggb',
      'bgggggoomddddddmoogggggb',
      'bgggooollmddddmllooogggb',
      'bgoolllmmoccccommllloogb',
      'bgollmmmoccyycccommmlogb',
      'bgommmddoccyycccodmmmogb',
      'bgomddddoccccccccddmmogb',
      'bgodddddoccccccccdddmogb',
      'bgodddddoccccccccdddmogb',
      'bgoooooooooooooooooooogb',
      'bbbbbbbbbbbbbbbbbbbbbbbb',
    ],
  },
  pedagang: {
    palette: {
      b: '#362127', g: '#4c2e36', o: '#1b171b', r: '#c94148', q: '#e8686d',
      h: '#593320', k: '#7d4a2e', s: '#f3c8a2', d: '#db9f79', p: '#e88b8b',
      e: '#1e222a', v: '#2d8a5b', l: '#47ad76', w: '#f5ecd9', y: '#f0c456',
    },
    rows: [
      'bbbbbbbbbbbbbbbbbbbbbbbb',
      'bggggggggggggggggggggggb',
      'bggggggooooooooooggggggb',
      'bgggggoqqrrrrrrqqogggggb',
      'bggggoqrrrrrrrrrrqoggggb',
      'bggggorrrkkkkkkrrroggggb',
      'bgggokkkksssssskkkkogggb',
      'bgggokkhsssssssskhkogggb',
      'bgggokhsssssssssskhogggb',
      'bgggokhsseessseeshkogggb',
      'bgggokhssessssseshkogggb',
      'bgggokhsppsssspsshkogggb',
      'bgggokhssssddsssskhogggb',
      'bgggokhhsssssssshhkogggb',
      'bggggokhhsssssshhkoggggb',
      'bgggggookhsssskhkooggggb',
      'bggggoovvoowwoovvooggggb',
      'bggoovvllowwwwollvvooggb',
      'bgoovvllowwyywwollvvoogb',
      'bgovvlllowwwwwwolllvvogb',
      'bgovvvvvowwwwwwovvvvvogb',
      'bgovvvvvowwwwwwovvvvvogb',
      'bgoooooooooooooooooooogb',
      'bbbbbbbbbbbbbbbbbbbbbbbb',
    ],
  },
  petualang: {
    palette: {
      b: '#1b2e26', g: '#254236', o: '#141c18', c: '#2d6e4c', l: '#469468',
      d: '#1d4d35', h: '#3e2d24', s: '#e8bc96', k: '#c7956f', e: '#1a2029',
      a: '#d98a2b', y: '#f0b354', w: '#5c3c24',
    },
    rows: [
      'bbbbbbbbbbbbbbbbbbbbbbbb',
      'bggggggggggggggggggggggb',
      'bggggggooooooooooggggggb',
      'bgggggoolllllllloogggggb',
      'bggggollcccccccccllogggb',
      'bgggollccddddddccclloggb',
      'bgggolcdhhhhhhhhdclogggb',
      'bgggolchhsssssshhclogggb',
      'bgggolchssssssssshcloggb',
      'bgggolchsseesseeshcloggb',
      'bgggolchssesssssehcloggb',
      'bgggolchssssssssshcloggb',
      'bgggolchssskksssshcloggb',
      'bgggolcdhssssssshdcloggb',
      'bgggoolcdsssssssdclooggb',
      'bgggoooaayyyyyyaaooooggb',
      'bgoolccaaaaayaaaaccloogb',
      'bgolccddaaayaaaaddcclogb',
      'bgolccdddowwwwodddcclogb',
      'bgocccdddowwwwodddcccogb',
      'bgocccdddowwwwodddcccogb',
      'bgoddddddowwwwoddddddogb',
      'bgoooooooooooooooooooogb',
      'bbbbbbbbbbbbbbbbbbbbbbbb',
    ],
  },
  kasir_mart: {
    palette: {
      b: '#182b3a', g: '#203d52', o: '#141a24', c: '#22a6c4', l: '#62d4ed',
      w: '#f0f7fa', h: '#362a24', s: '#f0c49b', d: '#d49d74', e: '#1a2029',
      a: '#f09436',
    },
    rows: [
      'bbbbbbbbbbbbbbbbbbbbbbbb',
      'bggggggggggggggggggggggb',
      'bggggggooooooooooggggggb',
      'bgggggoolllllllloogggggb',
      'bggggollcccccccccllogggb',
      'bgggoowwwwwwwwwwwwoogggb',
      'bggggohhhsssssshhhoggggb',
      'bggggohhsssssssshhoggggb',
      'bggggohssssssssssshogggb',
      'bggggohsseessseesshogggb',
      'bggggohssessssseshhogggb',
      'bggggohssssssssssshogggb',
      'bggggohssssddssssshogggb',
      'bgggggohsssssssshhoggggb',
      'bggggggoohssssshoogggggb',
      'bggggooocowwwwocoooggggb',
      'bggooccllowwwwollccooggb',
      'bgoocclllowaaawollccoogb',
      'bgoccllllowwwwwoollccogb',
      'bgoccccccowwwwwocccccogb',
      'bgoccccccowwwwwocccccogb',
      'bgoccccccowwwwwocccccogb',
      'bgoooooooooooooooooooogb',
      'bbbbbbbbbbbbbbbbbbbbbbbb',
    ],
  },
};

export const NPC_SPRITE_CONFIGS = {
  pemandu_desa: {
    tunic: '#c98e2c', hair: '#d9dad7', skin: '#f0c49b', pants: '#4c4338',
    boots: '#523420', accent: '#2d7a53', hat: 'elder', hatColor: '#7c5333',
    beardColor: '#e4e5e0', item: 'staff',
  },
  penjaga_gerbang: {
    tunic: '#2e5da8', hair: '#4a3728', skin: '#ebc098', pants: '#444c5c',
    boots: '#3b424f', accent: '#e6bd53', hat: 'helm', hatColor: '#9ba6b5',
    plumeColor: '#d4424b', item: 'spear',
  },
  pedagang: {
    tunic: '#2d8a5b', hair: '#5c3420', skin: '#f3c8a2', pants: '#573c2e',
    boots: '#4f301e', accent: '#f0c456', hat: 'bandana', hatColor: '#c94148',
    item: 'apron',
  },
  petualang: {
    tunic: '#2d6e4c', hair: '#3e2d24', skin: '#e8bc96', pants: '#4a392a',
    boots: '#3d281a', accent: '#d98a2b', hat: 'hood', hatColor: '#2d6e4c',
    item: 'quiver',
  },
  kasir_mart: {
    tunic: '#22a6c4', hair: '#362a24', skin: '#f0c49b', pants: '#344152',
    boots: '#29303b', accent: '#f09436', hat: 'visor', hatColor: '#22a6c4',
    item: 'apron',
  },
};

export function createAssetAtlas() {
  const playerSpriteCache = new Map();

  const atlas = {
    tiles: {
      grass: PARK_GRASS_MATRICES.map((m) => renderMatrix(m, PARK_GRASS_PALETTE, PIXEL)),
      asphaltPlain: renderMatrix(ASPHALT_PLAIN_MATRIX, ASPHALT_PALETTE, PIXEL),
      asphaltV: renderMatrix(ASPHALT_V_MATRIX, ASPHALT_PALETTE, PIXEL),
      asphaltH: renderMatrix(ASPHALT_H_MATRIX, ASPHALT_PALETTE, PIXEL),
      crosswalkV: renderMatrix(CROSSWALK_V_MATRIX, ASPHALT_PALETTE, PIXEL),
      crosswalkH: renderMatrix(CROSSWALK_H_MATRIX, ASPHALT_PALETTE, PIXEL),
      sidewalk: renderMatrix(SIDEWALK_MATRIX, SIDEWALK_PALETTE, PIXEL),
      plaza: PLAZA_MATRICES.map((m) => renderMatrix(m, PLAZA_PALETTE, PIXEL)),
      water: WATER_MATRICES.map((m) => renderMatrix(m, WATER_PALETTE, PIXEL)),
      seawall: renderMatrix(SEAWALL_MATRIX, SEAWALL_PALETTE, PIXEL),
      pier: renderMatrix(PIER_MATRIX, PIER_PALETTE, PIXEL),
      bridge: renderMatrix(BRIDGE_MATRIX, BRIDGE_PALETTE, PIXEL),
      // Indoor tiles
      floorCafe: renderMatrix(FLOOR_CAFE_MATRIX, FLOOR_CAFE_PALETTE, PIXEL),
      floorMarble: renderMatrix(FLOOR_MARBLE_MATRIX, FLOOR_MARBLE_PALETTE, PIXEL),
      floorMart: renderMatrix(FLOOR_MART_MATRIX, FLOOR_MART_PALETTE, PIXEL),
      floorApt: renderMatrix(FLOOR_APT_MATRIX, FLOOR_APT_PALETTE, PIXEL),
      floorArcade: renderMatrix(
        FLOOR_MARBLE_MATRIX,
        { a: '#242e3e', h: '#2e3b4f', b: '#1b2330', d: '#161c26', m: '#34495e' },
        PIXEL
      ),
      exitMat: renderMatrix(EXIT_MAT_MATRIX, EXIT_MAT_PALETTE, PIXEL),
      wallCafe: buildInteriorWallTile('#8c4938', '#733b2c', '#4a2b1d', false),
      wallCafeWin: buildInteriorWallTile('#8c4938', '#733b2c', '#4a2b1d', true),
      wallHall: buildInteriorWallTile('#7c8ca3', '#5f6f85', '#3d4859', false),
      wallHallWin: buildInteriorWallTile('#7c8ca3', '#5f6f85', '#3d4859', true),
      wallMart: buildInteriorWallTile('#47b6cf', '#dce8ed', '#258ea6', false),
      wallMartWin: buildInteriorWallTile('#47b6cf', '#dce8ed', '#258ea6', true),
      wallApt: buildInteriorWallTile('#a69b8d', '#877d70', '#54463b', false),
      wallAptWin: buildInteriorWallTile('#a69b8d', '#877d70', '#54463b', true),
      wallArcade: buildInteriorWallTile('#38d9c0', '#232c3d', '#f0c456', false),
      wallArcadeWin: buildInteriorWallTile('#38d9c0', '#232c3d', '#f0c456', true),
    },
    props: {
      oakTree: renderMatrix(OAK_TREE_MATRIX, OAK_TREE_PALETTE, PIXEL),
      pineTree: renderMatrix(PINE_TREE_MATRIX, PINE_TREE_PALETTE, PIXEL),
      streetLamp: renderMatrix(STREETLAMP_MATRIX, STREETLAMP_PALETTE, PIXEL),
      bench: renderMatrix(BENCH_MATRIX, BENCH_PALETTE, PIXEL),
      vendingMachine: renderMatrix(VENDING_MATRIX, VENDING_PALETTE, PIXEL),
      hydrant: renderMatrix(HYDRANT_MATRIX, HYDRANT_PALETTE, PIXEL),
      bollard: renderMatrix(BOLLARD_MATRIX, BOLLARD_PALETTE, PIXEL),
      fishingSign: renderMatrix(FISHING_SIGN_MATRIX, FISHING_SIGN_PALETTE, PIXEL),
      planter: renderMatrix(PLANTER_MATRIX, PLANTER_PALETTE, PIXEL),
      pottedPlant: renderMatrix(POTTED_PLANT_MATRIX, POTTED_PLANT_PALETTE, PIXEL),
      fountain: buildFountainFrames(),
      // Indoor furniture
      cafeCounter: buildFurniture('cafeCounter'),
      cafeTable: buildFurniture('cafeTable'),
      martShelf: buildFurniture('martShelf'),
      tackleRack: buildFurniture('tackleRack'),
      martCounter: buildFurniture('martCounter'),
      holoMap: buildFurniture('holoMap'),
      sofa: buildFurniture('sofa'),
      aptBed: buildFurniture('aptBed'),
      tvDesk: buildFurniture('tvDesk'),
      arcadeCabinet: buildFurniture('arcadeCabinet'),
      arcadeCabinetAlt: buildFurniture('arcadeCabinetAlt'),
    },
    buildings: {
      cityHall: buildUrbanBuilding('cityHall'),
      cafe: buildUrbanBuilding('cafe'),
      mart: buildUrbanBuilding('mart'),
      apartment: buildUrbanBuilding('apartment'),
      arcade: buildUrbanBuilding('arcade'),
      metroGate: buildUrbanBuilding('metroGate'),
    },
    cars: {
      taxi: buildCarSprites('#eab308', true),
      sedanRed: buildCarSprites('#d94b52', false),
      vanCyan: buildCarSprites('#259bb8', false),
      coupeWhite: buildCarSprites('#dce3ec', false),
    },
    fishIcons: {
      fish_silver: makeFishMatrix('#8ca4bd', '#c7dcf0', '#5b728a', '#6d8aa8'),
      fish_green: makeFishMatrix('#459c62', '#78cc8e', '#2d6e43', '#5cb875'),
      fish_coral: makeFishMatrix('#e0635a', '#f7958b', '#a83c34', '#f2a96b'),
      fish_cyan: makeFishMatrix('#33b0d4', '#7ce6ff', '#1e7794', '#69d2ff'),
      fish_gold: makeFishMatrix('#f0b530', '#ffe37a', '#b87d14', '#ff9b42'),
      fish_crab: CRAB_FISH_ICON,
      fish_octopus: OCTOPUS_ICON,
      fish_legend: LEGEND_DRAGON_ICON,
      fish_lantern: LANTERN_FISH_ICON,
      fish_leviathan: LEVIATHAN_FISH_ICON,
      junk_boot: JUNK_BOOT_ICON,
    },
    npcs: {},
    portraits: {},
    getPlayerSprites(colorHex) {
      const key = String(colorHex || '#3b82f6').toLowerCase();
      if (!playerSpriteCache.has(key)) {
        playerSpriteCache.set(
          key,
          buildCharacterSpriteSet({
            tunic: key,
            hair: '#4a3121',
            skin: '#f0c49b',
            pants: '#363f4f',
            boots: '#3d3028',
            accent: '#f0c456',
          })
        );
      }
      return playerSpriteCache.get(key);
    },
  };

  const extraAssets = createDungeonAndWorldAssets();
  Object.assign(atlas.tiles, extraAssets.tiles);
  Object.assign(atlas.props, extraAssets.props);
  atlas.handItems = extraAssets.handItems;
  atlas.ores = extraAssets.ores;
  atlas.monsters = extraAssets.monsters;

  for (const [id, cfg] of Object.entries(NPC_SPRITE_CONFIGS)) {
    atlas.npcs[id] = buildCharacterSpriteSet(cfg);
  }
  for (const [id, data] of Object.entries(PORTRAIT_DATA)) {
    atlas.portraits[id] = renderMatrix(data.rows, data.palette, 4);
  }

  return atlas;
}
