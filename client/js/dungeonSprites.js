/**
 * Procedural Pixel-Art Sprites for Kota Eldoria v3.0 Expansion:
 * - Starter Pack Hand Items (Fishing Rod, Mining Pickaxe, 4 Elemental Blades)
 * - Quarry, Ancient Ruin, & 3 Dungeon Tile Themes
 * - Mineable Ore Veins (Iron, Crystal, Gold, Aether)
 * - Dungeon Portals, Lighthouse, Ruin Pillars, Treasure Chests, & Healing Shrines
 * - 6 Dungeon Monsters & 3 Giant Dungeon Bosses (100% Canvas pixel art, zero external URLs)
 */

const PIXEL = 3;

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function renderMatrix(rows, palette, scale = PIXEL) {
  const h = rows.length;
  const w = rows[0].length;
  const { canvas, ctx } = createCanvas(w * scale, h * scale);
  for (let y = 0; y < h; y += 1) {
    const row = rows[y];
    for (let x = 0; x < w; x += 1) {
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

// =========================================================================
// 1. NEW WORLD & DUNGEON TILES (16x16 -> 48x48 px)
// =========================================================================

function buildQuarryTile() {
  const rows = [
    'bbbbbbdbbbbbbbdb',
    'bllbbddbbbbbllbb',
    'blbbbbbdbbbbbbbb',
    'bbdbbbbbbbbbdbbb',
    'bbbbbbbbddbbbbbb',
    'bbbbllbbbbbbdbbb',
    'bbdbbbbbbbbbbbbb',
    'bbbbbbbbbbllbbbb',
    'ddbbbbdbbbbbbbdb',
    'bbbbbbbbbbbbbbbb',
    'bbbllbbbbdbbbbbb',
    'bbbbbbbbbbbllbbb',
    'bbbbdbbbbbbbbbbb',
    'bllbbbbbbdbbbbbb',
    'bbbbbbddbbbbbbdb',
    'bbdbbbbbbbbbbbbb',
  ];
  return renderMatrix(rows, { b: '#786e63', l: '#968a7b', d: '#595148' });
}

function buildRuinTile() {
  const rows = [
    'dddddddddddddddd',
    'daaaaaadbbbbbbbd',
    'dahhhhmdbhbbbbbd',
    'dabbbbddbbbbbbbd',
    'dabbbmddbbbbmmbd',
    'dabbbbddbbbbbbbd',
    'dddddddddddddddd',
    'dbbbbbbddaaaaaad',
    'dhbbbbmddahhhhad',
    'dbbbbbbddabbbbad',
    'dbmbbbbddabbbbad',
    'dbbbbbbddabbbmbd',
    'dddddddddddddddd',
    'daaaaaadbbbbbbbd',
    'dahhhhadbhbbbbbd',
    'dabbbbddbbbbbbbd',
  ];
  return renderMatrix(rows, {
    a: '#6b757d',
    b: '#5c666e',
    h: '#849099',
    d: '#3e464d',
    m: '#4a8052',
  });
}

function buildDungeonFloor(main, alt, hi, grout, rune) {
  const rows = [
    'gggggggggggggggg',
    'ghhhhhhggaaaaarg',
    'gmmmmmmggaaaaaag',
    'gmmmmmmggaaaaaag',
    'gmmmmmmggaaaaaag',
    'gmmmmmmggaaaaaag',
    'gggggggggggggggg',
    'gaaaaaaggmmmmmmg',
    'gaaaaraggmhhhhmg',
    'gaaaaaaggmmmmmmg',
    'gaaaaaaggmmmmmmg',
    'gggggggggggggggg',
    'ghhhhhhggaaaaarg',
    'gmmmmmmggaaaaaag',
    'gmmmmmmggaaaaaag',
    'gmmmmmmggaaaaaag',
  ];
  return renderMatrix(rows, { m: main, a: alt, h: hi, g: grout, r: rune });
}

function buildDungeonWall(top, mid, dark, accent) {
  const { canvas, ctx } = createCanvas(48, 48);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(0, 0, 16, 16, dark);
  px(0, 0, 16, 4, top);
  px(1, 5, 6, 4, mid);
  px(8, 5, 7, 4, mid);
  px(0, 10, 4, 5, mid);
  px(5, 10, 6, 5, mid);
  px(12, 10, 4, 5, mid);
  // Glowing crack / rune accent
  px(6, 6, 2, 1, accent);
  px(7, 7, 1, 3, accent);
  px(8, 11, 2, 1, accent);
  return canvas;
}

// =========================================================================
// 2. STARTER PACK HAND ITEMS (14x14 -> 42x42 px, crisp in hero's hand!)
// =========================================================================

const HAND_ROD_MATRIX = [
  '...........ooo',
  '..........owlo',
  '.........owloo',
  '........owl.oc',
  '.......owl..oc',
  '......owl...oc',
  '.....owl....oc',
  '....owl.....oc',
  '...owl......oo',
  '..oool........',
  '.oyyoo........',
  '.oddo.........',
  '.ooo..........',
  '..............',
];

const HAND_PICKAXE_MATRIX = [
  '......oooooo..',
  '....oollllllmo',
  '...olllmmmddmo',
  '..ollmmoooommo',
  '..olmmo..wommo',
  '..oooo..owloom',
  '.......owl.oom',
  '......owl...oo',
  '.....owl......',
  '....owl.......',
  '...owl........',
  '..owl.........',
  '.ooo..........',
  '..............',
];

const HAND_BLADE_MATRIX = [
  '...........ooo',
  '..........oewo',
  '.........oewmo',
  '........oewmo.',
  '.......oewmo..',
  '......oewmo...',
  '.....oewmo....',
  '...ooewmo.....',
  '..oggmmo......',
  '...oggo.......',
  '..owggo.......',
  '.owwo.........',
  '.ooo..........',
  '..............',
];

function buildHandItems() {
  return {
    rod: renderMatrix(
      HAND_ROD_MATRIX,
      { o: '#191d26', w: '#b88346', l: '#e0b06e', d: '#6e4722', y: '#f5c84c', c: '#7ce6ff' },
      PIXEL
    ),
    pickaxe: renderMatrix(
      HAND_PICKAXE_MATRIX,
      { o: '#191d26', l: '#e2ebf5', m: '#8f9eb3', d: '#566478', w: '#a36e3b' },
      PIXEL
    ),
    blade_fire: renderMatrix(
      HAND_BLADE_MATRIX,
      { o: '#211316', e: '#ff6b35', w: '#fff0a6', m: '#d93838', g: '#f5c84c' },
      PIXEL
    ),
    blade_ice: renderMatrix(
      HAND_BLADE_MATRIX,
      { o: '#121d2b', e: '#67e8f9', w: '#ecfeff', m: '#2596be', g: '#a5f3fc' },
      PIXEL
    ),
    blade_lightning: renderMatrix(
      HAND_BLADE_MATRIX,
      { o: '#1c1a12', e: '#fde047', w: '#ffffff', m: '#eab308', g: '#60a5fa' },
      PIXEL
    ),
    blade_wind: renderMatrix(
      HAND_BLADE_MATRIX,
      { o: '#11211b', e: '#4ade80', w: '#eafff2', m: '#16a34a', g: '#a7f3d0' },
      PIXEL
    ),
  };
}

// =========================================================================
// 3. MINEABLE ORE VEINS (16x16 -> 48x48 px)
// =========================================================================

function buildOreVein(gemMain, gemLight, gemDark) {
  const rows = [
    '................',
    '......oo........',
    '.....oglo..oo...',
    '....oggllooglo..',
    '...oooggdogggo..',
    '..orrrggdrrggo..',
    '.orrllrrrrrggro.',
    '.orllrrrrrrddro.',
    '.orrrggrrrrrrro.',
    '.orrgglrrggrrdo.',
    '.odrrgdrrglrrdo.',
    '.odrrrrrrrrdddo.',
    '..oddddddddddo..',
    '..soooooooooos..',
    '...ssssssssss...',
    '................',
  ];
  return renderMatrix(rows, {
    o: '#1a1f28',
    r: '#656e7d',
    l: '#8b95a6',
    d: '#434a57',
    g: gemMain,
    s: 'rgba(14, 18, 24, 0.28)',
    // Use separate letter? Notice 'l' is rock light; let's keep crystal shine distinct:
  });
}

function buildCrystalOre(gemMain, gemLight, gemDark) {
  const rows = [
    '................',
    '......oo........',
    '.....ocwo..oo...',
    '....occwwoocwo..',
    '...oooccdoccco..',
    '..orrrccdrrcoo..',
    '.orrllrrrrrccro.',
    '.orllrrrrrrddro.',
    '.orrrccrrrrrrro.',
    '.orrcwcrrccrrdo.',
    '.odrrcdrrcwrrdo.',
    '.odrrrrrrrrdddo.',
    '..oddddddddddo..',
    '..soooooooooos..',
    '...ssssssssss...',
    '................',
  ];
  return renderMatrix(rows, {
    o: '#1a1f28',
    r: '#5e6675',
    l: '#838d9e',
    d: '#3e4452',
    c: gemMain,
    w: gemLight,
    s: 'rgba(14, 18, 24, 0.28)',
  });
}

// =========================================================================
// 4. DUNGEON PORTALS, LIGHTHOUSE, CHESTS, SHRINES & PROPS
// =========================================================================

function buildDungeonPortal(frameDark, frameLight, vortexOuter, vortexMid, vortexCore) {
  const { canvas, ctx } = createCanvas(144, 144);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };

  // Ground shadow
  px(4, 41, 40, 6, 'rgba(10, 12, 18, 0.35)');
  // Stone arch outer outline
  px(6, 6, 36, 38, '#161922');
  px(9, 3, 30, 6, '#161922');
  // Carved masonry columns & arch
  px(7, 7, 34, 36, frameDark);
  px(10, 4, 28, 6, frameLight);
  px(8, 8, 8, 35, frameLight);
  px(32, 8, 8, 35, frameDark);
  px(8, 8, 3, 35, '#9ea9ba');
  // Glowing rune carvings on pillars
  px(11, 14, 2, 4, vortexCore);
  px(11, 24, 2, 4, vortexCore);
  px(11, 34, 2, 4, vortexCore);
  px(35, 14, 2, 4, vortexCore);
  px(35, 24, 2, 4, vortexCore);
  px(35, 34, 2, 4, vortexCore);
  // Keystone gem
  px(21, 5, 6, 5, vortexOuter);
  px(22, 6, 4, 3, vortexCore);
  // Swirling portal opening
  px(16, 13, 16, 30, '#0c0f18');
  px(17, 14, 14, 28, vortexOuter);
  px(19, 16, 10, 24, vortexMid);
  px(21, 19, 6, 18, vortexCore);
  px(23, 22, 2, 12, '#ffffff');
  // Stone steps at base
  px(12, 41, 24, 3, frameLight);
  px(14, 43, 20, 2, frameDark);
  return canvas;
}

function buildLighthouse() {
  const { canvas, ctx } = createCanvas(144, 240);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(6, 73, 36, 6, 'rgba(12, 18, 28, 0.3)');
  // Stone base
  px(10, 62, 28, 14, '#242c38');
  px(11, 63, 26, 12, '#7d8a9c');
  px(11, 63, 7, 12, '#a3b0c2');
  // Striped red/white tower shaft
  const stripes = ['#e04f5f', '#f0f4f8', '#e04f5f', '#f0f4f8', '#e04f5f'];
  for (let i = 0; i < stripes.length; i += 1) {
    const w = 22 - i * 2;
    const x = 24 - Math.floor(w / 2);
    const y = 54 - i * 9;
    px(x - 1, y, w + 2, 10, '#1e2430');
    px(x, y + 1, w, 8, stripes[i]);
  }
  // Lantern deck & glowing beacon
  px(13, 14, 22, 4, '#242c38');
  px(14, 15, 20, 2, '#9ca8ba');
  px(16, 5, 16, 10, '#1e2430');
  px(17, 6, 14, 8, '#ffe066');
  px(19, 7, 10, 6, '#fffbe0');
  // Red dome roof
  px(15, 2, 18, 4, '#b8323f');
  px(19, 0, 10, 3, '#e04f5f');
  // Door at base
  px(21, 66, 6, 9, '#2b2019');
  px(22, 67, 4, 8, '#7a4d2c');
  return canvas;
}

function buildRuinPillar() {
  const { canvas, ctx } = createCanvas(48, 72);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(3, 20, 10, 3, 'rgba(14, 18, 24, 0.28)');
  px(3, 2, 10, 19, '#1f252e');
  px(4, 3, 8, 17, '#7d8896');
  px(4, 3, 3, 17, '#a6b1bf');
  px(2, 2, 12, 3, '#97a3b3');
  px(2, 18, 12, 3, '#5d6775');
  // Moss & glowing rune
  px(4, 5, 3, 3, '#4c8f55');
  px(9, 13, 3, 4, '#4c8f55');
  px(7, 9, 2, 4, '#67e8f9');
  return canvas;
}

function buildDungeonTorch() {
  const { canvas, ctx } = createCanvas(36, 48);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(3, 13, 6, 2, 'rgba(12, 14, 18, 0.35)');
  px(4, 8, 4, 6, '#232833');
  px(5, 8, 2, 6, '#5c6678');
  px(3, 6, 6, 3, '#3b4352');
  px(4, 2, 4, 5, '#ff6b35');
  px(5, 3, 2, 4, '#ffd954');
  px(5, 4, 2, 2, '#fffbe0');
  return canvas;
}

function buildChest(isOpen) {
  const { canvas, ctx } = createCanvas(48, 48);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(2, 13, 12, 2, 'rgba(12, 14, 18, 0.32)');
  px(2, 4, 12, 10, '#1e1612');
  if (isOpen) {
    px(3, 2, 10, 4, '#8c5a2b');
    px(3, 6, 10, 3, '#ffd954'); // treasure gleam!
    px(5, 6, 6, 2, '#fff9c4');
    px(3, 9, 10, 4, '#704520');
  } else {
    px(3, 5, 10, 4, '#a66d37');
    px(3, 9, 10, 4, '#7a4d24');
    px(3, 8, 10, 1, '#f5c84c');
    px(7, 7, 2, 3, '#ffe37a'); // gold clasp
  }
  px(3, 5, 1, 8, '#f5c84c');
  px(12, 5, 1, 8, '#f5c84c');
  return canvas;
}

function buildHealShrine() {
  const { canvas, ctx } = createCanvas(48, 60);
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  px(2, 17, 12, 2, 'rgba(12, 18, 22, 0.32)');
  px(3, 13, 10, 5, '#2b3442');
  px(4, 14, 8, 3, '#8896a8');
  // Floating glowing healing crystal
  px(6, 2, 4, 10, '#164e4a');
  px(7, 3, 2, 8, '#34d399');
  px(5, 5, 6, 5, '#10b981');
  px(6, 6, 4, 3, '#a7f3d0');
  px(7, 6, 2, 2, '#ffffff');
  return canvas;
}

// =========================================================================
// 5. DUNGEON MONSTERS (48x48 px) & GIANT BOSSES (72x72 px)
// =========================================================================

function buildMonsterSprites() {
  const slime_crystal = renderMatrix(
    [
      '................',
      '.....oooooo.....',
      '....occcccco....',
      '...ocwwccccco...',
      '..ocwcccccccdo..',
      '..occcccccccdo..',
      '..occeccceccdo..',
      '..occeccceccdo..',
      '..occcccccccdo..',
      '..ocddccccdddo..',
      '..oddddddddddo..',
      '...oooooooooo...',
      '...ssssssssss...',
      '................',
      '................',
      '................',
    ],
    { o: '#142430', c: '#38bdf8', w: '#cffafe', d: '#0284c7', e: '#0f172a', s: 'rgba(10,16,24,0.3)' }
  );

  const goblin_miner = renderMatrix(
    [
      '.....oooooo.....',
      '....oyyyyyyo....',
      '...oyywwyyyyo...',
      '...oooooooooo...',
      '..oogggeegggoo..',
      '...oggggggggo...',
      '....oggggggo....',
      '...oobbbbbboo...',
      '..ogobbbbbboio..',
      '..ooobbbbbboio..',
      '....obboobbo....',
      '....oddo.oddo...',
      '....ooo...ooo...',
      '....ssssssss....',
      '................',
      '................',
    ],
    {
      o: '#181e18',
      y: '#eab308',
      w: '#fef9c3',
      g: '#52b755',
      e: '#dc2626',
      b: '#7c5333',
      d: '#453123',
      i: '#cbd5e1',
      s: 'rgba(10,14,18,0.3)',
    }
  );

  const ember_skeleton = renderMatrix(
    [
      '....ofooooof....',
      '...offwwwwffo...',
      '...oowwwwwwoo...',
      '...oowewwweoo...',
      '...oowwwwwwoo...',
      '....oowwwwoo....',
      '....oooffooo....',
      '...owowffwowo...',
      '...owowffwowo...',
      '....oooffooo....',
      '....owwoowwo....',
      '....owwo.owwo...',
      '....ooo...ooo...',
      '....ssssssss....',
      '................',
      '................',
    ],
    {
      o: '#1c1414',
      w: '#e8e4dc',
      f: '#ff6b35',
      e: '#ef4444',
      s: 'rgba(12,12,16,0.3)',
    }
  );

  const magma_knight = renderMatrix(
    [
      '....oo....oo....',
      '...orroooorro...',
      '...oddddddddo...',
      '...odffeeffdo...',
      '...oddddddddo...',
      '..oodddffdddoo..',
      '..odddffffdddo..',
      '..ododddddoddo..',
      '..oo.oddddo.oo..',
      '.....oddddo.....',
      '....oddo.oddo...',
      '....oddo.oddo...',
      '....ooo...ooo...',
      '....ssssssss....',
      '................',
      '................',
    ],
    {
      o: '#171216',
      d: '#3b3340',
      r: '#dc2626',
      f: '#f97316',
      e: '#fde047',
      s: 'rgba(12,12,16,0.3)',
    }
  );

  const storm_golem = renderMatrix(
    [
      '....oooooooo....',
      '...osssssssso...',
      '..osssyyyyssso..',
      '..ossyeeyeyss0..'.replace('0', 'o'),
      '..osssssssssso..',
      '.oosssyyyysssoo.',
      '.os.osssssso.so.',
      '.os.oscyycso.so.',
      '.oo..osssso..oo.',
      '.....osssso.....',
      '....osso.osso...',
      '....ooo...ooo...',
      '.....ssssss.....',
      '................',
      '................',
      '................',
    ],
    {
      o: '#161b26',
      s: '#64748b',
      y: '#fde047',
      c: '#38bdf8',
      e: '#ffffff',
    }
  );

  const frost_wraith = renderMatrix(
    [
      '.....oooooo.....',
      '....obbbbbbo....',
      '...obbccccbbo...',
      '...obcebbecbo...',
      '...obbccccbbo...',
      '..oobbbbbbbboo..',
      '..obbcwwwwcbbo..',
      '..obbbccccbbbo..',
      '...obbbbbbbbo...',
      '...obbobbobbo...',
      '....ob.ob.bo....',
      '.....o..o..o....',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      o: '#122030',
      b: '#2563eb',
      c: '#67e8f9',
      w: '#ecfeff',
      e: '#ffffff',
    }
  );

  // GIANT BOSSES (24x24 -> 72x72 px!)
  const boss_slime = (() => {
    const { canvas, ctx } = createCanvas(72, 72);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(3, 19, 18, 3, 'rgba(10, 12, 22, 0.35)');
    // Golden King Crown!
    px(7, 2, 10, 4, '#1b1610');
    px(8, 3, 8, 3, '#f5c84c');
    px(8, 1, 2, 2, '#f5c84c');
    px(11, 1, 2, 2, '#ffe57f');
    px(14, 1, 2, 2, '#f5c84c');
    px(11, 4, 2, 1, '#a855f7');
    // Massive violet-cyan crystal slime body
    px(4, 6, 16, 14, '#1b1630');
    px(2, 9, 20, 11, '#1b1630');
    px(5, 7, 14, 12, '#7c3aed');
    px(3, 10, 18, 9, '#8b5cf6');
    px(5, 8, 5, 3, '#c4b5fd');
    px(3, 16, 18, 3, '#5b21b6');
    // Glowing cyan crystal core & fierce eyes
    px(10, 10, 4, 4, '#67e8f9');
    px(7, 12, 3, 3, '#0f172a');
    px(14, 12, 3, 3, '#0f172a');
    px(8, 13, 1, 1, '#67e8f9');
    px(15, 13, 1, 1, '#67e8f9');
    return canvas;
  })();

  const boss_fire = (() => {
    const { canvas, ctx } = createCanvas(72, 72);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(4, 20, 16, 3, 'rgba(12, 10, 14, 0.38)');
    // Horns & flame crown
    px(5, 1, 3, 5, '#ef4444');
    px(16, 1, 3, 5, '#ef4444');
    px(9, 2, 6, 4, '#f97316');
    px(10, 3, 4, 2, '#fde047');
    // Dark armor head & fiery visor
    px(7, 5, 10, 6, '#1a1418');
    px(8, 6, 8, 4, '#3d3038');
    px(9, 7, 2, 2, '#fde047');
    px(13, 7, 2, 2, '#fde047');
    // Broad magma plate torso + burning chest core
    px(4, 11, 16, 9, '#1a1418');
    px(5, 12, 14, 7, '#473640');
    px(9, 13, 6, 4, '#f97316');
    px(10, 14, 4, 2, '#fef08a');
    // Flame Greatsword on right hand
    px(20, 5, 3, 13, '#f97316');
    px(21, 6, 1, 11, '#fff7cc');
    px(19, 16, 5, 2, '#f5c84c');
    // Armored boots
    px(6, 19, 4, 3, '#2b2026');
    px(14, 19, 4, 3, '#2b2026');
    return canvas;
  })();

  const boss_dragon = (() => {
    const { canvas, ctx } = createCanvas(72, 72);
    const px = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
    };
    px(3, 20, 18, 3, 'rgba(10, 14, 24, 0.38)');
    // Spread electric storm wings
    px(1, 5, 6, 10, '#1e3a8a');
    px(2, 6, 4, 8, '#3b82f6');
    px(3, 7, 2, 5, '#67e8f9');
    px(17, 5, 6, 10, '#1e3a8a');
    px(18, 6, 4, 8, '#3b82f6');
    px(19, 7, 2, 5, '#67e8f9');
    // Dragon head & golden horns
    px(7, 2, 2, 4, '#fde047');
    px(15, 2, 2, 4, '#fde047');
    px(7, 5, 10, 6, '#172554');
    px(8, 6, 8, 4, '#2563eb');
    px(9, 7, 2, 2, '#fde047');
    px(13, 7, 2, 2, '#fde047');
    // Scaled storm torso + lightning belly
    px(6, 11, 12, 9, '#172554');
    px(7, 12, 10, 7, '#1d4ed8');
    px(9, 12, 6, 7, '#93c5fd');
    px(11, 13, 2, 5, '#fde047');
    // Claws
    px(6, 19, 4, 3, '#1e293b');
    px(14, 19, 4, 3, '#1e293b');
    return canvas;
  })();

  return {
    slime_crystal,
    goblin_miner,
    ember_skeleton,
    magma_knight,
    storm_golem,
    frost_wraith,
    boss_slime,
    boss_fire,
    boss_dragon,
  };
}

export function createDungeonAndWorldAssets() {
  return {
    tiles: {
      quarryDirt: buildQuarryTile(),
      ruinStone: buildRuinTile(),
      dungeonFloorCrystal: buildDungeonFloor('#2c3a4f', '#253145', '#3c4e6b', '#19212e', '#67e8f9'),
      dungeonFloorEmber: buildDungeonFloor('#3d292e', '#332226', '#52363c', '#1f1517', '#f97316'),
      dungeonFloorStorm: buildDungeonFloor('#2d2945', '#25213b', '#3f3961', '#181529', '#fde047'),
      dungeonWallCrystal: buildDungeonWall('#5a7594', '#384c66', '#1c2636', '#67e8f9'),
      dungeonWallEmber: buildDungeonWall('#784440', '#4d2b2b', '#241416', '#f97316'),
      dungeonWallStorm: buildDungeonWall('#5d518a', '#3a325c', '#1b172e', '#fde047'),
    },
    handItems: buildHandItems(),
    ores: {
      ore_iron: buildCrystalOre('#cbd5e1', '#ffffff', '#64748b'),
      ore_crystal: buildCrystalOre('#38bdf8', '#e0faff', '#0284c7'),
      ore_gold: buildCrystalOre('#f5c84c', '#fff7cc', '#b45309'),
      ore_aether: buildCrystalOre('#c084fc', '#f5e1ff', '#7e22ce'),
    },
    props: {
      dungeonPortal_crystal: buildDungeonPortal('#42566e', '#637d9c', '#0284c7', '#38bdf8', '#cffafe'),
      dungeonPortal_ember: buildDungeonPortal('#4a2f32', '#734548', '#b91c1c', '#f97316', '#fef08a'),
      dungeonPortal_storm: buildDungeonPortal('#3e3561', '#60528f', '#6d28d9', '#a855f7', '#fde047'),
      lighthouse: buildLighthouse(),
      ruinPillar: buildRuinPillar(),
      dungeonTorch: buildDungeonTorch(),
      chest_closed: buildChest(false),
      chest_open: buildChest(true),
      healShrine: buildHealShrine(),
    },
    monsters: buildMonsterSprites(),
  };
}
