/**
 * Server-authoritative RNG Fishing System for Kota Eldoria.
 * Features 5 rarity tiers (Common -> Legendary), weighted probability tables,
 * timing sweet-spot luck bonuses, rod tier upgrades, and randomized fish weight.
 */

export const ROD_TIERS = [
  {
    tier: 1,
    name: 'Joran Bambu Dermaga',
    price: 0,
    luckBonus: 0,
    desc: 'Joran standar untuk pemula di kanal kota.',
  },
  {
    tier: 2,
    name: 'Joran Karbon Metro',
    price: 180,
    luckBonus: 0.18,
    desc: 'Ringan dan presisi (+18% peluang ikan langka).',
  },
  {
    tier: 3,
    name: 'Joran Emas Pelabuhan',
    price: 520,
    luckBonus: 0.42,
    desc: 'Joran legendaris (+42% peluang ikan Epic & Legendary).',
  },
];

export const RARITIES = {
  common: { id: 'common', label: 'COMMON', color: '#aeb8c7', baseWeight: 52 },
  uncommon: { id: 'uncommon', label: 'UNCOMMON', color: '#4ec47d', baseWeight: 28 },
  rare: { id: 'rare', label: 'RARE', color: '#4f9cf9', baseWeight: 13 },
  epic: { id: 'epic', label: 'EPIC', color: '#f59e0b', baseWeight: 5.5 },
  legendary: { id: 'legendary', label: 'LEGENDARY', color: '#ff5d73', baseWeight: 1.5 },
};

export const FISH_CATALOG = [
  // Common
  {
    id: 'teri_pelabuhan',
    name: 'Ikan Teri Pelabuhan',
    rarity: 'common',
    sprite: 'fish_silver',
    minKg: 0.2,
    maxKg: 0.8,
    baseCoins: 14,
    flavor: 'Sering berenang bergerombol di bawah dermaga kayu kota.',
  },
  {
    id: 'mujair_kanal',
    name: 'Ikan Mujair Kanal',
    rarity: 'common',
    sprite: 'fish_green',
    minKg: 0.5,
    maxKg: 1.8,
    baseCoins: 20,
    flavor: 'Penghuni setia perairan tenang di dekat taman kota.',
  },
  {
    id: 'udang_dermaga',
    name: 'Udang Dermaga',
    rarity: 'common',
    sprite: 'fish_coral',
    minKg: 0.1,
    maxKg: 0.5,
    baseCoins: 24,
    flavor: 'Bahan favorit sup hangat di Kafe Kopi Senja.',
  },
  {
    id: 'sepatu_tua',
    name: 'Sepatu Bot Tua',
    rarity: 'common',
    sprite: 'junk_boot',
    minKg: 0.9,
    maxKg: 1.4,
    baseCoins: 6,
    flavor: 'Entah siapa yang menjatuhkannya dari jembatan baja!',
  },
  // Uncommon
  {
    id: 'kakap_kota',
    name: 'Ikan Kakap Kota',
    rarity: 'uncommon',
    sprite: 'fish_coral',
    minKg: 1.2,
    maxKg: 3.6,
    baseCoins: 46,
    flavor: 'Sisik merah mudanya berkilau terkena lampu jalan dermaga.',
  },
  {
    id: 'kepiting_pelabuhan',
    name: 'Kepiting Pelabuhan',
    rarity: 'uncommon',
    sprite: 'fish_crab',
    minKg: 0.6,
    maxKg: 2.1,
    baseCoins: 55,
    flavor: 'Capitnya kuat dan sangat dicari di Mart 24.',
  },
  {
    id: 'belut_neon',
    name: 'Belut Neon',
    rarity: 'uncommon',
    sprite: 'fish_cyan',
    minKg: 0.8,
    maxKg: 2.8,
    baseCoins: 62,
    flavor: 'Memancarkan kilau biru redup di dekat tiang pelabuhan.',
  },
  // Rare
  {
    id: 'tuna_perak',
    name: 'Ikan Tuna Perak',
    rarity: 'rare',
    sprite: 'fish_silver',
    minKg: 4.0,
    maxKg: 11.5,
    baseCoins: 115,
    flavor: 'Perenang cepat yang sesekali masuk ke teluk Eldoria.',
  },
  {
    id: 'gurita_biru',
    name: 'Gurita Cincin Biru',
    rarity: 'rare',
    sprite: 'fish_octopus',
    minKg: 1.5,
    maxKg: 4.5,
    baseCoins: 140,
    flavor: 'Cerdas, gesit, dan sangat langka tertangkap pancing.',
  },
  // Epic
  {
    id: 'koi_emas_metro',
    name: 'Ikan Koi Emas Metro',
    rarity: 'epic',
    sprite: 'fish_gold',
    minKg: 2.5,
    maxKg: 7.2,
    baseCoins: 290,
    flavor: 'Konon berasal dari kolam bangsawan lama sebelum kota dibangun.',
  },
  {
    id: 'pari_bulan',
    name: 'Pari Sinar Bulan',
    rarity: 'epic',
    sprite: 'fish_cyan',
    minKg: 6.0,
    maxKg: 16.0,
    baseCoins: 350,
    flavor: 'Sayapnya berkilau bagai pantulan lampu gedung di malam hari.',
  },
  // Legendary
  {
    id: 'naga_laut_eldoria',
    name: 'Naga Laut Eldoria',
    rarity: 'legendary',
    sprite: 'fish_legend',
    minKg: 10.0,
    maxKg: 24.5,
    baseCoins: 780,
    flavor: 'Makhluk mitos penjaga teluk Kota Eldoria. Sangat amat langka!',
  },
  {
    id: 'ikan_cyborg_purba',
    name: 'Koi Kristal Legendaris',
    rarity: 'legendary',
    sprite: 'fish_gold',
    minKg: 8.5,
    maxKg: 19.8,
    baseCoins: 920,
    flavor: 'Sisik kristal berkilau yang disebut membawa keberuntungan kota.',
  },
];

