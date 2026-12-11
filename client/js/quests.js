/**
 * City Quests, Player Level & XP Progression Manager for Kota Eldoria v2.0.
 * Tracks 7 guided urban RPG missions, persists progress in localStorage,
 * updates the compact HUD quest tracker & XP bar, and renders the [Q] Quests modal.
 */

const QUEST_STORAGE_KEY = 'kota_eldoria_quests_v2';

export const QUEST_DEFS = [
  {
    id: 'talk_raka',
    title: 'Sapa Pemandu Kota',
    desc: 'Ajak bicara Pak Raka di Alun-Alun Kota Eldoria.',
    target: 1,
    rewardCoins: 40,
    rewardXp: 50,
  },
  {
    id: 'visit_cafe',
    title: 'Ngopi di Kafe Kopi Senja',
    desc: 'Masuk ke gedung Kafe Kopi Senja di timur alun-alun.',
    target: 1,
    rewardCoins: 60,
    rewardXp: 75,
  },
  {
    id: 'first_catch',
    title: 'Tangkapan Dermaga Pertama',
    desc: 'Memancing dengan [F] di dermaga dan tangkap 1 ekor ikan.',
    target: 1,
    rewardCoins: 50,
    rewardXp: 80,
  },
  {
    id: 'perfect_catch',
    title: 'Pemancing Presisi',
    desc: 'Tarik kail tepat di zona EMAS (PERFECT) saat memancing.',
    target: 1,
    rewardCoins: 100,
    rewardXp: 120,
  },
  {
    id: 'rare_catch',
    title: 'Pemburu Ikan Berkualitas',
    desc: 'Tangkap 1 ikan berkelas Uncommon, Rare, Epic, atau Legendary.',
    target: 1,
    rewardCoins: 120,
    rewardXp: 150,
  },
  {
    id: 'explore_3',
    title: 'Penjelajah Gedung Kota',
    desc: 'Masuki 3 gedung interior berbeda di Kota Eldoria.',
    target: 3,
    rewardCoins: 150,
    rewardXp: 200,
  },
  {
    id: 'upgrade_rod',
    title: 'Upgrade Joran Pelabuhan',
    desc: 'Beli Joran Karbon Metro atau Joran Emas di menu [I] Tas.',
    target: 1,
    rewardCoins: 200,
    rewardXp: 250,
  },
  {
    id: 'mine_ores',
    title: 'Penambang Kristal Pemula',
    desc: 'Gunakan Pickaxe [2] & [Space] untuk menambang 3 bijih di Distrik Tambang Timur.',
    target: 3,
    rewardCoins: 85,
    rewardXp: 90,
  },
  {
    id: 'element_slayer',
    title: 'Ahli Kekuatan Elemen',
    desc: 'Kalahkan 8 monster di dalam Dungeon menggunakan kekuatan Elemen [4-7].',
    target: 8,
    rewardCoins: 200,
    rewardXp: 190,
  },
  {
    id: 'clear_crystal',
    title: 'Penakluk Gua Kristal',
    desc: 'Kalahkan Boss Raja Slime Aether & buka peti di Dungeon Gua Kristal (Timur).',
    target: 1,
    rewardCoins: 180,
    rewardXp: 160,
  },
  {
    id: 'clear_ember',
    title: 'Pemadam Bara Kuno',
    desc: 'Kalahkan Boss Penjaga Api Eldoria & buka peti di Dungeon Ruang Bara (Tenggara).',
    target: 1,
    rewardCoins: 300,
    rewardXp: 260,
  },
  {
    id: 'clear_storm',
    title: 'Sang Legenda Kuil Badai',
    desc: 'Kalahkan Boss Naga Badai Pixel & buka peti di Dungeon Kuil Badai Kuno.',
    target: 1,
    rewardCoins: 500,
    rewardXp: 420,
  },
];

export function xpNeededForLevel(level) {
  return 100 + (level - 1) * 75;
}

export class QuestManager {
  constructor({ onRewardClaimed, onLevelUp, onSystemMessage, onStateChanged, sfx }) {
    this.onRewardClaimed = onRewardClaimed;
    this.onLevelUp = onLevelUp;
    this.onSystemMessage = onSystemMessage;
    this.onStateChanged = onStateChanged;
    this.sfx = sfx;

    this.storageKey = QUEST_STORAGE_KEY;
    this.state = this.defaultState();
    this.isModalOpen = false;

    // HUD & Modal elements
    this.levelEl = document.getElementById('hud-level-badge');
    this.xpFillEl = document.getElementById('hud-xp-fill');
    this.trackerEl = document.getElementById('hud-quest-tracker');
    this.trackerTextEl = document.getElementById('hud-quest-text');
    this.questBtnEl = document.getElementById('hud-quest-btn');

    this.modalEl = document.getElementById('quest-modal');
    this.closeBtn = document.getElementById('quest-close-btn');
    this.listEl = document.getElementById('quest-list');
    this.summaryEl = document.getElementById('quest-level-summary');

    this.bindEvents();
    this.updateHud();
  }

