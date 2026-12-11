/**
 * Online Players Roster Modal ([O]) + Authoritative Admin Control Panel ([P])
 * + Global Broadcast Banner for Kota Eldoria.
 *
 * Security note: All privileged Admin actions are verified server-side via
 * the signed HMAC session token (Authorization: Bearer + HttpOnly cookie).
 * Every player-provided string is rendered via textContent (never raw innerHTML).
 */

const TELEPORT_PRESETS = {
  square: { label: 'Alun-Alun Kota', room: 'outdoor', x: 1416, y: 1584, dir: 'up' },
  pier: { label: 'Dermaga Pelabuhan', room: 'outdoor', x: 941, y: 2040, dir: 'left' },
  quarry: { label: 'Distrik Tambang Kristal', room: 'outdoor', x: 2980, y: 1410, dir: 'right' },
  lighthouse: { label: 'Tanjung Mercusuar Selatan', room: 'outdoor', x: 1416, y: 3420, dir: 'down' },
  dungeon_crystal: { label: 'Dungeon: Gua Kristal Goblin', room: 'dungeon_crystal' },
  dungeon_ember: { label: 'Dungeon: Ruang Bawah Tanah Bara', room: 'dungeon_ember' },
  dungeon_storm: { label: 'Dungeon: Kuil Badai Kuno', room: 'dungeon_storm' },
  cafe: { label: 'Kafe Kopi Senja', room: 'interior_cafe' },
  cityhall: { label: 'Balai Kota Eldoria', room: 'interior_cityhall' },
  mart: { label: 'Mart 24 & Toko Pancing', room: 'interior_mart' },
  apartment: { label: 'Apartemen Pelabuhan', room: 'interior_apartment' },
  arcade: { label: 'Pixel Zone Arcade', room: 'interior_arcade' },
};

const WORLD_PRESETS = {
  morning: { mode: 'manual', gameMinutes: 9 * 60 + 30, isRaining: false, label: 'Pagi Cerah (09:30)' },
  sunset: { mode: 'manual', gameMinutes: 17 * 60 + 30, isRaining: false, label: 'Senja Emas (17:30)' },
  night: { mode: 'manual', gameMinutes: 22 * 60 + 30, isRaining: false, label: 'Malam Neon (22:30)' },
  rain_day: { mode: 'manual', gameMinutes: 13 * 60, isRaining: true, label: 'Hujan Siang (13:00)' },
  rain_night: { mode: 'manual', gameMinutes: 22 * 60 + 30, isRaining: true, label: 'Hujan Malam (+RNG)' },
  auto: { mode: 'auto', gameMinutes: null, isRaining: false, label: 'Siklus Waktu Otomatis' },
};

export const ROOM_NAMES = {
  outdoor: 'Kota Eldoria (Luar)',
  interior_cafe: 'Kafe Kopi Senja',
  interior_cityhall: 'Balai Kota Eldoria',
  interior_mart: 'Mart 24 & Toko Pancing',
  interior_apartment: 'Apartemen Pelabuhan',
  interior_arcade: 'Pixel Zone Arcade',
  dungeon_crystal: 'Dungeon: Gua Kristal',
  dungeon_ember: 'Dungeon: Ruang Bara',
  dungeon_storm: 'Dungeon: Kuil Badai',
};

