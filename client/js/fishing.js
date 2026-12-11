/**
 * Client-side RNG Fishing Minigame, Catch Result Popup, and Inventory / Rod Shop Drawer.
 * Connects to POST ./api/fishing/catch for server-authoritative RNG rarity & weight rolls.
 */

const STORAGE_KEY = 'kota_eldoria_fishing_v1';

const DEFAULT_RODS = [
  { tier: 1, name: 'Joran Bambu Dermaga', price: 0, luckBonus: 0, desc: 'Joran standar pemula.' },
  { tier: 2, name: 'Joran Karbon Metro', price: 180, luckBonus: 0.18, desc: '+18% hoki ikan langka.' },
  { tier: 3, name: 'Joran Emas Pelabuhan', price: 520, luckBonus: 0.42, desc: '+42% hoki Epic & Legendary.' },
];

export class FishingController {
  constructor({ atlas, getPlayerInfo, onStateChange, onSystemMessage }) {
    this.atlas = atlas;
    this.getPlayerInfo = getPlayerInfo;
    this.onStateChange = onStateChange;
    this.onSystemMessage = onSystemMessage;

    this.rods = DEFAULT_RODS;
    this.state = {
      active: false,
      phase: 'idle', // 'idle' | 'casting' | 'waiting' | 'bite' | 'resolving'
      spotName: '',
      dir: 'left',
      bobberX: 0,
      bobberY: 0,
      phaseTimer: 0,
      waitDuration: 2.2,
      cursorPos: 0.5, // 0..1 oscillating marker during bite timing bar
      cursorDir: 1,
      biteElapsed: 0,
      biteMaxDuration: 3.2,
    };

    this.profile = this.loadProfile();
    this.isBagOpen = false;
    this.toastTimer = null;

    // DOM references
    this.hudCoinsEl = document.getElementById('hud-coins');
    this.hudRodEl = document.getElementById('hud-rod-name');
    this.hudBagBtn = document.getElementById('hud-bag-btn');
    this.hudFishBtn = document.getElementById('hud-fish-btn');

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
    this.bagCoinsEl = document.getElementById('bag-coins-val');
    this.bagCaughtCountEl = document.getElementById('bag-caught-count');
    this.bagBestEl = document.getElementById('bag-best-catch');
    this.bagOddsEl = document.getElementById('bag-rng-odds');
    this.bagFishListEl = document.getElementById('bag-fish-list');
    this.bagSellAllBtn = document.getElementById('bag-sell-all-btn');
    this.bagRodsEl = document.getElementById('bag-rods-list');

    this.bindEvents();
    this.updateHud();
  }