  defaultState() {
    return {
      level: 1,
      xp: 0,
      progress: {},
      claimed: {},
      visitedRooms: [],
    };
  }

  normalizeState(parsed) {
    if (!parsed || typeof parsed !== 'object') return this.defaultState();
    return {
      level: Math.max(1, Number(parsed.level) || 1),
      xp: Math.max(0, Number(parsed.xp) || 0),
      progress: parsed.progress && typeof parsed.progress === 'object' ? { ...parsed.progress } : {},
      claimed: parsed.claimed && typeof parsed.claimed === 'object' ? { ...parsed.claimed } : {},
      visitedRooms: Array.isArray(parsed.visitedRooms) ? [...parsed.visitedRooms] : [],
    };
  }

  setAccountScope(username, serverData = null) {
    this.storageKey = username ? `kota_eldoria_quests_u_${username}` : QUEST_STORAGE_KEY;
    this.state = serverData ? this.normalizeState(serverData) : this.loadState();
    this.updateHud();
    if (this.isModalOpen) this.renderModal();
  }

  exportState() {
    return this.normalizeState(this.state);
  }

  loadState() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (raw) {
        return this.normalizeState(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
    return this.defaultState();
  }

  saveState() {
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.state));
    } catch {
      // ignore
    }
    this.onStateChanged?.();
  }

  bindEvents() {
    this.questBtnEl?.addEventListener('click', () => this.toggleModal());
    this.trackerEl?.addEventListener('click', () => this.toggleModal());
    this.closeBtn?.addEventListener('click', () => this.closeModal());
  }

  addXp(amount) {
    const gain = Math.max(0, Math.round(Number(amount) || 0));
    if (!gain) return false;
    this.state.xp += gain;
    let leveledUp = false;

    while (this.state.xp >= xpNeededForLevel(this.state.level)) {
      this.state.xp -= xpNeededForLevel(this.state.level);
      this.state.level += 1;
      leveledUp = true;
    }

    this.saveState();
    this.updateHud();
    if (this.isModalOpen) this.renderModal();

    if (leveledUp) {
      this.sfx?.playLevelUp();
      this.onLevelUp?.(this.state.level);
      this.onSystemMessage?.(`★ LEVEL UP! Sekarang kamu mencapai Level ${this.state.level}!`);
    }
    return leveledUp;
  }

  advanceQuest(id, value = 1, absolute = false) {
    const def = QUEST_DEFS.find((q) => q.id === id);
    if (!def || this.state.claimed[id]) return;

    const prev = Number(this.state.progress[id]) || 0;
    const next = absolute ? Math.max(prev, value) : prev + value;
    const clamped = Math.min(def.target, next);

    if (clamped !== prev) {
      this.state.progress[id] = clamped;
      this.saveState();
      this.updateHud();
      if (this.isModalOpen) this.renderModal();

      if (prev < def.target && clamped >= def.target) {
        this.sfx?.playQuestClaim();
        this.onSystemMessage?.(`★ Misi selesai: "${def.title}"! Tekan [Q] untuk klaim hadiah.`);
      }
    }
  }

  onTalkNpc(npcId) {
    if (npcId === 'pemandu_desa') {
      this.advanceQuest('talk_raka', 1, true);
    }
  }

  onEnterRoom(roomId) {
    if (!roomId || roomId === 'outdoor') return;
    if (roomId === 'interior_cafe') {
      this.advanceQuest('visit_cafe', 1, true);
    }
    if (!this.state.visitedRooms.includes(roomId)) {
      this.state.visitedRooms.push(roomId);
      this.advanceQuest('explore_3', this.state.visitedRooms.length, true);
      this.saveState();
    }
  }

  onFishCaught(caught) {
    this.advanceQuest('first_catch', 1);
    if (caught.timingQuality === 'perfect') {
      this.advanceQuest('perfect_catch', 1, true);
    }
    if (caught.rarity && caught.rarity !== 'common') {
      this.advanceQuest('rare_catch', 1, true);
    }
  }

  onRodUpgraded(tier) {
    if (tier >= 2) {
      this.advanceQuest('upgrade_rod', 1, true);
    }
  }

  onMineOre() {
    this.advanceQuest('mine_ores', 1);
  }

  onDungeonKill() {
    this.advanceQuest('element_slayer', 1);
  }

  onDungeonClear(dungeonId) {
    if (dungeonId === 'dungeon_crystal') this.advanceQuest('clear_crystal', 1, true);
    else if (dungeonId === 'dungeon_ember') this.advanceQuest('clear_ember', 1, true);
    else if (dungeonId === 'dungeon_storm') this.advanceQuest('clear_storm', 1, true);
  }

  claimQuest(id) {
    const def = QUEST_DEFS.find((q) => q.id === id);
    if (!def || this.state.claimed[id]) return;
    const prog = Number(this.state.progress[id]) || 0;
    if (prog < def.target) return;

    this.state.claimed[id] = true;
    this.saveState();
    this.sfx?.playQuestClaim();
    this.onRewardClaimed?.({ coins: def.rewardCoins, xp: def.rewardXp, title: def.title });
    this.addXp(def.rewardXp);
    this.updateHud();
    this.renderModal();
  }

  getClaimableCount() {
    let count = 0;
    for (const q of QUEST_DEFS) {
      if (!this.state.claimed[q.id] && (this.state.progress[q.id] || 0) >= q.target) {
        count += 1;
      }
    }
    return count;
  }

  getActiveQuest() {
    // Prioritize claimable quest first, then first incomplete quest
    const claimable = QUEST_DEFS.find(
      (q) => !this.state.claimed[q.id] && (this.state.progress[q.id] || 0) >= q.target
    );
    if (claimable) return { def: claimable, done: true };
    const next = QUEST_DEFS.find((q) => !this.state.claimed[q.id]);
    return next ? { def: next, done: false } : null;
  }

  updateHud() {
    const needed = xpNeededForLevel(this.state.level);
    const pct = Math.min(100, Math.round((this.state.xp / needed) * 100));

    if (this.levelEl) {
      this.levelEl.textContent = `Lv.${this.state.level}`;
    }
    if (this.xpFillEl) {
      this.xpFillEl.style.width = `${pct}%`;
    }

    const claimable = this.getClaimableCount();
    if (this.questBtnEl) {
      this.questBtnEl.textContent = claimable > 0 ? `Misi (${claimable}!) [Q]` : 'Misi [Q]';
      this.questBtnEl.classList.toggle('has-alert', claimable > 0);
    }

    const active = this.getActiveQuest();
    if (this.trackerEl && this.trackerTextEl) {
      if (!active) {
        this.trackerTextEl.textContent = '★ Semua Misi Kota Selesai!';
        this.trackerEl.classList.remove('ready-claim');
      } else if (active.done) {
        this.trackerTextEl.textContent = `★ Klaim: ${active.def.title} (+${active.def.rewardCoins} Koin)`;
        this.trackerEl.classList.add('ready-claim');
      } else {
        const p = this.state.progress[active.def.id] || 0;
        this.trackerTextEl.textContent = `Misi: ${active.def.title} (${p}/${active.def.target})`;
        this.trackerEl.classList.remove('ready-claim');
      }
    }
  }

  toggleModal() {
    if (this.isModalOpen) this.closeModal();
    else this.openModal();
  }

  openModal() {
    this.isModalOpen = true;
    this.renderModal();
    this.modalEl.classList.remove('hidden');
  }

  closeModal() {
    if (!this.isModalOpen) return;
    this.isModalOpen = false;
    this.modalEl.classList.add('hidden');
  }

  renderModal() {
    const needed = xpNeededForLevel(this.state.level);
    if (this.summaryEl) {
      const doneCount = Object.keys(this.state.claimed).length;
      this.summaryEl.textContent = `Level ${this.state.level} • XP ${this.state.xp}/${needed} • Misi Selesai: ${doneCount}/${QUEST_DEFS.length}`;
    }

    this.listEl.innerHTML = '';
    for (const q of QUEST_DEFS) {
      const prog = Math.min(q.target, Number(this.state.progress[q.id]) || 0);
      const claimed = Boolean(this.state.claimed[q.id]);
      const ready = !claimed && prog >= q.target;

      const card = document.createElement('div');
      card.className = `quest-card${claimed ? ' claimed' : ready ? ' ready' : ''}`;

      const info = document.createElement('div');
      info.className = 'quest-info';
      info.innerHTML = `
        <div class="quest-title">${q.title}</div>
        <div class="quest-desc">${q.desc}</div>
        <div class="quest-reward">Hadiah: +${q.rewardCoins} Koin • +${q.rewardXp} XP • Progres: ${prog}/${q.target}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quest-claim-btn';
      if (claimed) {
        btn.textContent = 'Selesai ✓';
        btn.disabled = true;
      } else if (ready) {
        btn.textContent = 'Klaim!';
        btn.addEventListener('click', () => this.claimQuest(q.id));
      } else {
        btn.textContent = `${prog}/${q.target}`;
        btn.disabled = true;
      }

      card.appendChild(info);
      card.appendChild(btn);
      this.listEl.appendChild(card);
    }
  }
}
