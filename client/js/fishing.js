/**
 * Client-side RNG Fishing Minigame v2.0, Catch Result Popup, Bait System,
 * Streak Combos, Fishdex Encyclopedia (15 species), Rod Shop, and Live City Leaderboard.
 */

const STORAGE_KEY = 'kota_eldoria_fishing_v2';

const DEFAULT_RODS = [
  { tier: 1, name: 'Joran Bambu Dermaga', price: 0, luckBonus: 0, desc: 'Joran standar pemula.' },
  { tier: 2, name: 'Joran Karbon Metro', price: 180, luckBonus: 0.18, desc: '+18% hoki ikan langka.' },
  { tier: 3, name: 'Joran Emas Pelabuhan', price: 520, luckBonus: 0.42, desc: '+42% hoki Epic & Legendary.' },
];

const DEFAULT_BAITS = [
  { id: 'none', name: 'Tanpa Umpan', price: 0, packSize: 0, luckBonus: 0, waitSpeedMult: 1, desc: 'Standar.' },
  { id: 'shrimp', name: 'Umpan Udang Segar', price: 30, packSize: 5, luckBonus: 0.16, waitSpeedMult: 0.78, desc: '5x pakai • +16% Luck RNG.' },
  { id: 'neon', name: 'Umpan Kristal Neon', price: 85, packSize: 5, luckBonus: 0.36, waitSpeedMult: 0.68, desc: '5x pakai • +36% Luck Epic/Legendary.' },
];

export class FishingController {
  constructor({
    atlas,
    sfx,
    getPlayerInfo,
    getEnvState,
    onStateChange,
    onSystemMessage,
    onFishCaught,
    onRodUpgraded,
    onProfileChanged,
  }) {
    this.atlas = atlas;
    this.sfx = sfx;
    this.getPlayerInfo = getPlayerInfo;
    this.getEnvState = getEnvState;
    this.onStateChange = onStateChange;
    this.onSystemMessage = onSystemMessage;
    this.onFishCaught = onFishCaught;
    this.onRodUpgraded = onRodUpgraded;
    this.onProfileChanged = onProfileChanged;

    this.storageKey = STORAGE_KEY;
    this.rods = DEFAULT_RODS;
    this.baits = DEFAULT_BAITS;
    this.fishCatalog = [];

    this.state = {
      active: false,
      phase: 'idle',
      spotName: '',
      dir: 'left',
      bobberX: 0,
      bobberY: 0,
      phaseTimer: 0,
      waitDuration: 2.2,
      cursorPos: 0.5,
      cursorDir: 1,
      biteElapsed: 0,
      biteMaxDuration: 3.2,
    };

    this.profile = this.defaultProfile();
    this.streak = 0;
    this.isBagOpen = false;
    this.bagTab = 'bag';
    this.isLeaderboardOpen = false;
    this.toastTimer = null;

    // DOM references
    this.hudCoinsEl = document.getElementById('hud-coins');
    this.hudRodEl = document.getElementById('hud-rod-name');
    this.hudBagBtn = document.getElementById('hud-bag-btn');
    this.hudFishBtn = document.getElementById('hud-fish-btn');
    this.hudLeaderBtn = document.getElementById('hud-leaderboard-btn');

    this.barEl = document.getElementById('fishing-bar-panel');
    this.barStatusEl = document.getElementById('fishing-status-text');
    this.barTrackEl = document.getElementById('fishing-track-wrap');
    this.barCursorEl = document.getElementById('fishing-cursor');
    this.reelBtn = document.getElementById('fishing-reel-btn');
    this.cancelBtn = document.getElementById('fishing-cancel-btn');

    this.toastEl = document.getElementById('catch-toast');
    this.toastCanvas = document.getElementById('catch-fish-canvas');
    this.toastCtx = this.toastCanvas.getContext('2d');
    this.toastRarityEl = document.getElementById('catch-rarity');
    this.toastNameEl = document.getElementById('catch-name');
    this.toastMetaEl = document.getElementById('catch-meta');
    this.toastFlavorEl = document.getElementById('catch-flavor');

    this.bagModalEl = document.getElementById('bag-modal');
    this.bagCloseBtn = document.getElementById('bag-close-btn');
    this.bagTabBagBtn = document.getElementById('bag-tab-bag');
    this.bagTabDexBtn = document.getElementById('bag-tab-fishdex');
    this.bagPaneMain = document.getElementById('bag-pane-main');
    this.bagPaneDex = document.getElementById('bag-pane-fishdex');

    this.bagCoinsEl = document.getElementById('bag-coins-val');
    this.bagCaughtCountEl = document.getElementById('bag-caught-count');
    this.bagBestEl = document.getElementById('bag-best-catch');
    this.bagOddsEl = document.getElementById('bag-rng-odds');
    this.bagFishListEl = document.getElementById('bag-fish-list');
    this.bagSellAllBtn = document.getElementById('bag-sell-all-btn');
    this.bagRodsEl = document.getElementById('bag-rods-list');
    this.bagBaitsEl = document.getElementById('bag-baits-list');
    this.fishdexGridEl = document.getElementById('fishdex-grid');
    this.fishdexCountEl = document.getElementById('fishdex-count');

    this.leaderModalEl = document.getElementById('leaderboard-modal');
    this.leaderCloseBtn = document.getElementById('leaderboard-close-btn');
    this.leaderListEl = document.getElementById('leaderboard-list');

    this.bindEvents();
    this.updateHud();
  }