  loadProfile() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          coins: Number(parsed.coins) || 0,
          rodTier: Number(parsed.rodTier) || 1,
          totalCaught: Number(parsed.totalCaught) || 0,
          bestCatch: parsed.bestCatch || null,
          inventory: Array.isArray(parsed.inventory) ? parsed.inventory.slice(0, 60) : [],
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      coins: 0,
      rodTier: 1,
      totalCaught: 0,
      bestCatch: null,
      inventory: [],
    };
  }

  saveProfile() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch {
      // ignore storage errors
    }
  }

  setRodsCatalog(rods) {
    if (Array.isArray(rods) && rods.length > 0) {
      this.rods = rods;
      this.updateHud();
      if (this.isBagOpen) this.renderBagModal();
    }
  }

  bindEvents() {
    this.hudBagBtn?.addEventListener('click', () => this.toggleBag());
    this.bagCloseBtn?.addEventListener('click', () => this.closeBag());
    this.bagSellAllBtn?.addEventListener('click', () => this.sellAllFish());
    this.reelBtn?.addEventListener('click', () => this.attemptReel());
    this.cancelBtn?.addEventListener('click', () => this.cancel());
  }

  getEquippedRod() {
    return this.rods.find((r) => r.tier === this.profile.rodTier) || this.rods[0];
  }

  isFishing() {
    return this.state.active;
  }

  getNetworkFishingPayload() {
    if (!this.state.active) return null;
    if (this.state.phase === 'resolving') return null;
    return {
      phase: this.state.phase,
      bobberX: Math.round(this.state.bobberX),
      bobberY: Math.round(this.state.bobberY),
    };
  }

  startFishing(spot) {
    if (!spot || this.state.active) return false;
    this.closeBag();

    this.state.active = true;
    this.state.phase = 'casting';
    this.state.spotName = spot.spotName || 'Dermaga Pelabuhan';
    this.state.dir = spot.dir || 'left';
    this.state.bobberX = spot.bobberX;
    this.state.bobberY = spot.bobberY;
    this.state.phaseTimer = 0;
    // Randomized wait duration between 1.5s and 3.4s
    this.state.waitDuration = 1.5 + Math.random() * 1.9;
    this.state.cursorPos = 0.15;
    this.state.cursorDir = 1;
    this.state.biteElapsed = 0;

    this.barEl.classList.remove('hidden');
    this.barTrackEl.classList.add('hidden');
    this.reelBtn.classList.add('hidden');
    this.barStatusEl.textContent = `Melempar kail ke ${this.state.spotName}...`;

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
        this.onStateChange?.(this.getNetworkFishingPayload(), this.state.dir);
      }
      return;
    }

    if (this.state.phase === 'bite') {
      this.state.biteElapsed += dt;
      // Smooth back-and-forth timing needle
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
        // Missed bite window
        this.cancel(true);
        this.onSystemMessage?.('Ikan keburu lepas! Coba lempar kail lagi dengan [F].');
      }
    }
  }

  async attemptReel() {
    if (!this.state.active) return;

    if (this.state.phase === 'waiting' || this.state.phase === 'casting') {
      this.cancel(true);
      this.onSystemMessage?.('Terlalu cepat ditarik! Tunggu sampai tanda [!] muncul.');
      return;
    }

    if (this.state.phase !== 'bite') return;

    // Evaluate timing accuracy against sweet spots:
    // Gold Perfect Zone: 0.42 .. 0.58 | Green Good Zone: 0.25 .. 0.75 | Else Normal
    const pos = this.state.cursorPos;
    let timingQuality = 'normal';
    if (pos >= 0.42 && pos <= 0.58) {
      timingQuality = 'perfect';
    } else if (pos >= 0.25 && pos <= 0.75) {
      timingQuality = 'good';
    }

    this.state.phase = 'resolving';
    this.reelBtn.classList.add('hidden');
    this.barTrackEl.classList.add('hidden');
    this.barStatusEl.textContent =
      timingQuality === 'perfect'
        ? 'TARIKAN SEMPURNA (+25% RNG Luck)! Menarik ikan...'
        : 'Menarik kail...';

    const info = this.getPlayerInfo?.() || {};

    try {
      const resp = await fetch('./api/fishing/catch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: info.id,
          playerName: info.nickname,
          rodTier: this.profile.rodTier,
          timingQuality,
          spotName: this.state.spotName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.catchResult) {
        throw new Error('Gagal menghitung hasil tangkapan.');
      }

      const caught = data.catchResult;
      this.recordCatch(caught);
      this.showCatchToast(caught);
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
    if (this.profile.inventory.length > 60) {
      this.profile.inventory.pop();
    }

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

    this.onSystemMessage?.(
      `Menangkap [${caught.rarityLabel}] ${caught.name} (${caught.weightKg} kg • ${caught.coins} Koin).`
    );
  }

  showCatchToast(caught) {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);

    this.toastCtx.imageSmoothingEnabled = false;
    this.toastCtx.clearRect(0, 0, this.toastCanvas.width, this.toastCanvas.height);
    const icon = this.atlas.fishIcons[caught.sprite] || this.atlas.fishIcons.fish_silver;
    if (icon) {
      this.toastCtx.drawImage(icon, 6, 6, 48, 48);
    }

    this.toastEl.style.borderColor = caught.rarityColor || '#d4ae66';
    this.toastRarityEl.textContent = `${caught.rarityLabel} • Peluang ${caught.dropChancePct}%${
      caught.timingQuality === 'perfect' ? ' • PERFECT!' : ''
    }`;
    this.toastRarityEl.style.color = caught.rarityColor || '#f0c456';
    this.toastNameEl.textContent = caught.name;
    this.toastMetaEl.textContent = `Berat: ${caught.weightKg} kg  •  Nilai: ${caught.coins} Koin`;
    this.toastFlavorEl.textContent = caught.flavor;

    this.toastEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 5200);
  }

  updateHud() {
    if (this.hudCoinsEl) {
      this.hudCoinsEl.textContent = `${this.profile.coins} Koin`;
    }
    if (this.hudRodEl) {
      this.hudRodEl.textContent = this.getEquippedRod().name;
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
    this.isBagOpen = true;
    this.renderBagModal();
    this.bagModalEl.classList.remove('hidden');
  }

  closeBag() {
    if (!this.isBagOpen) return;
    this.isBagOpen = false;
    this.bagModalEl.classList.add('hidden');
  }

  sellAllFish() {
    if (this.profile.inventory.length === 0) return;
    const total = this.profile.inventory.reduce((acc, item) => acc + item.coins, 0);
    const count = this.profile.inventory.length;
    this.profile.coins += total;
    this.profile.inventory = [];
    this.saveProfile();
    this.updateHud();
    this.renderBagModal();
    this.onSystemMessage?.(`Berhasil menjual ${count} ikan seharga +${total} Koin Eldoria!`);
  }

  buyRod(tier) {
    const rod = this.rods.find((r) => r.tier === tier);
    if (!rod) return;
    if (this.profile.rodTier >= rod.tier) return;
    if (this.profile.coins < rod.price) return;

    this.profile.coins -= rod.price;
    this.profile.rodTier = rod.tier;
    this.saveProfile();
    this.updateHud();
    this.renderBagModal();
    this.onSystemMessage?.(`Berhasil upgrade ke ${rod.name}! Peluang ikan langka meningkat!`);
  }

  renderBagModal() {
    this.bagCoinsEl.textContent = `${this.profile.coins} Koin`;
    this.bagCaughtCountEl.textContent = `${this.profile.totalCaught} Ekor`;
    this.bagBestEl.textContent = this.profile.bestCatch
      ? `${this.profile.bestCatch.name} (${this.profile.bestCatch.weightKg} kg)`
      : 'Belum ada';

    // Show live RNG probabilities based on current rod tier
    const rod = this.getEquippedRod();
    const luck = rod.luckBonus;
    const rawW = {
      Common: Math.max(22, 52 - luck * 32),
      Uncommon: 28 + luck * 8,
      Rare: 13 + luck * 13,
      Epic: 5.5 + luck * 7.5,
      Legendary: 1.5 + luck * 3.5,
    };
    const sum = Object.values(rawW).reduce((a, b) => a + b, 0);
    this.bagOddsEl.innerHTML = Object.entries(rawW)
      .map(([label, w]) => {
        const pct = ((w / sum) * 100).toFixed(1);
        return `<span class="odds-chip odds-${label.toLowerCase()}">${label} ${pct}%</span>`;
      })
      .join('');

    // Render caught fish list
    const totalSell = this.profile.inventory.reduce((acc, f) => acc + f.coins, 0);
    this.bagSellAllBtn.disabled = this.profile.inventory.length === 0;
    this.bagSellAllBtn.textContent =
      this.profile.inventory.length > 0
        ? `Jual Semua (${totalSell} Koin)`
        : 'Tas Ikan Kosong';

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

    // Render rod upgrade cards
    this.bagRodsEl.innerHTML = '';
    for (const r of this.rods) {
      const owned = this.profile.rodTier >= r.tier;
      const equipped = this.profile.rodTier === r.tier;
      const canBuy = !owned && this.profile.coins >= r.price;

      const card = document.createElement('div');
      card.className = `rod-card${equipped ? ' equipped' : ''}`;

      const info = document.createElement('div');
      info.innerHTML = `
        <div class="rod-name">${r.name}</div>
        <div class="rod-desc">${r.desc}</div>
      `;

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

      card.appendChild(info);
      card.appendChild(btn);
      this.bagRodsEl.appendChild(card);
    }
  }
}