export function computeRarityTable(rodTier = 1, timingQuality = 'good') {
  const rod = ROD_TIERS.find((r) => r.tier === Number(rodTier)) || ROD_TIERS[0];
  const timingLuck = timingQuality === 'perfect' ? 0.25 : timingQuality === 'good' ? 0.08 : 0;
  const totalLuck = rod.luckBonus + timingLuck;

  const weights = {
    common: Math.max(22, RARITIES.common.baseWeight - totalLuck * 32),
    uncommon: RARITIES.uncommon.baseWeight + totalLuck * 8,
    rare: RARITIES.rare.baseWeight + totalLuck * 13,
    epic: RARITIES.epic.baseWeight + totalLuck * 7.5,
    legendary: RARITIES.legendary.baseWeight + totalLuck * 3.5,
  };

  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  const normalized = {};
  for (const [k, v] of Object.entries(weights)) {
    normalized[k] = (v / sum) * 100;
  }
  return normalized;
}

export function rollFishingCatch({ rodTier = 1, timingQuality = 'good', spotName = 'Dermaga Pelabuhan' }) {
  const probs = computeRarityTable(rodTier, timingQuality);
  const roll = Math.random() * 100;

  let cumulative = 0;
  let chosenRarity = 'common';
  for (const key of ['legendary', 'epic', 'rare', 'uncommon', 'common']) {
    cumulative += probs[key];
    if (roll <= cumulative) {
      chosenRarity = key;
      break;
    }
  }

  const pool = FISH_CATALOG.filter((f) => f.rarity === chosenRarity);
  const fish = pool[Math.floor(Math.random() * pool.length)] || FISH_CATALOG[0];

  // Randomized weight biased slightly upward on perfect timing
  const weightFactor =
    timingQuality === 'perfect' ? 0.35 + Math.random() * 0.65 : Math.random();
  const weightKg = Number((fish.minKg + (fish.maxKg - fish.minKg) * weightFactor).toFixed(2));

  // Coin value scales modestly with fish weight & perfect catch
  const sizeMultiplier = 0.85 + weightFactor * 0.45;
  const perfectBonus = timingQuality === 'perfect' ? 1.15 : 1;
  const coins = Math.max(4, Math.round(fish.baseCoins * sizeMultiplier * perfectBonus));

  const rarityInfo = RARITIES[chosenRarity];
  const dropChancePct = Number((probs[chosenRarity] / pool.length).toFixed(2));

  return {
    fishId: fish.id,
    name: fish.name,
    sprite: fish.sprite,
    flavor: fish.flavor,
    rarity: chosenRarity,
    rarityLabel: rarityInfo.label,
    rarityColor: rarityInfo.color,
    weightKg,
    coins,
    dropChancePct,
    timingQuality,
    spotName,
    caughtAt: Date.now(),
    announce: chosenRarity === 'rare' || chosenRarity === 'epic' || chosenRarity === 'legendary',
  };
}