  defaultProfile() {
    return {
      coins: 0,
      rodTier: 1,
      selectedBait: 'none',
      baitCounts: { shrimp: 0, neon: 0 },
      totalCaught: 0,
      bestCatch: null,
      inventory: [],
      discovered: {},
    };
  }

  normalizeProfile(parsed) {
    if (!parsed || typeof parsed !== 'object') return this.defaultProfile();
    return {
      coins: Number(parsed.coins) || 0,
      rodTier: Number(parsed.rodTier) || 1,
      selectedBait: parsed.selectedBait || 'none',
      baitCounts: {
        shrimp: Number(parsed.baitCounts?.shrimp) || 0,
        neon: Number(parsed.baitCounts?.neon) || 0,
      },
      totalCaught: Number(parsed.totalCaught) || 0,
      bestCatch: parsed.bestCatch || null,
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory.slice(0, 60) : [],
      discovered: parsed.discovered && typeof parsed.discovered === 'object' ? { ...parsed.discovered } : {},
    };
  }

  setAccountScope(username, serverData = null) {
    this.streak = 0;
    this.storageKey = username ? `kota_eldoria_fishing_u_${username}` : STORAGE_KEY;
    if (serverData) {
      this.profile = this.normalizeProfile(serverData);
    } else {
      this.profile = this.loadProfile();
    }
    this.updateHud();
    if (this.isBagOpen) this.renderBagModal();
  }

  exportProfile() {
    return this.normalizeProfile(this.profile);
  }

  loadProfile() {
    try {
      const raw =
        window.localStorage.getItem(this.storageKey) ||
        (this.storageKey === STORAGE_KEY ? window.localStorage.getItem('kota_eldoria_fishing_v1') : null);
      if (raw) {
        return this.normalizeProfile(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
    return this.defaultProfile();
  }

  saveProfile() {
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.profile));
    } catch {
      // ignore
    }
    this.onProfileChanged?.();
  }

  setCatalog({ rods, baits, fishCatalog }) {
    if (Array.isArray(rods) && rods.length > 0) this.rods = rods;
    if (Array.isArray(baits) && baits.length > 0) this.baits = baits;
    if (Array.isArray(fishCatalog) && fishCatalog.length > 0) this.fishCatalog = fishCatalog;
    this.updateHud();
    if (this.isBagOpen) this.renderBagModal();
  }

  addCoins(amount) {
    const val = Math.round(Number(amount) || 0);
    if (!val) return;
    this.profile.coins = Math.max(0, this.profile.coins + val);
    this.saveProfile();
    this.updateHud();
    if (this.isBagOpen) this.renderBagModal();
  }

