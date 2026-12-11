/**
 * Playable Retro Pixel Arcade Mini-Game ("Tangkap Bintang Pixel")
 * Accessible inside Pixel Zone Arcade! Players catch falling stars & neon crystals
 * for 20 seconds to earn bonus Koin Eldoria & XP.
 */

const HIGHSCORE_KEY = 'kota_eldoria_arcade_hs_v1';

export class ArcadeMiniGame {
  constructor({ onFinish, sfx }) {
    this.onFinish = onFinish;
    this.sfx = sfx;

    this.modalEl = document.getElementById('arcade-modal');
    this.canvas = document.getElementById('arcade-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.scoreEl = document.getElementById('arcade-score');
    this.timerEl = document.getElementById('arcade-timer');
    this.bestEl = document.getElementById('arcade-best');
    this.startBtn = document.getElementById('arcade-start-btn');
    this.closeBtn = document.getElementById('arcade-close-btn');
    this.resultEl = document.getElementById('arcade-result-text');

    this.isOpen = false;
    this.running = false;
    this.rafId = null;
    this.storageKey = HIGHSCORE_KEY;
    this.highScore = 0;

    this.basketX = 180;
    this.basketW = 64;
    this.score = 0;
    this.timeLeft = 20;
    this.items = [];
    this.spawnCooldown = 0;
    this.keys = new Set();
    this.lastTs = 0;

    this.bindEvents();
  }

  setAccountScope(username, serverHighScore = null) {
    this.storageKey = username ? `kota_eldoria_arcade_hs_u_${username}` : HIGHSCORE_KEY;
    if (typeof serverHighScore === 'number' && Number.isFinite(serverHighScore)) {
      this.highScore = Math.max(0, Math.round(serverHighScore));
    } else {
      try {
        this.highScore = Number(window.localStorage.getItem(this.storageKey)) || 0;
      } catch {
        this.highScore = 0;
      }
    }
  }

  getHighScore() {
    return this.highScore;
  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close());
    this.startBtn?.addEventListener('click', () => this.startRound());

    // Mouse / Touch drag support directly on arcade canvas
    const moveToClientX = (clientX) => {
      if (!this.running) return;
      const rect = this.canvas.getBoundingClientRect();
      const rel = ((clientX - rect.left) / rect.width) * this.canvas.width;
      this.basketX = Math.max(this.basketW / 2, Math.min(this.canvas.width - this.basketW / 2, rel));
    };

    this.canvas?.addEventListener('mousemove', (e) => moveToClientX(e.clientX));
    this.canvas?.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches[0]) {
          e.preventDefault();
          moveToClientX(e.touches[0].clientX);
        }
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.add('left');
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.add('right');
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.delete('left');
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.delete('right');
    });
  }

  open() {
    this.isOpen = true;
    this.running = false;
    this.keys.clear();
    this.bestEl.textContent = `Rekor: ${this.highScore}`;
    this.scoreEl.textContent = 'Skor: 0';
    this.timerEl.textContent = '20 dtk';
    this.resultEl.textContent = 'Tangkap bintang emas (+10) & kristal cyan (+25), hindari glitch merah!';
    this.startBtn.textContent = 'Mulai Main!';
    this.startBtn.disabled = false;
    this.modalEl.classList.remove('hidden');
    this.drawIdleScreen();
  }

  close() {
    if (!this.isOpen) return;
    this.running = false;
    this.isOpen = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.modalEl.classList.add('hidden');
  }

  startRound() {
    this.running = true;
    this.score = 0;
    this.timeLeft = 20;
    this.basketX = this.canvas.width / 2;
    this.items = [];
    this.spawnCooldown = 0.2;
    this.resultEl.textContent = 'Gerakkan keranjang dengan A/D, Panah, atau Mouse!';
    this.startBtn.disabled = true;
    this.startBtn.textContent = 'Sedang Bermain...';
    this.lastTs = performance.now();
    this.sfx?.playUiClick();
    this.loop(this.lastTs);
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTs) / 1000);
    this.lastTs = now;

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.finishRound();
      return;
    }

    // Move basket via keyboard
    const speed = 290;
    if (this.keys.has('left')) this.basketX -= speed * dt;
    if (this.keys.has('right')) this.basketX += speed * dt;
    this.basketX = Math.max(this.basketW / 2, Math.min(this.canvas.width - this.basketW / 2, this.basketX));

    // Spawn falling objects
    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0) {
      this.spawnCooldown = 0.36 + Math.random() * 0.28;
      const r = Math.random();
      const kind = r < 0.2 ? 'crystal' : r < 0.42 ? 'glitch' : 'star';
      this.items.push({
        kind,
        x: 20 + Math.random() * (this.canvas.width - 40),
        y: -14,
        speed: kind === 'crystal' ? 190 : kind === 'glitch' ? 165 : 145 + Math.random() * 45,
      });
    }

    // Update falling objects & collisions
    const basketY = this.canvas.height - 26;
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const it = this.items[i];
      it.y += it.speed * dt;

      if (
        it.y >= basketY - 10 &&
        it.y <= basketY + 14 &&
        Math.abs(it.x - this.basketX) <= this.basketW / 2 + 8
      ) {
        if (it.kind === 'star') {
          this.score += 10;
          this.sfx?.playArcadeHit(true);
        } else if (it.kind === 'crystal') {
          this.score += 25;
          this.sfx?.playArcadeHit(true);
        } else {
          this.score = Math.max(0, this.score - 15);
          this.sfx?.playArcadeHit(false);
        }
        this.items.splice(i, 1);
        continue;
      }

      if (it.y > this.canvas.height + 20) {
        this.items.splice(i, 1);
      }
    }

    this.scoreEl.textContent = `Skor: ${this.score}`;
    this.timerEl.textContent = `${Math.ceil(this.timeLeft)} dtk`;
    this.drawFrame();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  finishRound() {
    this.running = false;
    this.timerEl.textContent = '0 dtk';
    const rewardCoins = Math.max(8, Math.round(this.score * 0.35));
    const rewardXp = Math.max(15, Math.round(this.score * 0.25));

    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        window.localStorage.setItem(this.storageKey, String(this.highScore));
      } catch {
        // ignore
      }
    }

    this.bestEl.textContent = `Rekor: ${this.highScore}`;
    this.resultEl.textContent = `Selesai! Skor ${this.score} → Hadiah +${rewardCoins} Koin & +${rewardXp} XP!`;
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'Main Lagi!';
    this.sfx?.playCoin();
    this.onFinish?.({ score: this.score, coins: rewardCoins, xp: rewardXp });
    this.drawFrame();
  }

  drawIdleScreen() {
    const ctx = this.ctx;
    ctx.fillStyle = '#0f1726';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TANGKAP BINTANG PIXEL', this.canvas.width / 2, 100);
    ctx.fillStyle = '#f5c84c';
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText('Tekan "Mulai Main!" untuk bermain (20 detik)', this.canvas.width / 2, 130);
  }

  drawFrame() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.fillStyle = '#0f1726';
    ctx.fillRect(0, 0, W, H);

    // Subtle retro scanlines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }

    // Draw falling pixel items
    for (const it of this.items) {
      const ix = Math.round(it.x);
      const iy = Math.round(it.y);
      if (it.kind === 'star') {
        ctx.fillStyle = '#f5c84c';
        ctx.fillRect(ix - 6, iy - 6, 12, 12);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(ix - 3, iy - 3, 6, 6);
      } else if (it.kind === 'crystal') {
        ctx.fillStyle = '#38d9c0';
        ctx.fillRect(ix - 6, iy - 8, 12, 16);
        ctx.fillStyle = '#d8fff9';
        ctx.fillRect(ix - 2, iy - 5, 4, 10);
      } else {
        ctx.fillStyle = '#e84351';
        ctx.fillRect(ix - 7, iy - 7, 14, 14);
        ctx.fillStyle = '#181e2b';
        ctx.fillRect(ix - 3, iy - 3, 6, 6);
      }
    }

    // Draw player pixel catcher paddle
    const bx = Math.round(this.basketX - this.basketW / 2);
    const by = H - 26;
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(bx, by, this.basketW, 12);
    ctx.fillStyle = '#182433';
    ctx.fillRect(bx + 3, by + 3, this.basketW - 6, 6);
    ctx.fillStyle = '#f5c84c';
    ctx.fillRect(bx + 8, by + 4, this.basketW - 16, 4);
  }
}
