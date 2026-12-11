/**
 * 100% Procedural WebAudio 8-Bit Chiptune SFX Synthesizer for Kota Eldoria.
 * Zero external audio files. Unlocks cleanly on first user gesture and persists mute preference.
 */

const MUTE_KEY = 'kota_eldoria_sfx_muted_v1';

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  ensureContext() {
    if (this.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore
    }
    if (!this.muted) {
      this.playUiClick();
    }
    return this.muted;
  }

  tone(freq, duration = 0.09, type = 'square', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playUiClick() {
    this.tone(620, 0.045, 'square', 0.045);
  }

  playDoor() {
    this.tone(330, 0.07, 'triangle', 0.08, 0);
    this.tone(440, 0.09, 'triangle', 0.08, 0.06);
  }

  playCast() {
    this.tone(520, 0.06, 'sine', 0.06, 0);
    this.tone(320, 0.08, 'sine', 0.07, 0.05);
    this.tone(220, 0.1, 'triangle', 0.06, 0.1);
  }

  playBite() {
    this.tone(880, 0.08, 'square', 0.08, 0);
    this.tone(1174, 0.11, 'square', 0.09, 0.08);
  }

  playCatch(rarity) {
    if (rarity === 'legendary' || rarity === 'epic') {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => this.tone(n, 0.14, 'square', 0.08, i * 0.075));
    } else if (rarity === 'rare') {
      [523, 659, 784, 988].forEach((n, i) => this.tone(n, 0.11, 'triangle', 0.09, i * 0.065));
    } else {
      this.tone(523, 0.09, 'triangle', 0.08, 0);
      this.tone(659, 0.12, 'triangle', 0.08, 0.07);
    }
  }

  playCoin() {
    this.tone(988, 0.06, 'square', 0.07, 0);
    this.tone(1319, 0.14, 'square', 0.07, 0.06);
  }

  playQuestClaim() {
    [440, 554, 659, 880].forEach((n, i) => this.tone(n, 0.12, 'square', 0.07, i * 0.07));
  }

  playLevelUp() {
    [523, 659, 784, 1046, 784, 1046].forEach((n, i) =>
      this.tone(n, i === 5 ? 0.24 : 0.09, 'square', 0.08, i * 0.075)
    );
  }

  playEmote() {
    this.tone(587, 0.06, 'sine', 0.06, 0);
    this.tone(784, 0.08, 'sine', 0.06, 0.05);
  }

  playCoffeeBuff() {
    [392, 523, 659, 784].forEach((n, i) => this.tone(n, 0.08, 'triangle', 0.08, i * 0.05));
  }

  playArcadeHit(good = true) {
    if (good) {
      this.tone(820, 0.06, 'square', 0.06, 0);
      this.tone(1120, 0.07, 'square', 0.05, 0.04);
    } else {
      this.tone(180, 0.14, 'sawtooth', 0.07, 0);
    }
  }

  playDash() {
    this.tone(540, 0.06, 'sine', 0.07, 0);
    this.tone(780, 0.07, 'triangle', 0.07, 0.03);
    this.tone(360, 0.09, 'sine', 0.05, 0.07);
  }

  playPickaxeHit() {
    this.tone(760, 0.04, 'square', 0.07, 0);
    this.tone(420, 0.06, 'triangle', 0.06, 0.03);
  }

  playOreBreak() {
    [660, 880, 1175].forEach((n, i) => this.tone(n, 0.08, 'square', 0.07, i * 0.045));
  }

  playElementHit(element) {
    if (element === 'fire') {
      this.tone(240, 0.09, 'sawtooth', 0.08, 0);
      this.tone(160, 0.11, 'sawtooth', 0.07, 0.04);
    } else if (element === 'ice') {
      this.tone(1180, 0.06, 'triangle', 0.08, 0);
      this.tone(1520, 0.08, 'sine', 0.07, 0.04);
    } else if (element === 'lightning') {
      this.tone(1420, 0.04, 'sawtooth', 0.07, 0);
      this.tone(920, 0.05, 'square', 0.08, 0.03);
      this.tone(1680, 0.06, 'sawtooth', 0.06, 0.06);
    } else {
      this.tone(620, 0.07, 'sine', 0.07, 0);
      this.tone(860, 0.09, 'triangle', 0.06, 0.04);
    }
  }

  playPlayerHurt() {
    this.tone(190, 0.09, 'sawtooth', 0.09, 0);
    this.tone(130, 0.12, 'square', 0.08, 0.06);
  }

  playBossDefeat() {
    [523, 659, 784, 1046, 1318, 1568].forEach((n, i) =>
      this.tone(n, i === 5 ? 0.28 : 0.1, 'square', 0.08, i * 0.07)
    );
  }
}