  bindEvents() {
    this.hudBagBtn?.addEventListener('click', () => this.toggleBag());
    this.bagCloseBtn?.addEventListener('click', () => this.closeBag());
    this.bagSellAllBtn?.addEventListener('click', () => this.sellAllFish());
    this.reelBtn?.addEventListener('click', () => this.attemptReel());
    this.cancelBtn?.addEventListener('click', () => this.cancel());
    this.hudLeaderBtn?.addEventListener('click', () => this.toggleLeaderboard());
    this.leaderCloseBtn?.addEventListener('click', () => this.closeLeaderboard());

    this.bagTabBagBtn?.addEventListener('click', () => {
      this.bagTab = 'bag';
      this.renderBagModal();
    });
    this.bagTabDexBtn?.addEventListener('click', () => {
      this.bagTab = 'fishdex';
      this.renderBagModal();
    });
  }

  getEquippedRod() {
    return this.rods.find((r) => r.tier === this.profile.rodTier) || this.rods[0];
  }

  getActiveBait() {
    const id = this.profile.selectedBait;
    if (id !== 'none' && (this.profile.baitCounts[id] || 0) <= 0) {
      this.profile.selectedBait = 'none';
      return this.baits[0];
    }
    return this.baits.find((b) => b.id === id) || this.baits[0];
  }

  isFishing() {
    return this.state.active;
  }

  getNetworkFishingPayload() {
    if (!this.state.active || this.state.phase === 'resolving') return null;
    return {
      phase: this.state.phase,
      bobberX: Math.round(this.state.bobberX),
      bobberY: Math.round(this.state.bobberY),
    };
  }

  startFishing(spot) {
    if (!spot || this.state.active) return false;
    this.closeBag();
    this.closeLeaderboard();

    const bait = this.getActiveBait();
    this.state.active = true;
    this.state.phase = 'casting';
    this.state.spotName = spot.spotName || 'Dermaga Pelabuhan';
    this.state.dir = spot.dir || 'left';
    this.state.bobberX = spot.bobberX;
    this.state.bobberY = spot.bobberY;
    this.state.phaseTimer = 0;
    this.state.waitDuration = (1.5 + Math.random() * 1.8) * (bait.waitSpeedMult || 1);
    this.state.cursorPos = 0.15;
    this.state.cursorDir = 1;
    this.state.biteElapsed = 0;

    this.barEl.classList.remove('hidden');
    this.barTrackEl.classList.add('hidden');
    this.reelBtn.classList.add('hidden');
    const baitLabel = bait.id !== 'none' ? ` [${bait.name}]` : '';
    const streakLabel = this.streak > 1 ? ` • 🔥x${this.streak}` : '';
    this.barStatusEl.textContent = `Melempar kail ke ${this.state.spotName}${baitLabel}${streakLabel}...`;

    this.sfx?.playCast();
    this.onStateChange?.(this.getNetworkFishingPayload(), this.state.dir);
    return true;
  }

  cancel(silent = false) {
    if (!this.state.active) return;
    this.state.active = false;
    this.state.phase = 'idle';
    this.barEl.classList.add('hidden');
    this.onStateChange?.(null, null);
    if (!silent) {
      this.streak = 0;
      this.onSystemMessage?.('Memancing dibatalkan.');
    }
  }

