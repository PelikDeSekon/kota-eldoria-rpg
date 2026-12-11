/**
 * Server-authoritative RNG Fishing System v2.0 for Kota Eldoria.
 * Supports 15 fish species (including Night/Rain exclusives), 5 rarity tiers,
 * 3 Rod Tiers, 3 Bait Types, Streak combos, Timing quality bonuses, and live Leaderboard.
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

export const BAIT_TYPES = [
  {
    id: 'none',
    name: 'Tanpa Umpan',
    price: 0,
    packSize: 0,
    luckBonus: 0,
    waitSpeedMult: 1,
    desc: 'Standar tanpa bonus tambahan.',
  },
  {
    id: 'shrimp',
    name: 'Umpan Udang Segar',
    price: 30,
    packSize: 5,
    luckBonus: 0.16,
    waitSpeedMult: 0.78,
    desc: '5x pakai • +16% Luck RNG & gigitan lebih cepat.',
  },
  {
    id: 'neon',
    name: 'Umpan Kristal Neon',
    price: 85,
    packSize: 5,
    luckBonus: 0.36,
    waitSpeedMult: 0.68,
    desc: '5x pakai • +36% Luck RNG untuk buruan Epic & Legendary.',
  },
];

export const RARITIES = {
  common: { id: 'common', label: 'COMMON', color: '#aeb8c7', baseWeight: 52, rank: 1 },
  uncommon: { id: 'uncommon', label: 'UNCOMMON', color: '#4ec47d', baseWeight: 28, rank: 2 },
  rare: { id: 'rare', label: 'RARE', color: '#4f9cf9', baseWeight: 13, rank: 3 },
  epic: { id: 'epic', label: 'EPIC', color: '#f59e0b', baseWeight: 5.5, rank: 4 },
  legendary: { id: 'legendary', label: 'LEGENDARY', color: '#ff5d73', baseWeight: 1.5, rank: 5 },
};

export const FISH_CATALOG = [
  // Common (4)
  {
    id: 'teri_pelabuhan',
    name: 'Ikan Teri Pelabuhan',
    rarity: 'common',
    sprite: 'fish_silver',
    minKg: 0.2,
    maxKg: 0.8,
    baseCoins: 14,
    condition: 'any',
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
    condition: 'any',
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
    condition: 'any',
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
    condition: 'any',
    flavor: 'Entah siapa yang menjatuhkannya dari jembatan baja!',
  },
  // Uncommon (3)
  {
    id: 'kakap_kota',
    name: 'Ikan Kakap Kota',
    rarity: 'uncommon',
    sprite: 'fish_coral',
    minKg: 1.2,
    maxKg: 3.6,
    baseCoins: 46,
    condition: 'any',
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
    condition: 'any',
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
    condition: 'any',
    flavor: 'Memancarkan kilau biru redup di dekat tiang pelabuhan.',
  },
  // Rare (3)
  {
    id: 'tuna_perak',
    name: 'Ikan Tuna Perak',
    rarity: 'rare',
    sprite: 'fish_silver',
    minKg: 4.0,
    maxKg: 11.5,
    baseCoins: 115,
    condition: 'any',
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
    condition: 'any',
    flavor: 'Cerdas, gesit, dan sangat langka tertangkap pancing.',
  },
  {
    id: 'lentera_malam',
    name: 'Ikan Lentera Malam',
    rarity: 'rare',
    sprite: 'fish_lantern',
    minKg: 1.1,
    maxKg: 3.4,
    baseCoins: 165,
    condition: 'night_or_rain',
    flavor: 'Antena bercahayanya hanya tampak jelas saat malam atau hujan gerimis!',
  },
  // Epic (2)
  {
    id: 'koi_emas_metro',
    name: 'Ikan Koi Emas Metro',
    rarity: 'epic',
    sprite: 'fish_gold',
    minKg: 2.5,
    maxKg: 7.2,
    baseCoins: 290,
    condition: 'any',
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
    condition: 'any',
    flavor: 'Sayapnya berkilau bagai pantulan lampu gedung di malam hari.',
  },
  // Legendary (3)
  {
    id: 'naga_laut_eldoria',
    name: 'Naga Laut Eldoria',
    rarity: 'legendary',
    sprite: 'fish_legend',
    minKg: 10.0,
    maxKg: 24.5,
    baseCoins: 780,
    condition: 'any',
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
    condition: 'any',
    flavor: 'Sisik kristal berkilau yang disebut membawa keberuntungan kota.',
  },
  {
    id: 'leviathan_neon',
    name: 'Leviathan Kanal Neon',
    rarity: 'legendary',
    sprite: 'fish_leviathan',
    minKg: 14.0,
    maxKg: 32.0,
    baseCoins: 1150,
    condition: 'night_or_rain',
    flavor: 'Raja bayangan bercahaya neon yang muncul di teluk saat malam & hujan!',
  },
];

// Session fishing leaderboard (top anglers + notable catches)
const leaderboardMap = new Map();

export function recordLeaderboardEntry({ nickname, color, catchResult }) {
  const safeName = String(nickname || 'Pemancing').slice(0, 16);
  const existing = leaderboardMap.get(safeName) || {
    nickname: safeName,
    color: color || '#3b82f6',
    totalCaught: 0,
    totalCoinsEarned: 0,
    bestFishName: catchResult.name,
    bestRarity: catchResult.rarity,
    bestRarityLabel: catchResult.rarityLabel,
    bestRarityColor: catchResult.rarityColor,
    bestWeightKg: catchResult.weightKg,
    bestScore: 0,
    updatedAt: Date.now(),
  };

  existing.totalCaught += 1;
  existing.totalCoinsEarned += catchResult.coins;
  existing.updatedAt = Date.now();

  const score = (RARITIES[catchResult.rarity]?.rank || 1) * 1000 + catchResult.coins;
  if (score >= existing.bestScore) {
    existing.bestScore = score;
    existing.bestFishName = catchResult.name;
    existing.bestRarity = catchResult.rarity;
    existing.bestRarityLabel = catchResult.rarityLabel;
    existing.bestRarityColor = catchResult.rarityColor;
    existing.bestWeightKg = catchResult.weightKg;
  }

  leaderboardMap.set(safeName, existing);
}

export function getLeaderboard(limit = 10) {
  return Array.from(leaderboardMap.values())
    .sort((a, b) => b.bestScore - a.bestScore || b.totalCaught - a.totalCaught)
    .slice(0, limit);
}

export function computeRarityTable({
  rodTier = 1,
  baitId = 'none',
  timingQuality = 'good',
  streak = 0,
  isNight = false,
  isRaining = false,
}) {
  const rod = ROD_TIERS.find((r) => r.tier === Number(rodTier)) || ROD_TIERS[0];
  const bait = BAIT_TYPES.find((b) => b.id === baitId) || BAIT_TYPES[0];
  const timingLuck = timingQuality === 'perfect' ? 0.25 : timingQuality === 'good' ? 0.08 : 0;
  const streakLuck = Math.min(0.15, Math.max(0, Number(streak) || 0) * 0.03);
  const envLuck = (isNight ? 0.1 : 0) + (isRaining ? 0.1 : 0);

  const totalLuck = rod.luckBonus + bait.luckBonus + timingLuck + streakLuck + envLuck;

  const weights = {
    common: Math.max(16, RARITIES.common.baseWeight - totalLuck * 30),
    uncommon: RARITIES.uncommon.baseWeight + totalLuck * 6,
    rare: RARITIES.rare.baseWeight + totalLuck * 12,
    epic: RARITIES.epic.baseWeight + totalLuck * 8,
    legendary: RARITIES.legendary.baseWeight + totalLuck * 4,
  };

  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  const normalized = {};
  for (const [k, v] of Object.entries(weights)) {
    normalized[k] = (v / sum) * 100;
  }
  return normalized;
}

export function rollFishingCatch({
  rodTier = 1,
  baitId = 'none',
  timingQuality = 'good',
  streak = 0,
  isNight = false,
  isRaining = false,
  spotName = 'Dermaga Pelabuhan',
}) {
  const probs = computeRarityTable({ rodTier, baitId, timingQuality, streak, isNight, isRaining });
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

  const allowSpecial = Boolean(isNight || isRaining);
  let pool = FISH_CATALOG.filter(
    (f) => f.rarity === chosenRarity && (f.condition === 'any' || allowSpecial)
  );
  if (pool.length === 0) {
    pool = FISH_CATALOG.filter((f) => f.rarity === chosenRarity);
  }
  const fish = pool[Math.floor(Math.random() * pool.length)] || FISH_CATALOG[0];

  const weightFactor =
    timingQuality === 'perfect' ? 0.38 + Math.random() * 0.62 : Math.random();
  const weightKg = Number((fish.minKg + (fish.maxKg - fish.minKg) * weightFactor).toFixed(2));

  const sizeMultiplier = 0.85 + weightFactor * 0.45;
  const perfectBonus = timingQuality === 'perfect' ? 1.15 : 1;
  const streakBonus = 1 + Math.min(0.25, Math.max(0, Number(streak) || 0) * 0.04);
  const coins = Math.max(5, Math.round(fish.baseCoins * sizeMultiplier * perfectBonus * streakBonus));

  const rarityInfo = RARITIES[chosenRarity];
  const dropChancePct = Number((probs[chosenRarity] / pool.length).toFixed(2));

  const xpMap = { common: 15, uncommon: 28, rare: 55, epic: 110, legendary: 240 };
  const xp = xpMap[chosenRarity] || 15;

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
    xp,
    dropChancePct,
    timingQuality,
    spotName,
    caughtAt: Date.now(),
    announce: chosenRarity === 'rare' || chosenRarity === 'epic' || chosenRarity === 'legendary',
  };
}