export class OnlineAndAdminUI {
  constructor(deps) {
    this.auth = deps.auth;
    this.network = deps.network;
    this.sfx = deps.sfx;
    this.getLocalPlayer = deps.getLocalPlayer;
    this.getCurrentRoom = deps.getCurrentRoom;
    this.isAdmin = deps.isAdmin;
    this.onTeleportSelf = deps.onTeleportSelf;
    this.onSystemMessage = deps.onSystemMessage;

    this.isOnlineOpen = false;
    this.isAdminOpen = false;
    this.activeAdminTab = 'players';
    this.bannerTimer = null;
    this.statusTimer = null;

    this.cachedOnline = [];
    this.cachedAccounts = [];
    this.cachedWorldEnv = null;

    // DOM — Broadcast Banner
    this.bannerEl = document.getElementById('admin-broadcast-banner');
    this.bannerTextEl = document.getElementById('admin-broadcast-text');

    // DOM — Online Roster Modal
    this.onlineModalEl = document.getElementById('online-modal');
    this.onlineSummaryEl = document.getElementById('online-modal-summary');
    this.onlineListEl = document.getElementById('online-players-list');
    this.onlineRefreshBtn = document.getElementById('online-refresh-btn');
    this.onlineCloseBtn = document.getElementById('online-close-btn');

    // DOM — Admin Panel Modal
    this.adminModalEl = document.getElementById('admin-modal');
    this.adminSummaryEl = document.getElementById('admin-modal-summary');
    this.adminStatusEl = document.getElementById('admin-status-msg');
    this.adminRefreshBtn = document.getElementById('admin-refresh-btn');
    this.adminCloseBtn = document.getElementById('admin-close-btn');
    this.adminPlayersListEl = document.getElementById('admin-players-list');
    this.adminAccountsListEl = document.getElementById('admin-accounts-list');
    this.adminWorldEnvStateEl = document.getElementById('admin-world-env-state');

    this.adminBroadcastForm = document.getElementById('admin-broadcast-form');
    this.adminBroadcastInput = document.getElementById('admin-broadcast-input');

    this.adminGrantForm = document.getElementById('admin-grant-form');
    this.adminGrantTargetEl = document.getElementById('admin-grant-target');
    this.adminGrantCoinsEl = document.getElementById('admin-grant-coins');
    this.adminGrantXpEl = document.getElementById('admin-grant-xp');

    this.tabButtons = Array.from(document.querySelectorAll('[data-admin-tab]'));
    this.tabPanes = {
      players: document.getElementById('admin-pane-players'),
      world: document.getElementById('admin-pane-world'),
      rewards: document.getElementById('admin-pane-rewards'),
      accounts: document.getElementById('admin-pane-accounts'),
    };

    this.bindEvents();
  }