  update(dt) {
    if (!this.state.active) return;
    this.state.phaseTimer += dt;

    if (this.state.phase === 'casting') {
      if (this.state.phaseTimer >= 0.35) {
        this.state.phase = 'waiting';
        this.state.phaseTimer = 0;
        this.barStatusEl.textContent = 'Menunggu ikan menyambar pelampung...';
        this.onStateChange?.(this.getNetworkFishingPayload(), this.state.dir);
      }
      return;
    }

    if (this.state.phase === 'waiting') {
      if (this.state.phaseTimer >= this.state.waitDuration) {
        this.state.phase = 'bite';
        this.state.phaseTimer = 0;
        this.state.biteElapsed = 0;
        this.state.cursorPos = 0.08;
        this.state.cursorDir = 1;

        this.barStatusEl.textContent = 'GIGITAN! Tekan [Space] atau [F] di zona EMAS!';
        this.barTrackEl.classList.remove('hidden');
        this.reelBtn.classList.remove('hidden');
        this.sfx?.playBite();
        this.onStateChange?.(this.getNetworkFishingPayload(), this.state.dir);
      }
      return;
    }

    if (this.state.phase === 'bite') {
      this.state.biteElapsed += dt;
      const speed = 1.25;
      this.state.cursorPos += this.state.cursorDir * speed * dt;
      if (this.state.cursorPos >= 0.98) {
        this.state.cursorPos = 0.98;
        this.state.cursorDir = -1;
      } else if (this.state.cursorPos <= 0.02) {
        this.state.cursorPos = 0.02;
        this.state.cursorDir = 1;
      }
      this.barCursorEl.style.left = `${(this.state.cursorPos * 100).toFixed(1)}%`;

      if (this.state.biteElapsed >= this.state.biteMaxDuration) {
        this.streak = 0;
        this.cancel(true);
        this.onSystemMessage?.('Ikan keburu lepas! Streak reset — lempar kail lagi dengan [F].');
      }
    }
  }

  async attemptReel() {
    if (!this.state.active) return;

    if (this.state.phase === 'waiting' || this.state.phase === 'casting') {
      this.streak = 0;
      this.cancel(true);
      this.onSystemMessage?.('Terlalu cepat ditarik! Tunggu tanda [!] muncul.');
      return;
    }

    if (this.state.phase !== 'bite') return;

    const pos = this.state.cursorPos;
    let timingQuality = 'normal';
    if (pos >= 0.42 && pos <= 0.58) timingQuality = 'perfect';
    else if (pos >= 0.25 && pos <= 0.75) timingQuality = 'good';

    const activeBait = this.getActiveBait();
    const usedBaitId = activeBait.id;
    if (usedBaitId !== 'none') {
      this.profile.baitCounts[usedBaitId] = Math.max(0, (this.profile.baitCounts[usedBaitId] || 1) - 1);
      if (this.profile.baitCounts[usedBaitId] <= 0) {
        this.profile.selectedBait = 'none';
      }
      this.saveProfile();
    }

    this.state.phase = 'resolving';
    this.reelBtn.classList.add('hidden');
    this.barTrackEl.classList.add('hidden');
    this.barStatusEl.textContent =
      timingQuality === 'perfect'
        ? 'TARIKAN SEMPURNA (+25% RNG Luck)! Menarik ikan...'
        : 'Menarik kail...';

    const info = this.getPlayerInfo?.() || {};
    const env = this.getEnvState?.() || {};

    try {
      const resp = await fetch('./api/fishing/catch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: info.id,
          playerName: info.nickname,
          playerColor: info.color,
          rodTier: this.profile.rodTier,
          baitId: usedBaitId,
          timingQuality,
          streak: this.streak,
          isNight: Boolean(env.isNight),
          isRaining: Boolean(env.isRaining),
          spotName: this.state.spotName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.catchResult) {
        throw new Error('Gagal menghitung hasil tangkapan.');
      }

      this.streak += 1;
      const caught = data.catchResult;
      this.recordCatch(caught);
      this.showCatchToast(caught);
      this.sfx?.playCatch(caught.rarity);
      this.onFishCaught?.(caught);
    } catch (err) {
      this.onSystemMessage?.(`Gagal menarik pancing: ${err.message}`);
    } finally {
      this.state.active = false;
      this.state.phase = 'idle';
      this.barEl.classList.add('hidden');
      this.onStateChange?.(null, null);
    }
  }

  recordCatch(caught) {
    this.profile.totalCaught += 1;
    this.profile.inventory.unshift({
      uid: `${caught.fishId}-${Date.now()}`,
      fishId: caught.fishId,
      name: caught.name,
      sprite: caught.sprite,
      rarity: caught.rarity,
      rarityLabel: caught.rarityLabel,
      rarityColor: caught.rarityColor,
      weightKg: caught.weightKg,
      coins: caught.coins,
    });
    if (this.profile.inventory.length > 60) this.profile.inventory.pop();

    // Update Fishdex record
    const prevDex = this.profile.discovered[caught.fishId] || { count: 0, maxKg: 0 };
    this.profile.discovered[caught.fishId] = {
      count: prevDex.count + 1,
      maxKg: Math.max(prevDex.maxKg, caught.weightKg),
    };

    if (!this.profile.bestCatch || caught.coins > this.profile.bestCatch.coins) {
      this.profile.bestCatch = {
        name: caught.name,
        rarityLabel: caught.rarityLabel,
        rarityColor: caught.rarityColor,
        weightKg: caught.weightKg,
        coins: caught.coins,
      };
    }

    this.saveProfile();
    this.updateHud();
    if (this.isBagOpen) this.renderBagModal();

    const streakNote = this.streak > 1 ? ` • 🔥Streak x${this.streak}` : '';
    this.onSystemMessage?.(
      `Menangkap [${caught.rarityLabel}] ${caught.name} (${caught.weightKg} kg • ${caught.coins} Koin • +${caught.xp || 15} XP${streakNote}).`
    );
  }

  showCatchToast(caught) {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);

    this.toastCtx.imageSmoothingEnabled = false;
    this.toastCtx.clearRect(0, 0, this.toastCanvas.width, this.toastCanvas.height);
    const icon = this.atlas.fishIcons[caught.sprite] || this.atlas.fishIcons.fish_silver;
    if (icon) this.toastCtx.drawImage(icon, 6, 6, 48, 48);

    this.toastEl.style.borderColor = caught.rarityColor || '#d4ae66';
    const streakTxt = this.streak > 1 ? ` • 🔥x${this.streak}` : '';
    this.toastRarityEl.textContent = `${caught.rarityLabel} • Peluang ${caught.dropChancePct}%${
      caught.timingQuality === 'perfect' ? ' • PERFECT!' : ''
    }${streakTxt}`;
    this.toastRarityEl.style.color = caught.rarityColor || '#f0c456';
    this.toastNameEl.textContent = caught.name;
    this.toastMetaEl.textContent = `Berat: ${caught.weightKg} kg • Nilai: ${caught.coins} Koin • +${caught.xp || 15} XP`;
    this.toastFlavorEl.textContent = caught.flavor;