  bindEvents() {
    this.onlineCloseBtn?.addEventListener('click', () => this.closeOnline());
    this.onlineRefreshBtn?.addEventListener('click', () => {
      this.sfx?.playUiClick();
      this.refreshOnlineList();
    });
    this.onlineModalEl?.addEventListener('click', (e) => {
      if (e.target === this.onlineModalEl) this.closeOnline();
    });

    this.adminCloseBtn?.addEventListener('click', () => this.closeAdmin());
    this.adminRefreshBtn?.addEventListener('click', () => {
      this.sfx?.playUiClick();
      this.refreshAdminOverview();
    });
    this.adminModalEl?.addEventListener('click', (e) => {
      if (e.target === this.adminModalEl) this.closeAdmin();
    });

    for (const btn of this.tabButtons) {
      btn.addEventListener('click', () => {
        this.sfx?.playUiClick();
        this.setAdminTab(btn.dataset.adminTab);
      });
    }

    // Broadcast form
    this.adminBroadcastForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const message = this.adminBroadcastInput?.value.trim();
      if (!message) return;
      const res = await this.adminFetch('./api/admin/broadcast', {
        method: 'POST',
        body: { message },
      });
      if (res.ok) {
        if (this.adminBroadcastInput) this.adminBroadcastInput.value = '';
        this.showAdminStatus('Pengumuman global terkirim ke seluruh pemain!');
      } else {
        this.showAdminStatus(res.error || 'Gagal mengirim pengumuman.', true);
      }
    });

    // Global World Weather / Time presets
    document.querySelectorAll('[data-world-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const preset = WORLD_PRESETS[btn.dataset.worldPreset];
        if (!preset) return;
        this.sfx?.playUiClick();
        const res = await this.adminFetch('./api/admin/world', {
          method: 'POST',
          body: preset,
        });
        if (res.ok) {
          this.cachedWorldEnv = res.worldEnv;
          this.renderWorldEnvState();
          this.showAdminStatus(`Suasana kota diubah ke: ${preset.label}`);
        } else {
          this.showAdminStatus(res.error || 'Gagal mengubah suasana kota.', true);
        }
      });
    });

    // Instant Admin Teleport presets
    document.querySelectorAll('[data-tp-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = TELEPORT_PRESETS[btn.dataset.tpPreset];
        if (!preset) return;
        this.sfx?.playUiClick();
        this.closeAdmin();
        this.onTeleportSelf?.({
          room: preset.room,
          x: preset.x,
          y: preset.y,
          dir: preset.dir || 'up',
          label: preset.label,
        });
      });
    });

    // Quick grant chip buttons
    document.querySelectorAll('[data-grant-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [coins, xp] = String(btn.dataset.grantQuick || '500:100').split(':');
        if (this.adminGrantCoinsEl) this.adminGrantCoinsEl.value = coins;
        if (this.adminGrantXpEl) this.adminGrantXpEl.value = xp;
        this.sfx?.playUiClick();
      });
    });

    // Grant form submit
    this.adminGrantForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawVal = this.adminGrantTargetEl?.value || '';
      const coins = Number(this.adminGrantCoinsEl?.value || 0);
      const xp = Number(this.adminGrantXpEl?.value || 0);
      if (!rawVal) {
        this.showAdminStatus('Pilih target pemain atau akun terlebih dahulu.', true);
        return;
      }

      const [kind, targetKey] = rawVal.split('::');
      const body =
        kind === 'player'
          ? { playerId: targetKey, coins, xp }
          : { username: targetKey, coins, xp };

      const res = await this.adminFetch('./api/admin/grant', {
        method: 'POST',
        body,
      });
      if (res.ok) {
        this.showAdminStatus(`Berhasil mengirim +${res.coins} Koin & +${res.xp} XP ke ${res.targetLabel}!`);
        this.refreshAdminOverview();
      } else {
        this.showAdminStatus(res.error || 'Gagal mengirim hadiah.', true);
      }
    });
  }

  async adminFetch(url, { method = 'GET', body = null } = {}) {
    try {
      const headers = {};
      const token = this.auth?.getToken?.();
      if (token) headers.Authorization = `Bearer ${token}`;
      if (body !== null) headers['Content-Type'] = 'application/json';

      const resp = await fetch(url, {
        method,
        headers,
        credentials: 'same-origin',
        body: body !== null ? JSON.stringify(body) : undefined,
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.ok) {
        return { ok: false, error: data?.error || `HTTP ${resp.status}` };
      }
      return data;
    } catch {
      return { ok: false, error: 'Gagal menghubungi server.' };
    }
  }

  showBroadcastBanner(senderName, text) {
    if (!this.bannerEl || !this.bannerTextEl) return;
    this.bannerTextEl.textContent = senderName ? `${senderName}: ${text}` : text;
    this.bannerEl.classList.remove('hidden');
    if (this.bannerTimer) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.bannerEl?.classList.add('hidden');
    }, 7000);
  }

  showAdminStatus(text, isError = false) {
    if (!this.adminStatusEl) return;
    this.adminStatusEl.textContent = text;
    this.adminStatusEl.classList.toggle('is-error', isError);
    this.adminStatusEl.classList.remove('hidden');
    if (this.statusTimer) window.clearTimeout(this.statusTimer);
    this.statusTimer = window.setTimeout(() => {
      this.adminStatusEl?.classList.add('hidden');
    }, 4500);
  }

  setAdminTab(tabName) {
    this.activeAdminTab = tabName;
    for (const btn of this.tabButtons) {
      btn.classList.toggle('active', btn.dataset.adminTab === tabName);
    }
    for (const [key, pane] of Object.entries(this.tabPanes)) {
      pane?.classList.toggle('hidden', key !== tabName);
    }
  }

  // =========================================================================
  // Online Players Roster Modal [O]
  // =========================================================================

  openOnline() {
    this.closeAdmin();
    this.isOnlineOpen = true;
    this.onlineModalEl?.classList.remove('hidden');
    this.renderLocalFallbackOnlineList();
    this.refreshOnlineList();
  }

  closeOnline() {
    this.isOnlineOpen = false;
    this.onlineModalEl?.classList.add('hidden');
  }

  toggleOnline() {
    if (this.isOnlineOpen) this.closeOnline();
    else this.openOnline();
  }

  buildClientSnapshotOnlineList() {
    const out = [];
    const local = this.getLocalPlayer?.();
    if (local) {
      out.push({
        id: local.id,
        nickname: local.nickname,
        username: local.username || null,
        role: local.role || 'player',
        color: local.color,
        room: this.getCurrentRoom?.() || local.room || 'outdoor',
        roomLabel: ROOM_NAMES[this.getCurrentRoom?.() || local.room || 'outdoor'] || ROOM_NAMES.outdoor,
        x: Math.round(local.x),
        y: Math.round(local.y),
        moving: Boolean(local.moving),
        fishing: local.fishing || null,
        muted: Boolean(local.muted),
        transport: this.network?.mode || 'socket',
      });
    }
    if (this.network?.remotePlayers) {
      for (const rp of this.network.remotePlayers.values()) {
        out.push({
          id: rp.id,
          nickname: rp.nickname,
          username: rp.username || null,
          role: rp.role || 'player',
          color: rp.color,
          room: rp.room || 'outdoor',
          roomLabel: ROOM_NAMES[rp.room || 'outdoor'] || ROOM_NAMES.outdoor,
          x: Math.round(rp.x),
          y: Math.round(rp.y),
          moving: Boolean(rp.moving),
          fishing: rp.fishing || null,
          muted: Boolean(rp.muted),
          transport: rp.transport || 'socket',
        });
      }
    }
    return out;
  }

  renderLocalFallbackOnlineList() {
    const list = this.buildClientSnapshotOnlineList();
    this.cachedOnline = list;
    this.renderOnlineRows(this.onlineListEl, list, false);
    if (this.onlineSummaryEl) {
      const modeLabel = this.network?.mode === 'http' ? 'HTTP Sync' : 'Socket.io Real-Time';
      this.onlineSummaryEl.textContent = `Total: ${list.length} Pemain Online • Koneksi: ${modeLabel}`;
    }
  }

  async refreshOnlineList() {
    try {
      const resp = await fetch('./api/players/online', { cache: 'no-store' });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.ok && Array.isArray(data.players)) {
        this.cachedOnline = data.players;
        if (this.isOnlineOpen) {
          const modeLabel = this.network?.mode === 'http' ? 'HTTP Sync' : 'Socket.io Real-Time';
          if (this.onlineSummaryEl) {
            this.onlineSummaryEl.textContent = `Total: ${data.players.length} Pemain Online • Koneksi: ${modeLabel}`;
          }
          this.renderOnlineRows(this.onlineListEl, data.players, false);
        }
      }
    } catch {
      this.renderLocalFallbackOnlineList();
    }
  }

  onPlayersChangedLive() {
    if (this.isOnlineOpen) {
      this.renderLocalFallbackOnlineList();
    }
    if (this.isAdminOpen && this.isAdmin?.()) {
      this.refreshAdminOverview();
    }
  }

  // =========================================================================
  // Admin Control Center Modal [P]
  // =========================================================================

  openAdmin() {
    if (!this.isAdmin?.()) {
      this.onSystemMessage?.('Akses ditolak: Panel Admin hanya tersedia untuk akun dengan role Admin.');
      return;
    }
    this.closeOnline();
    this.isAdminOpen = true;
    this.adminModalEl?.classList.remove('hidden');
    this.refreshAdminOverview();
  }

  closeAdmin() {
    this.isAdminOpen = false;
    this.adminModalEl?.classList.add('hidden');
  }

  toggleAdmin() {
    if (this.isAdminOpen) this.closeAdmin();
    else this.openAdmin();
  }

  async refreshAdminOverview() {
    if (!this.isAdmin?.()) return;
    const res = await this.adminFetch('./api/admin/overview');
    if (!res.ok) {
      this.showAdminStatus(res.error || 'Gagal memuat data Admin.', true);
      return;
    }

    this.cachedOnline = res.onlinePlayers || [];
    this.cachedAccounts = res.accounts || [];
    this.cachedWorldEnv = res.worldEnv || null;

    if (this.adminSummaryEl) {
      const me = this.auth?.getUser?.();
      this.adminSummaryEl.textContent = `Admin @${me?.username || 'admin'} • ${this.cachedOnline.length} Online • ${this.cachedAccounts.length} Akun Terdaftar • ${res.authStorage || ''}`;
    }

    this.renderOnlineRows(this.adminPlayersListEl, this.cachedOnline, true);
    this.renderAccountsList(this.cachedAccounts);
    this.renderGrantTargets();
    this.renderWorldEnvState();
  }

  renderWorldEnvState() {
    if (!this.adminWorldEnvStateEl) return;
    const env = this.cachedWorldEnv;
    if (!env || env.mode === 'auto') {
      this.adminWorldEnvStateEl.textContent = 'Mode: Siklus Otomatis';
      return;
    }
    const mins = Number(env.gameMinutes ?? 570);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(Math.floor(mins % 60)).padStart(2, '0');
    this.adminWorldEnvStateEl.textContent = `Dikunci Admin: ${hh}:${mm} • ${env.isRaining ? 'Hujan' : 'Cerah'}`;
  }

  renderGrantTargets() {
    if (!this.adminGrantTargetEl) return;
    const prevValue = this.adminGrantTargetEl.value;
    this.adminGrantTargetEl.innerHTML = '';

    const local = this.getLocalPlayer?.();
    if (local) {
      const selfOpt = document.createElement('option');
      selfOpt.value = `player::${local.id}`;
      selfOpt.textContent = `⭐ Diri Sendiri — ${local.nickname}${local.username ? ` (@${local.username})` : ''}`;
      this.adminGrantTargetEl.appendChild(selfOpt);
    }

    for (const p of this.cachedOnline) {
      if (local && p.id === local.id) continue;
      const opt = document.createElement('option');
      opt.value = `player::${p.id}`;
      opt.textContent = `🟢 [Online] ${p.nickname}${p.username ? ` (@${p.username})` : ' (Tamu)'}`;
      this.adminGrantTargetEl.appendChild(opt);
    }

    const onlineUsers = new Set(this.cachedOnline.map((p) => p.username).filter(Boolean));
    for (const acc of this.cachedAccounts) {
      if (onlineUsers.has(acc.username)) continue;
      const opt = document.createElement('option');
      opt.value = `account::${acc.username}`;
      opt.textContent = `⚪ [Offline] ${acc.nickname} (@${acc.username}) — Lv.${acc.level}`;
      this.adminGrantTargetEl.appendChild(opt);
    }

    if (prevValue && Array.from(this.adminGrantTargetEl.options).some((o) => o.value === prevValue)) {
      this.adminGrantTargetEl.value = prevValue;
    }
  }

  renderOnlineRows(container, list, inAdminPanel) {
    if (!container) return;
    container.innerHTML = '';

    if (!list || list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bag-empty';
      empty.textContent = 'Belum ada pemain online saat ini.';
      container.appendChild(empty);
      return;
    }

    const local = this.getLocalPlayer?.();
    const viewerIsAdmin = Boolean(this.isAdmin?.());

    // Sort: Admins first, then self, then nickname
    const sorted = [...list].sort((a, b) => {
      if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
      if (local && a.id === local.id) return -1;
      if (local && b.id === local.id) return 1;
      return String(a.nickname || '').localeCompare(String(b.nickname || ''));
    });

    for (const p of sorted) {
      const isSelf = Boolean(local && p.id === local.id);
      const isTargetAdmin = p.role === 'admin';

      const row = document.createElement('div');
      row.className = `online-row${isSelf ? ' is-self' : ''}${isTargetAdmin ? ' is-admin' : ''}`;

      const main = document.createElement('div');
      main.className = 'online-row-main';

      const head = document.createElement('div');
      head.className = 'online-row-head';

      const dot = document.createElement('span');
      dot.className = 'leader-dot';
      dot.style.background = p.color || '#3b82f6';
      head.appendChild(dot);

      const nameEl = document.createElement('span');
      nameEl.className = 'online-name';
      nameEl.textContent = p.nickname;
      head.appendChild(nameEl);

      const handleEl = document.createElement('span');
      handleEl.className = 'online-handle';
      handleEl.textContent = p.username ? `@${p.username}` : '(Tamu)';
      head.appendChild(handleEl);

      if (isTargetAdmin) {
        const adminPill = document.createElement('span');
        adminPill.className = 'online-pill online-pill-admin';
        adminPill.textContent = '👑 ADMIN';
        head.appendChild(adminPill);
      }

      if (isSelf) {
        const selfPill = document.createElement('span');
        selfPill.className = 'online-pill online-pill-self';
        selfPill.textContent = 'Kamu';
        head.appendChild(selfPill);
      }

      if (p.muted) {
        const mutePill = document.createElement('span');
        mutePill.className = 'online-pill online-pill-danger';
        mutePill.textContent = '🔇 Muted';
        head.appendChild(mutePill);
      }

      const roomName = p.roomLabel || ROOM_NAMES[p.room || 'outdoor'] || ROOM_NAMES.outdoor;
      const activity = p.fishing ? '🎣 Memancing' : p.moving ? '🚶 Berjalan' : '⏸ Santai';
      const sub = document.createElement('div');
      sub.className = 'online-row-sub';
      sub.textContent = `📍 ${roomName} (${Math.round(p.x || 0)}, ${Math.round(p.y || 0)}) • ${activity}`;

      main.appendChild(head);
      main.appendChild(sub);
      row.appendChild(main);

      // Action buttons for Admins!
      if (viewerIsAdmin && !isSelf) {
        const actions = document.createElement('div');
        actions.className = 'online-row-actions';

        // Teleport self to this player
        const tpBtn = document.createElement('button');
        tpBtn.type = 'button';
        tpBtn.className = 'admin-sm-btn btn-cyan';
        tpBtn.textContent = '📍 Ke Sini';
        tpBtn.title = `Teleport ke posisi ${p.nickname}`;
        tpBtn.addEventListener('click', () => {
          this.sfx?.playUiClick();
          this.closeOnline();
          this.closeAdmin();
          this.onTeleportSelf?.({
            room: p.room || 'outdoor',
            x: Math.round(p.x || 1416),
            y: Math.round((p.y || 1584) + 36),
            dir: 'up',
            label: `Posisi ${p.nickname}`,
          });
        });
        actions.appendChild(tpBtn);

        // Summon player to Admin's current room & position
        const summonBtn = document.createElement('button');
        summonBtn.type = 'button';
        summonBtn.className = 'admin-sm-btn btn-cyan';
        summonBtn.textContent = '🧲 Tarik';
        summonBtn.title = `Tarik ${p.nickname} ke posisi Anda`;
        summonBtn.addEventListener('click', async () => {
          const me = this.getLocalPlayer?.();
          if (!me) return;
          this.sfx?.playUiClick();
          const res = await this.adminFetch('./api/admin/summon', {
            method: 'POST',
            body: {
              playerId: p.id,
              room: this.getCurrentRoom?.() || 'outdoor',
              x: Math.round(me.x + 36),
              y: Math.round(me.y),
            },
          });
          if (res.ok) {
            this.notifyAction(`Menarik ${p.nickname} ke lokasi Anda!`, inAdminPanel);
          } else {
            this.notifyAction(res.error || 'Gagal menarik pemain.', inAdminPanel, true);
          }
        });
        actions.appendChild(summonBtn);

        // Quick +500 Coins gift
        const giftBtn = document.createElement('button');
        giftBtn.type = 'button';
        giftBtn.className = 'admin-sm-btn btn-warn';
        giftBtn.textContent = '💰 +500';
        giftBtn.title = `Beri +500 Koin & +100 XP ke ${p.nickname}`;
        giftBtn.addEventListener('click', async () => {
          this.sfx?.playUiClick();
          const res = await this.adminFetch('./api/admin/grant', {
            method: 'POST',
            body: { playerId: p.id, coins: 500, xp: 100 },
          });
          if (res.ok) {
            this.notifyAction(`+500 Koin & +100 XP dikirim ke ${p.nickname}!`, inAdminPanel);
          } else {
            this.notifyAction(res.error || 'Gagal mengirim koin.', inAdminPanel, true);
          }
        });
        actions.appendChild(giftBtn);

        if (!isTargetAdmin) {
          // Mute / Unmute
          const muteBtn = document.createElement('button');
          muteBtn.type = 'button';
          muteBtn.className = 'admin-sm-btn btn-warn';
          muteBtn.textContent = p.muted ? '🔊 Unmute' : '🔇 Mute';
          muteBtn.addEventListener('click', async () => {
            this.sfx?.playUiClick();
            const res = await this.adminFetch('./api/admin/mute', {
              method: 'POST',
              body: { playerId: p.id, muted: !p.muted },
            });
            if (res.ok) {
              this.notifyAction(
                `${p.nickname} ${res.player.muted ? 'di-mute' : 'di-unmute'}.`,
                inAdminPanel
              );
              this.refreshOnlineList();
              if (this.isAdminOpen) this.refreshAdminOverview();
            } else {
              this.notifyAction(res.error || 'Gagal mute pemain.', inAdminPanel, true);
            }
          });
          actions.appendChild(muteBtn);

          // Kick
          const kickBtn = document.createElement('button');
          kickBtn.type = 'button';
          kickBtn.className = 'admin-sm-btn btn-danger';
          kickBtn.textContent = '👢 Kick';
          kickBtn.addEventListener('click', async () => {
            this.sfx?.playUiClick();
            const res = await this.adminFetch('./api/admin/kick', {
              method: 'POST',
              body: { playerId: p.id, reason: 'Dikeluarkan oleh Admin Kota Eldoria.' },
            });
            if (res.ok) {
              this.notifyAction(`${p.nickname} berhasil dikeluarkan (Kick).`, inAdminPanel);
              this.refreshOnlineList();
              if (this.isAdminOpen) this.refreshAdminOverview();
            } else {
              this.notifyAction(res.error || 'Gagal kick pemain.', inAdminPanel, true);
            }
          });
          actions.appendChild(kickBtn);
        }

        row.appendChild(actions);
      }

      container.appendChild(row);
    }
  }

  renderAccountsList(accounts) {
    if (!this.adminAccountsListEl) return;
    this.adminAccountsListEl.innerHTML = '';

    if (!accounts || accounts.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bag-empty';
      empty.textContent = 'Belum ada akun terdaftar.';
      this.adminAccountsListEl.appendChild(empty);
      return;
    }

    for (const acc of accounts) {
      const row = document.createElement('div');
      row.className = `online-row${acc.banned ? ' is-banned' : acc.role === 'admin' ? ' is-admin' : ''}`;

      const main = document.createElement('div');
      main.className = 'online-row-main';

      const head = document.createElement('div');
      head.className = 'online-row-head';

      const dot = document.createElement('span');
      dot.className = 'leader-dot';
      dot.style.background = acc.color || '#3b82f6';
      head.appendChild(dot);

      const nameEl = document.createElement('span');
      nameEl.className = 'online-name';
      nameEl.textContent = acc.nickname;
      head.appendChild(nameEl);

      const handleEl = document.createElement('span');
      handleEl.className = 'online-handle';
      handleEl.textContent = `@${acc.username}`;
      head.appendChild(handleEl);

      const rolePill = document.createElement('span');
      rolePill.className = `online-pill${acc.role === 'admin' ? ' online-pill-admin' : ''}`;
      rolePill.textContent = acc.isPrimaryAdmin
        ? '👑 ADMIN UTAMA'
        : acc.role === 'admin'
          ? '👑 ADMIN'
          : 'Player';
      head.appendChild(rolePill);

      if (acc.isOnline) {
        const livePill = document.createElement('span');
        livePill.className = 'online-pill online-pill-live';
        livePill.textContent = '🟢 Online';
        head.appendChild(livePill);
      }

      if (acc.banned) {
        const banPill = document.createElement('span');
        banPill.className = 'online-pill online-pill-danger';
        banPill.textContent = '🚫 BANNED';
        head.appendChild(banPill);
      }

      const sub = document.createElement('div');
      sub.className = 'online-row-sub';
      sub.textContent = `Lv.${acc.level} • ${acc.coins} Koin • ${acc.totalCaught} Ikan${acc.isOnline && acc.roomLabel ? ` • 📍 ${acc.roomLabel}` : ''}`;

      main.appendChild(head);
      main.appendChild(sub);
      row.appendChild(main);

      const actions = document.createElement('div');
      actions.className = 'online-row-actions';

      if (!acc.isPrimaryAdmin) {
        const roleBtn = document.createElement('button');
        roleBtn.type = 'button';
        roleBtn.className = `admin-sm-btn ${acc.role === 'admin' ? 'btn-warn' : 'btn-cyan'}`;
        roleBtn.textContent = acc.role === 'admin' ? '⬇️ Turunkan' : '👑 Jadikan Admin';
        roleBtn.addEventListener('click', async () => {
          this.sfx?.playUiClick();
          const nextRole = acc.role === 'admin' ? 'player' : 'admin';
          const res = await this.adminFetch('./api/admin/role', {
            method: 'POST',
            body: { username: acc.username, role: nextRole },
          });
          if (res.ok) {
            this.showAdminStatus(`Role @${acc.username} diubah menjadi ${nextRole.toUpperCase()}.`);
            this.refreshAdminOverview();
          } else {
            this.showAdminStatus(res.error || 'Gagal mengubah role.', true);
          }
        });
        actions.appendChild(roleBtn);
      }

      if (acc.role !== 'admin') {
        const banBtn = document.createElement('button');
        banBtn.type = 'button';
        banBtn.className = `admin-sm-btn ${acc.banned ? 'btn-cyan' : 'btn-danger'}`;
        banBtn.textContent = acc.banned ? '✅ Unban' : '🚫 Ban';
        banBtn.addEventListener('click', async () => {
          this.sfx?.playUiClick();
          const res = await this.adminFetch('./api/admin/ban', {
            method: 'POST',
            body: {
              username: acc.username,
              banned: !acc.banned,
              reason: 'Diblokir oleh Admin Kota Eldoria',
            },
          });
          if (res.ok) {
            this.showAdminStatus(
              `@${acc.username} berhasil ${res.account.banned ? 'diblokir (Ban)' : 'dibuka blokirnya (Unban)'}.`
            );
            this.refreshAdminOverview();
          } else {
            this.showAdminStatus(res.error || 'Gagal memperbarui status ban.', true);
          }
        });
        actions.appendChild(banBtn);
      }

      row.appendChild(actions);
      this.adminAccountsListEl.appendChild(row);
    }
  }

  notifyAction(text, inAdminPanel, isError = false) {
    if (inAdminPanel) {
      this.showAdminStatus(text, isError);
    } else {
      this.onSystemMessage?.(isError ? `⚠️ ${text}` : `👑 ${text}`);
    }
  }
}