    this.toastEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 5200);
  }

  updateHud() {
    if (this.hudCoinsEl) this.hudCoinsEl.textContent = `${this.profile.coins} Koin`;
    if (this.hudRodEl) {
      const bait = this.getActiveBait();
      const baitSuffix =
        bait.id !== 'none' ? ` + ${bait.name.replace('Umpan ', '')} (${this.profile.baitCounts[bait.id] || 0})` : '';
      this.hudRodEl.textContent = `${this.getEquippedRod().name}${baitSuffix}`;
    }
    if (this.hudBagBtn) {
      this.hudBagBtn.textContent = `Tas (${this.profile.inventory.length}) [I]`;
    }
  }

  setFishButtonAvailable(spot) {
    if (!this.hudFishBtn) return;
    if (spot && !this.state.active) {
      this.hudFishBtn.classList.remove('hidden');
      this.hudFishBtn.textContent = `Pancing di ${spot.spotName} [F]`;
    } else {
      this.hudFishBtn.classList.add('hidden');
    }
  }

  toggleBag() {
    if (this.isBagOpen) this.closeBag();
    else this.openBag();
  }

  openBag() {
    this.closeLeaderboard();
    this.isBagOpen = true;
    this.renderBagModal();
    this.bagModalEl.classList.remove('hidden');
  }

  closeBag() {
    if (!this.isBagOpen) return;
    this.isBagOpen = false;
    this.bagModalEl.classList.add('hidden');
  }

  toggleLeaderboard() {
    if (this.isLeaderboardOpen) this.closeLeaderboard();
    else this.openLeaderboard();
  }

  async openLeaderboard() {
    this.closeBag();
    this.isLeaderboardOpen = true;
    this.leaderModalEl.classList.remove('hidden');
    this.leaderListEl.innerHTML = '<p class="bag-empty">Memuat papan skor pemancing kota...</p>';

    try {
      const resp = await fetch('./api/leaderboard');
      const data = await resp.json();
      const entries = Array.isArray(data?.entries) ? data.entries : [];
      if (entries.length === 0) {
        this.leaderListEl.innerHTML =
          '<p class="bag-empty">Belum ada tangkapan tercatat pada sesi ini. Jadilah pemancing #1 di dermaga!</p>';
        return;
      }

      this.leaderListEl.innerHTML = '';
      entries.forEach((e, idx) => {
        const row = document.createElement('div');
        row.className = 'leader-row';
        row.innerHTML = `
          <span class="leader-rank">#${idx + 1}</span>
          <div class="leader-main">
            <div class="leader-name"><i class="leader-dot" style="background:${e.color}"></i>${e.nickname}</div>
            <div class="leader-sub">Rekor: <span style="color:${e.bestRarityColor}">[${e.bestRarityLabel}] ${e.bestFishName}</span> (${e.bestWeightKg} kg)</div>
          </div>
          <div class="leader-stats">
            <strong>${e.totalCaught} Ekor</strong>
            <span>${e.totalCoinsEarned} Koin</span>
          </div>
        `;
        this.leaderListEl.appendChild(row);
      });
    } catch {
      this.leaderListEl.innerHTML = '<p class="bag-empty">Gagal memuat papan skor.</p>';
    }
  }

  closeLeaderboard() {
    if (!this.isLeaderboardOpen) return;
    this.isLeaderboardOpen = false;
    this.leaderModalEl.classList.add('hidden');
  }

  sellAllFish() {
    if (this.profile.inventory.length === 0) return;
    const total = this.profile.inventory.reduce((acc, item) => acc + item.coins, 0);
    const count = this.profile.inventory.length;
    this.profile.coins += total;
    this.profile.inventory = [];
    this.saveProfile();
    this.sfx?.playCoin();
    this.updateHud();
    this.renderBagModal();
    this.onSystemMessage?.(`Berhasil menjual ${count} ikan seharga +${total} Koin Eldoria!`);
  }

  buyRod(tier) {
    const rod = this.rods.find((r) => r.tier === tier);
    if (!rod || this.profile.rodTier >= rod.tier || this.profile.coins < rod.price) return;
    this.profile.coins -= rod.price;
    this.profile.rodTier = rod.tier;
    this.saveProfile();
    this.sfx?.playQuestClaim();
    this.updateHud();
    this.renderBagModal();
    this.onRodUpgraded?.(rod.tier);
    this.onSystemMessage?.(`Upgrade berhasil ke ${rod.name}! Peluang ikan langka meningkat!`);
  }

  buyOrEquipBait(baitId) {
    const bait = this.baits.find((b) => b.id === baitId);
    if (!bait) return;

    if (bait.id === 'none') {
      this.profile.selectedBait = 'none';
      this.saveProfile();
      this.updateHud();
      this.renderBagModal();
      return;
    }

    const currentStock = this.profile.baitCounts[bait.id] || 0;
    if (currentStock > 0 && this.profile.selectedBait !== bait.id) {
      this.profile.selectedBait = bait.id;
      this.saveProfile();
      this.sfx?.playUiClick();
      this.updateHud();
      this.renderBagModal();
      return;
    }

    if (this.profile.coins < bait.price) return;
    this.profile.coins -= bait.price;
    this.profile.baitCounts[bait.id] = currentStock + bait.packSize;
    this.profile.selectedBait = bait.id;
    this.saveProfile();
    this.sfx?.playCoin();
    this.updateHud();
    this.renderBagModal();
    this.onSystemMessage?.(`Membeli +${bait.packSize} ${bait.name} dan langsung dipasang!`);
  }

  renderBagModal() {
    this.bagTabBagBtn?.classList.toggle('active', this.bagTab === 'bag');
    this.bagTabDexBtn?.classList.toggle('active', this.bagTab === 'fishdex');
    this.bagPaneMain?.classList.toggle('hidden', this.bagTab !== 'bag');
    this.bagPaneDex?.classList.toggle('hidden', this.bagTab !== 'fishdex');

    this.bagCoinsEl.textContent = `${this.profile.coins} Koin`;
    this.bagCaughtCountEl.textContent = `${this.profile.totalCaught} Ekor`;
    this.bagBestEl.textContent = this.profile.bestCatch
      ? `${this.profile.bestCatch.name} (${this.profile.bestCatch.weightKg} kg)`
      : 'Belum ada';

    const rod = this.getEquippedRod();
    const bait = this.getActiveBait();
    const env = this.getEnvState?.() || {};
    const luck =
      rod.luckBonus +
      bait.luckBonus +
      (env.isNight ? 0.1 : 0) +
      (env.isRaining ? 0.1 : 0);

    const rawW = {
      Common: Math.max(16, 52 - luck * 30),
      Uncommon: 28 + luck * 6,
      Rare: 13 + luck * 12,
      Epic: 5.5 + luck * 8,
      Legendary: 1.5 + luck * 4,
    };
    const sum = Object.values(rawW).reduce((a, b) => a + b, 0);
    const envBadge =
      env.isNight || env.isRaining
        ? `<span class="odds-chip odds-env">✨ Bonus ${env.isNight ? 'Malam' : ''}${env.isNight && env.isRaining ? '+' : ''}${env.isRaining ? 'Hujan' : ''} Aktif!</span>`
        : '';

    this.bagOddsEl.innerHTML =
      Object.entries(rawW)
        .map(([label, w]) => {
          const pct = ((w / sum) * 100).toFixed(1);
          return `<span class="odds-chip odds-${label.toLowerCase()}">${label} ${pct}%</span>`;
        })
        .join('') + envBadge;

    if (this.bagTab === 'fishdex') {
      this.renderFishdex();
      return;
    }

    const totalSell = this.profile.inventory.reduce((acc, f) => acc + f.coins, 0);
    this.bagSellAllBtn.disabled = this.profile.inventory.length === 0;
    this.bagSellAllBtn.textContent =
      this.profile.inventory.length > 0 ? `Jual Semua (${totalSell} Koin)` : 'Tas Ikan Kosong';

    this.bagFishListEl.innerHTML = '';
    if (this.profile.inventory.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'bag-empty';
      empty.textContent = 'Belum ada ikan di tas. Pergi ke dermaga kayu lalu tekan [F] untuk memancing!';
      this.bagFishListEl.appendChild(empty);
    } else {
      for (const item of this.profile.inventory.slice(0, 24)) {
        const row = document.createElement('div');
        row.className = 'bag-fish-item';
        row.style.borderLeftColor = item.rarityColor;

        const thumb = document.createElement('canvas');
        thumb.width = 36;
        thumb.height = 36;
        const tctx = thumb.getContext('2d');
        tctx.imageSmoothingEnabled = false;
        const icon = this.atlas.fishIcons[item.sprite] || this.atlas.fishIcons.fish_silver;
        if (icon) tctx.drawImage(icon, 0, 0, 36, 36);

        const info = document.createElement('div');
        info.className = 'bag-fish-info';
        info.innerHTML = `
          <div class="bag-fish-title">
            <span style="color:${item.rarityColor}">[${item.rarityLabel}]</span> ${item.name}
          </div>
          <div class="bag-fish-sub">${item.weightKg} kg • ${item.coins} Koin</div>
        `;

        row.appendChild(thumb);
        row.appendChild(info);
        this.bagFishListEl.appendChild(row);
      }
    }

    // Rods list
    this.bagRodsEl.innerHTML = '';
    for (const r of this.rods) {
      const owned = this.profile.rodTier >= r.tier;
      const equipped = this.profile.rodTier === r.tier;
      const canBuy = !owned && this.profile.coins >= r.price;

      const card = document.createElement('div');
      card.className = `rod-card${equipped ? ' equipped' : ''}`;
      card.innerHTML = `<div><div class="rod-name">${r.name}</div><div class="rod-desc">${r.desc}</div></div>`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rod-action-btn';
      if (equipped) {
        btn.textContent = 'Dipakai';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'Dimiliki';
        btn.disabled = true;
      } else {
        btn.textContent = `${r.price} Koin`;
        btn.disabled = !canBuy;
        btn.addEventListener('click', () => this.buyRod(r.tier));
      }
      card.appendChild(btn);
      this.bagRodsEl.appendChild(card);
    }

    // Baits shop list
    if (this.bagBaitsEl) {
      this.bagBaitsEl.innerHTML = '';
      for (const b of this.baits) {
        if (b.id === 'none') continue;
        const stock = this.profile.baitCounts[b.id] || 0;
        const equipped = this.profile.selectedBait === b.id && stock > 0;
        const card = document.createElement('div');
        card.className = `rod-card${equipped ? ' equipped' : ''}`;
        card.innerHTML = `<div><div class="rod-name">${b.name} ${stock > 0 ? `(Stok: ${stock})` : ''}</div><div class="rod-desc">${b.desc}</div></div>`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rod-action-btn';
        if (stock > 0 && !equipped) {
          btn.textContent = 'Pasang';
          btn.addEventListener('click', () => this.buyOrEquipBait(b.id));
        } else {
          btn.textContent = `${equipped ? '+5 ' : ''}${b.price} Koin`;
          btn.disabled = this.profile.coins < b.price;
          btn.addEventListener('click', () => this.buyOrEquipBait(b.id));
        }
        card.appendChild(btn);
        this.bagBaitsEl.appendChild(card);
      }
    }
  }

  renderFishdex() {
    const catalog = this.fishCatalog;
    const discoveredCount = catalog.filter((f) => Boolean(this.profile.discovered[f.id])).length;
    if (this.fishdexCountEl) {
      this.fishdexCountEl.textContent = `Terkumpul: ${discoveredCount} / ${catalog.length} Spesies`;
    }

    this.fishdexGridEl.innerHTML = '';
    const rarityColors = {
      common: '#aeb8c7',
      uncommon: '#4ec47d',
      rare: '#4f9cf9',
      epic: '#f59e0b',
      legendary: '#ff5d73',
    };

    for (const f of catalog) {
      const rec = this.profile.discovered[f.id];
      const card = document.createElement('div');
      card.className = `fishdex-card${rec ? ' discovered' : ' locked'}`;
      card.style.borderColor = rec ? rarityColors[f.rarity] : '#334054';

      const thumb = document.createElement('canvas');
      thumb.width = 40;
      thumb.height = 40;
      const tctx = thumb.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      const icon = this.atlas.fishIcons[f.sprite] || this.atlas.fishIcons.fish_silver;
      if (icon) {
        if (!rec) tctx.filter = 'brightness(0.15)';
        tctx.drawImage(icon, 0, 0, 40, 40);
        tctx.filter = 'none';
      }

      const meta = document.createElement('div');
      meta.className = 'fishdex-meta';
      const condBadge = f.condition === 'night_or_rain' ? ' • 🌙/🌧️' : '';
      meta.innerHTML = rec
        ? `<div class="fishdex-name">${f.name}</div>
           <div class="fishdex-sub" style="color:${rarityColors[f.rarity]}">${f.rarity.toUpperCase()}${condBadge}</div>
           <div class="fishdex-rec">Rekor: ${rec.maxKg} kg (${rec.count}x)</div>`
        : `<div class="fishdex-name">???</div>
           <div class="fishdex-sub" style="color:${rarityColors[f.rarity]}">${f.rarity.toUpperCase()}${condBadge}</div>
           <div class="fishdex-rec">Belum tertangkap</div>`;

      card.appendChild(thumb);
      card.appendChild(meta);
      this.fishdexGridEl.appendChild(card);
    }
  }
}
