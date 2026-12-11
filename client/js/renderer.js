/**
 * HTML5 Canvas 2D Renderer v2.0 for Kota Eldoria.
 * Renders the 2880x2880 urban city + 5 enterable interiors, animated city traffic cars,
 * dynamic Day/Sunset/Night lighting with glowing streetlamps & car headlights,
 * animated rain weather, fishing lines/bobbers, synced pixel emotes, floating XP/coin popups,
 * indoor interactive object prompts, speech bubbles, and adaptive minimap.
 */

import { TILE_SIZE } from './pixelEngine.js';

const EMOTE_META = {
  wave: { glyph: '👋', bg: '#274c77', border: '#7dd3fc' },
  heart: { glyph: '❤️', bg: '#5c1f2e', border: '#fb7185' },
  laugh: { glyph: '😂', bg: '#574317', border: '#facc15' },
  fish: { glyph: '🐟', bg: '#154454', border: '#5eead4' },
  coffee: { glyph: '☕', bg: '#4a3222', border: '#f5b870' },
  star: { glyph: '⭐', bg: '#4f3b11', border: '#fde047' },
};

export class WorldRenderer {
  constructor(canvas, minimapCanvas, world, atlas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas.getContext('2d');
    this.world = world;
    this.atlas = atlas;

    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.camera = {
      x: 1416 - this.viewW / 2,
      y: 1460 - this.viewH / 2,
    };

    // Ambient warm city light motes
    this.particles = Array.from({ length: 36 }, () => ({
      x: Math.random() * world.width,
      y: Math.random() * world.height,
      vx: (Math.random() - 0.5) * 12,
      vy: -3 - Math.random() * 7,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() < 0.5 ? 2 : 3,
      gold: Math.random() < 0.65,
    }));

    // Screen-space pixel rain drops for rainy weather
    this.rainDrops = Array.from({ length: 95 }, () => ({
      x: Math.random() * 1920,
      y: Math.random() * 1080,
      len: 10 + Math.random() * 10,
      speed: 440 + Math.random() * 180,
    }));

    // Floating world popups (e.g., "+40 Koin", "LEVEL UP!", "+25% Speed!")
    this.floatingTexts = [];

    // Combat, Mining, Dash (3 tall air rings: 74, 56, 40px), and Level-Up (84px pixel beam) VFX
    this.levelUpBeams = [];
    this.dashRings = [];
    this.vfxParticles = [];
    this.slashArcs = [];
    this.lightningBolts = [];
    this.burstRings = [];
    this.shakeTime = 0;
    this.shakeDuration = 0.01;
    this.shakeIntensity = 0;

    this.resize();
  }

  addFloatingText(x, y, text, color = '#ffe58f') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      age: 0,
      duration: 1.7,
    });
  }

  addScreenShake(intensity = 4, duration = 0.14) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  /**
   * Level-Up VFX: Drop an 84px pixel light beam on the hero; flash white, then narrow out.
   */
  triggerLevelUpBeam(x, y) {
    this.levelUpBeams.push({
      x,
      y,
      baseWidth: 84, // Exact 84px pixel beam!
      age: 0,
      duration: 0.96,
      followLocal: true,
    });
    // Rising radiant pixel sparkles along the 84px column
    for (let i = 0; i < 24; i += 1) {
      this.vfxParticles.push({
        x: x + (Math.random() - 0.5) * 80,
        y: y + 8 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 28,
        vy: -70 - Math.random() * 110,
        size: Math.random() < 0.5 ? 3 : 6,
        color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fef08a' : '#7dd3fc',
        age: 0,
        duration: 0.55 + Math.random() * 0.4,
      });
    }
    this.addScreenShake(5, 0.2);
  }

  /**
   * Shift Dash VFX: Pop 3 tall air rings along the path: 74, 56 and 40px in radius.
   */
  triggerDashRings(startX, startY, endX, endY) {
    const specs = [
      { t: 0.14, radius: 74, delay: 0.0 },
      { t: 0.5, radius: 56, delay: 0.045 },
      { t: 0.86, radius: 40, delay: 0.09 },
    ];
    const dx = endX - startX;
    const dy = endY - startY;
    for (const s of specs) {
      this.dashRings.push({
        x: startX + dx * s.t,
        y: startY + dy * s.t - 14,
        radius: s.radius, // Tall air ring radius: 74px, 56px, 40px!
        delay: s.delay,
        age: -s.delay,
        duration: 0.4,
      });
    }
    // Crisp wind trail pixel flecks
    for (let i = 0; i < 14; i += 1) {
      const f = Math.random();
      this.vfxParticles.push({
        x: startX + dx * f + (Math.random() - 0.5) * 22,
        y: startY + dy * f - 14 + (Math.random() - 0.5) * 38,
        vx: -dx * 0.45 + (Math.random() - 0.5) * 35,
        vy: -dy * 0.45 + (Math.random() - 0.5) * 35,
        size: 3,
        color: i % 2 === 0 ? '#ffffff' : '#bae6fd',
        age: 0,
        duration: 0.28 + Math.random() * 0.16,
      });
    }
  }

  spawnSlashArc(x, y, dir, color, glow, radius = 50) {
    const angleMap = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    this.slashArcs.push({
      x,
      y,
      angle: angleMap[dir] ?? 0,
      color,
      glow: glow || '#ffffff',
      radius,
      age: 0,
      duration: 0.22,
    });
  }

  spawnElementalHit(x, y, element, color, glow = '#ffffff') {
    const count = element === 'mine' ? 10 : 16;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 65 + Math.random() * 145;
      const vyBias = element === 'fire' ? -55 : element === 'mine' ? -30 : 0;
      this.vfxParticles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + vyBias,
        size: i % 3 === 0 ? 6 : 3,
        color: i % 3 === 0 ? glow : color,
        age: 0,
        duration: 0.26 + Math.random() * 0.24,
      });
    }
    if (element === 'ice' || element === 'wind') {
      this.burstRings.push({
        x,
        y,
        maxRadius: element === 'wind' ? 46 : 36,
        color,
        glow,
        age: 0,
        duration: 0.25,
      });
    }
  }

  spawnLightningBolt(x1, y1, x2, y2) {
    const segments = 6;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i += 1) {
      const t = i / segments;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 28,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 28,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningBolts.push({ points: pts, age: 0, duration: 0.24 });
  }

  spawnElementalBurst(x, y, element, color, glow, maxRadius = 155) {
    this.burstRings.push({
      x,
      y,
      maxRadius,
      color,
      glow: glow || '#ffffff',
      age: 0,
      duration: 0.38,
    });
    this.spawnElementalHit(x, y, element, color, glow);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  snapCameraTo(space, target) {
    if (space.id !== 'outdoor') {
      this.camera.x =
        this.viewW >= space.width
          ? (space.width - this.viewW) / 2
          : Math.max(0, Math.min(space.width - this.viewW, (target?.x || space.width / 2) - this.viewW / 2));
      this.camera.y =
        this.viewH >= space.height
          ? (space.height - this.viewH) / 2
          : Math.max(0, Math.min(space.height - this.viewH, (target?.y || space.height / 2) - this.viewH / 2));
      return;
    }
    const maxX = Math.max(0, space.width - this.viewW);
    const maxY = Math.max(0, space.height - this.viewH);
    this.camera.x = Math.max(0, Math.min(maxX, (target?.x || 1416) - this.viewW / 2));
    this.camera.y = Math.max(0, Math.min(maxY, (target?.y || 1520) - this.viewH / 2));
  }

  updateCamera(space, target, dt, elapsed) {
    let desiredX;
    let desiredY;

    if (space.id !== 'outdoor') {
      desiredX =
        this.viewW >= space.width
          ? (space.width - this.viewW) / 2
          : Math.max(0, Math.min(space.width - this.viewW, (target?.x || space.width / 2) - this.viewW / 2));
      desiredY =
        this.viewH >= space.height
          ? (space.height - this.viewH) / 2
          : Math.max(0, Math.min(space.height - this.viewH, (target?.y || space.height / 2) - this.viewH / 2));
    } else if (target) {
      desiredX = target.x - this.viewW / 2;
      desiredY = target.y - this.viewH / 2;
      const maxX = Math.max(0, space.width - this.viewW);
      const maxY = Math.max(0, space.height - this.viewH);
      desiredX = Math.max(0, Math.min(maxX, desiredX));
      desiredY = Math.max(0, Math.min(maxY, desiredY));
    } else {
      desiredX = 1416 + Math.cos(elapsed * 0.22) * 90 - this.viewW / 2;
      desiredY = 1470 + Math.sin(elapsed * 0.18) * 55 - this.viewH / 2;
      const maxX = Math.max(0, space.width - this.viewW);
      const maxY = Math.max(0, space.height - this.viewH);
      desiredX = Math.max(0, Math.min(maxX, desiredX));
      desiredY = Math.max(0, Math.min(maxY, desiredY));
    }

    const smooth = 1 - Math.exp(-9 * dt);
    this.camera.x += (desiredX - this.camera.x) * smooth;
    this.camera.y += (desiredY - this.camera.y) * smooth;
  }

  updateParticles(dt, isRaining = false) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 2.4;
      if (p.y < 60) p.y = this.world.height - 60;
      if (p.x < 60) p.x = this.world.width - 60;
      if (p.x > this.world.width - 60) p.x = 60;
    }

    if (isRaining) {
      for (const r of this.rainDrops) {
        r.x -= r.speed * 0.22 * dt;
        r.y += r.speed * dt;
        if (r.y > this.viewH + 20) {
          r.y = -20;
          r.x = Math.random() * (this.viewW + 180);
        }
        if (r.x < -30) {
          r.x = this.viewW + 20;
        }
      }
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      ft.y -= 32 * dt;
      if (ft.age >= ft.duration) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.levelUpBeams.length - 1; i >= 0; i -= 1) {
      const b = this.levelUpBeams[i];
      b.age += dt;
      if (b.age >= b.duration) this.levelUpBeams.splice(i, 1);
    }

    for (let i = this.dashRings.length - 1; i >= 0; i -= 1) {
      const r = this.dashRings[i];
      r.age += dt;
      if (r.age >= r.duration) this.dashRings.splice(i, 1);
    }

    for (let i = this.vfxParticles.length - 1; i >= 0; i -= 1) {
      const p = this.vfxParticles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-2.8 * dt);
      if (p.age >= p.duration) this.vfxParticles.splice(i, 1);
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i -= 1) {
      const s = this.slashArcs[i];
      s.age += dt;
      if (s.age >= s.duration) this.slashArcs.splice(i, 1);
    }

    for (let i = this.lightningBolts.length - 1; i >= 0; i -= 1) {
      const l = this.lightningBolts[i];
      l.age += dt;
      if (l.age >= l.duration) this.lightningBolts.splice(i, 1);
    }

    for (let i = this.burstRings.length - 1; i >= 0; i -= 1) {
      const b = this.burstRings[i];
      b.age += dt;
      if (b.age >= b.duration) this.burstRings.splice(i, 1);
    }
  }

  render(state) {
    const {
      activeSpace,
      localPlayer,
      remotePlayers,
      npcs,
      nearestNpc,
      nearestDoor,
      nearestObject,
      fishSpot,
      isFishing,
      dialogOpen,
      envState,
      fadeAlpha,
      elapsed,
      now,
    } = state;

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const isOutdoor = activeSpace.id === 'outdoor';
    const nightStrength = isOutdoor ? envState?.nightStrength || 0 : 0;
    const sunsetStrength = isOutdoor ? envState?.sunsetStrength || 0 : 0;
    const isRaining = isOutdoor && Boolean(envState?.isRaining);

    const shakeRatio = this.shakeTime > 0 ? this.shakeTime / Math.max(0.01, this.shakeDuration) : 0;
    const shakeX = shakeRatio > 0 ? Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity * shakeRatio) : 0;
    const shakeY = shakeRatio > 0 ? Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity * shakeRatio) : 0;

    const camX = Math.round(this.camera.x) + shakeX;
    const camY = Math.round(this.camera.y) + shakeY;

    ctx.fillStyle = isOutdoor ? '#162421' : activeSpace.bgColor || '#131924';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Ground Layer
    if (isOutdoor) {
      for (const chunk of activeSpace.terrainChunks) {
        if (
          chunk.x + chunk.size < camX ||
          chunk.x > camX + this.viewW ||
          chunk.y + chunk.size < camY ||
          chunk.y > camY + this.viewH
        ) {
          continue;
        }
        ctx.drawImage(chunk.canvas, chunk.x, chunk.y);
      }

      const waterFrame = Math.floor(elapsed * 2.4) % this.atlas.tiles.water.length;
      const waterImg = this.atlas.tiles.water[waterFrame];
      for (const wt of activeSpace.waterTileList) {
        const wx = wt.tx * TILE_SIZE;
        const wy = wt.ty * TILE_SIZE;
        if (
          wx + TILE_SIZE < camX ||
          wx > camX + this.viewW ||
          wy + TILE_SIZE < camY ||
          wy > camY + this.viewH
        ) {
          continue;
        }
        ctx.drawImage(waterImg, wx, wy);
      }

      for (const spot of activeSpace.fishingSpots) {
        const r1 = 10 + ((elapsed * 16) % 18);
        const a1 = Math.max(0, 1 - (r1 - 10) / 18) * 0.65;
        ctx.strokeStyle = `rgba(148, 240, 255, ${a1.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(spot.bobberX, spot.bobberY, r1, r1 * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(10, 14, activeSpace.width, activeSpace.height);
      ctx.drawImage(activeSpace.floorCanvas, 0, 0);
      ctx.strokeStyle = activeSpace.isDungeon ? '#7c5cbf' : '#6c7c94';
      ctx.lineWidth = 2;
      ctx.strokeRect(-1, -1, activeSpace.width + 2, activeSpace.height + 2);
    }

    // 2. Highlight active doorways & interactive stations
    for (const door of activeSpace.doors || []) {
      const pulse = 0.25 + Math.sin(elapsed * 4.2) * 0.14;
      ctx.fillStyle = door.isDungeonPortal
        ? `rgba(192, 132, 252, ${(pulse + 0.12).toFixed(2)})`
        : `rgba(245, 200, 76, ${pulse.toFixed(2)})`;
      ctx.fillRect(Math.round(door.x - 22), Math.round(door.y - 12), 44, 10);
    }
    if (activeSpace.interactables) {
      for (const obj of activeSpace.interactables) {
        const pulse = 0.24 + Math.sin(elapsed * 4.8) * 0.14;
        ctx.strokeStyle = obj.color || `rgba(94, 234, 212, ${pulse.toFixed(2)})`;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(obj.x, obj.y, 18, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // 3. Y-Sorted Renderables (buildings, portals, ores, props, cars, monsters, NPCs, players)
    const pad = 220;
    const renderQueue = [];
    const fountainFrame = Math.floor(elapsed * 5.2) % this.atlas.props.fountain.length;
    const glowLights = [];

    for (const prop of activeSpace.props) {
      if (
        prop.x + prop.w < camX - pad ||
        prop.x > camX + this.viewW + pad ||
        prop.y + prop.h < camY - pad ||
        prop.y > camY + this.viewH + pad
      ) {
        continue;
      }
      renderQueue.push({ type: 'prop', footY: prop.footY, prop });
      if (prop.spriteKey === 'streetLamp' || prop.spriteKey === 'dungeonTorch') {
        glowLights.push({
          x: prop.x + prop.w / 2,
          y: prop.y + 12,
          r: 62 + nightStrength * 52,
          color: `rgba(255, 214, 112, ${(0.2 + nightStrength * 0.36).toFixed(2)})`,
        });
      } else if (prop.kind === 'portal') {
        glowLights.push({
          x: prop.x + prop.w / 2,
          y: prop.y + prop.h / 2 + 6,
          r: 92,
          color: 'rgba(168, 85, 247, 0.34)',
        });
      } else if (prop.kind === 'building' && nightStrength > 0.1) {
        glowLights.push({
          x: prop.x + prop.w / 2,
          y: prop.y + prop.h - 24,
          r: 95,
          color: `rgba(255, 210, 120, ${(nightStrength * 0.28).toFixed(2)})`,
        });
      } else if (prop.kind === 'fountain' && nightStrength > 0.1) {
        glowLights.push({
          x: prop.x + prop.w / 2,
          y: prop.y + prop.h / 2,
          r: 96,
          color: `rgba(94, 224, 255, ${(nightStrength * 0.32).toFixed(2)})`,
        });
      }
    }

    // Queue Mineable Ore Veins
    if (activeSpace.oreNodes) {
      for (const ore of activeSpace.oreNodes) {
        if (ore.hp <= 0) continue;
        if (
          ore.x < camX - pad ||
          ore.x > camX + this.viewW + pad ||
          ore.y < camY - pad ||
          ore.y > camY + this.viewH + pad
        ) {
          continue;
        }
        renderQueue.push({ type: 'ore', footY: ore.y + 14, ore });
      }
    }

    // Queue Dungeon Treasure Chest & Monsters
    if (activeSpace.isDungeon && activeSpace.dungeonState) {
      const ds = activeSpace.dungeonState;
      if (ds.bossDefeated && ds.chestPos) {
        renderQueue.push({
          type: 'chest',
          footY: ds.chestPos.y + 14,
          x: ds.chestPos.x,
          y: ds.chestPos.y,
          opened: ds.chestOpened,
        });
      }
      for (const enemy of ds.enemies) {
        if (!enemy.alive) continue;
        renderQueue.push({ type: 'enemy', footY: enemy.y + 10, enemy });
      }
    }

    if (isOutdoor && activeSpace.cars) {
      for (const car of activeSpace.cars) {
        if (
          car.x < camX - pad ||
          car.x > camX + this.viewW + pad ||
          car.y < camY - pad ||
          car.y > camY + this.viewH + pad
        ) {
          continue;
        }
        renderQueue.push({ type: 'car', footY: car.y + 12, car });
        if (nightStrength > 0.15) {
          const hx = car.x + (car.dir === 'right' ? 48 : car.dir === 'left' ? -48 : 0);
          const hy = car.y + (car.dir === 'down' ? 46 : car.dir === 'up' ? -46 : 0);
          glowLights.push({
            x: hx,
            y: hy,
            r: 56,
            color: `rgba(255, 245, 175, ${(nightStrength * 0.38).toFixed(2)})`,
          });
        }
      }
    }

    for (const npc of npcs) {
      renderQueue.push({ type: 'npc', footY: npc.y + 8, entity: npc });
    }
    for (const rp of remotePlayers) {
      renderQueue.push({ type: 'player', footY: rp.y + 8, entity: rp, isLocal: false });
    }
    if (localPlayer) {
      renderQueue.push({ type: 'player', footY: localPlayer.y + 8, entity: localPlayer, isLocal: true });
    }

    renderQueue.sort((a, b) => a.footY - b.footY);

    // Draw Dash 3 Tall Air Rings (74, 56, 40px) behind/around hero trail
    this.drawDashRings(ctx);

    for (const item of renderQueue) {
      if (item.type === 'prop') {
        const p = item.prop;
        if (p.kind === 'building') {
          const img = this.atlas.buildings[p.spriteKey] || this.atlas.props[p.spriteKey];
          if (img) ctx.drawImage(img, p.x, p.y);
        } else if (p.kind === 'fountain') {
          ctx.drawImage(this.atlas.props.fountain[fountainFrame], p.x, p.y);
        } else {
          if (
            p.spriteKey === 'holoMap' ||
            p.spriteKey === 'arcadeCabinet' ||
            p.spriteKey === 'arcadeCabinetAlt' ||
            p.spriteKey === 'healShrine'
          ) {
            this.drawWarmGlow(ctx, p.x + p.w / 2, p.y + p.h / 2, 56, 'rgba(94, 234, 212, 0.22)');
          }
          const img = this.atlas.props[p.spriteKey];
          if (img) ctx.drawImage(img, p.x, p.y);
        }
      } else if (item.type === 'ore') {
        this.drawOreNode(ctx, item.ore, elapsed);
      } else if (item.type === 'chest') {
        const img = item.opened ? this.atlas.props.chest_open : this.atlas.props.chest_closed;
        if (img) {
          this.drawWarmGlow(ctx, item.x, item.y, 64, 'rgba(250, 204, 21, 0.35)');
          ctx.drawImage(img, Math.round(item.x - 24), Math.round(item.y - 24));
        }
      } else if (item.type === 'enemy') {
        this.drawMonster(ctx, item.enemy, elapsed);
      } else if (item.type === 'car') {
        const sprite = this.atlas.cars[item.car.type]?.[item.car.dir];
        if (sprite) {
          ctx.drawImage(
            sprite,
            Math.round(item.car.x - sprite.width / 2),
            Math.round(item.car.y - sprite.height / 2)
          );
        }
      } else if (item.type === 'npc') {
        this.drawCharacter(ctx, item.entity, this.atlas.npcs[item.entity.spriteId], true, elapsed);
      } else if (item.type === 'player') {
        const sprites = this.atlas.getPlayerSprites(item.entity.color);
        this.drawCharacter(ctx, item.entity, sprites, false, elapsed, item.isLocal);
      }
    }

    // 4. Active Fishing Rods, Lines & Bobbers + Building & Portal Signs
    if (isOutdoor) {
      for (const rp of remotePlayers) {
        if (rp.fishing) this.drawFishingLineAndBobber(ctx, rp, rp.fishing, elapsed);
      }
      if (localPlayer?.fishing) {
        this.drawFishingLineAndBobber(ctx, localPlayer, localPlayer.fishing, elapsed);
      }

      for (const door of activeSpace.doors) {
        if (
          door.x < camX - 180 ||
          door.x > camX + this.viewW + 180 ||
          door.y < camY - 180 ||
          door.y > camY + this.viewH + 180
        ) {
          continue;
        }
        const signOffset = door.isDungeonPortal ? 168 : 208;
        this.drawBuildingSign(ctx, door.x, door.y - signOffset, door.buildingLabel);
      }

      for (const p of this.particles) {
        if (p.x < camX - 20 || p.x > camX + this.viewW + 20 || p.y < camY - 20 || p.y > camY + this.viewH + 20) {
          continue;
        }
        const alpha = (0.22 + nightStrength * 0.35) + Math.sin(p.phase) * 0.2;
        ctx.fillStyle = p.gold ? `rgba(255, 230, 145, ${alpha})` : `rgba(170, 238, 255, ${alpha})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }

    // 4b. Elemental Combat Hit VFX (Slash Arcs, Shockwaves, Chain Lightning, Sparks)
    this.drawBurstRings(ctx);
    this.drawSlashArcs(ctx);
    this.drawLightningBolts(ctx);
    this.drawVfxParticles(ctx);

    // 5. Dynamic Day/Sunset/Night Lighting Layer + Glowing Lamps/Headlights
    if (isOutdoor && (nightStrength > 0.01 || sunsetStrength > 0.01)) {
      if (sunsetStrength > 0.01) {
        ctx.fillStyle = `rgba(235, 118, 52, ${(sunsetStrength * 0.22).toFixed(3)})`;
        ctx.fillRect(camX, camY, this.viewW, this.viewH);
      }
      if (nightStrength > 0.01) {
        ctx.fillStyle = `rgba(10, 18, 38, ${(nightStrength * 0.5).toFixed(3)})`;
        ctx.fillRect(camX, camY, this.viewW, this.viewH);
      }
    }

    // Warm streetlamp / portal / torch glow halos rendered ON TOP of twilight tint
    if (glowLights.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const g of glowLights) {
        this.drawWarmGlow(ctx, g.x, g.y, g.r, g.color);
      }
      ctx.restore();
    }

    // 5b. Level-Up 84px Pixel Light Beam (Drops on hero, flashes bright white, then narrows out!)
    this.drawLevelUpBeams(ctx, camY, localPlayer);

    // 6. Floating Nameplates (always crisp above lighting!)
    for (const npc of npcs) {
      this.drawNameplate(ctx, npc.x, npc.y - 54, npc.name, npc.role, npc.accentColor, true);
    }
    for (const rp of remotePlayers) {
      const rpIsAdmin = rp.role === 'admin';
      this.drawNameplate(
        ctx,
        rp.x,
        rp.y - 52,
        rpIsAdmin ? `👑 ${rp.nickname}` : rp.nickname,
        rpIsAdmin ? 'ADMIN' : null,
        rp.color,
        false,
        false,
        rpIsAdmin
      );
    }
    if (localPlayer) {
      const selfIsAdmin = localPlayer.role === 'admin';
      this.drawNameplate(
        ctx,
        localPlayer.x,
        localPlayer.y - 52,
        selfIsAdmin ? `👑 ${localPlayer.nickname}` : localPlayer.nickname,
        selfIsAdmin ? 'ADMIN' : null,
        localPlayer.color,
        false,
        true,
        selfIsAdmin
      );
    }

    // 7. Synced Pixel Emotes above characters
    for (const rp of remotePlayers) {
      if (rp.emote && Date.now() < rp.emote.expiresAt) {
        this.drawEmoteBubble(ctx, rp.x, rp.y - 80, rp.emote, elapsed);
      }
    }
    if (localPlayer?.emote && Date.now() < localPlayer.emote.expiresAt) {
      this.drawEmoteBubble(ctx, localPlayer.x, localPlayer.y - 80, localPlayer.emote, elapsed);
    }

    // 8. Context Action Prompts
    if (!dialogOpen && !isFishing) {
      const bob = Math.sin(elapsed * 5.2) * 3.5;
      if (nearestNpc) {
        this.drawActionPrompt(ctx, nearestNpc.x, nearestNpc.y - 86 + bob, 'E', 'Bicara', '#f0c456');
      } else if (nearestObject) {
        this.drawActionPrompt(
          ctx,
          nearestObject.x,
          nearestObject.y - 46 + bob,
          'E',
          nearestObject.label,
          nearestObject.color || '#5eead4'
        );
      } else if (nearestDoor) {
        this.drawActionPrompt(ctx, nearestDoor.x, nearestDoor.y - 46 + bob, 'E', nearestDoor.label, '#f0c456');
      }
      if (fishSpot && isOutdoor && !nearestNpc) {
        this.drawActionPrompt(
          ctx,
          localPlayer.x,
          localPlayer.y - 84 + bob,
          'F',
          `Memancing (${fishSpot.spotName})`,
          '#5eead4'
        );
      }
    }

    // 9. Pixel Speech Bubbles
    for (const rp of remotePlayers) {
      if (rp.speechBubble && now < rp.speechBubble.expiresAt) {
        this.drawSpeechBubble(ctx, rp.x, rp.y - 74, rp.speechBubble, now);
      }
    }
    if (localPlayer?.speechBubble && now < localPlayer.speechBubble.expiresAt) {
      this.drawSpeechBubble(ctx, localPlayer.x, localPlayer.y - 74, localPlayer.speechBubble, now);
    }

    // 10. Floating XP / Coin / Level-Up Popups
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.age / ft.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 13px "Courier New", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#11161f';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    }

    ctx.restore();

    // 11. Screen-space Rain Overlay (outdoors only)
    if (isRaining) {
      ctx.save();
      ctx.strokeStyle = 'rgba(165, 222, 255, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const r of this.rainDrops) {
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.24, r.y + r.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 12. Room Fade Transition Overlay
    if (fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(10, 14, 22, ${Math.min(1, fadeAlpha).toFixed(3)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // 13. Adaptive Real-Time Minimap
    this.renderMinimap(state);
  }

  drawEmoteBubble(ctx, x, y, emote, elapsed) {
    const meta = EMOTE_META[emote.id] || EMOTE_META.wave;
    const bob = Math.sin(elapsed * 8) * 3;
    const bx = Math.round(x - 16);
    const by = Math.round(y - 30 + bob);

    ctx.save();
    ctx.fillStyle = meta.bg;
    ctx.fillRect(bx, by, 32, 28);
    ctx.strokeStyle = meta.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, 30, 26);

    ctx.fillStyle = meta.border;
    ctx.fillRect(Math.round(x - 3), by + 28, 6, 3);

    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.glyph, Math.round(x), by + 14);
    ctx.restore();
  }

  drawFishingLineAndBobber(ctx, player, fishing, elapsed) {
    const dir = player.dir || 'left';
    const handX = player.x + (dir === 'right' ? 14 : dir === 'left' ? -14 : 8);
    const handY = player.y - 16;

    const angle = Math.atan2(fishing.bobberY - handY, fishing.bobberX - handX);
    const tipX = handX + Math.cos(angle) * 34;
    const tipY = handY + Math.sin(angle) * 34 - 14;

    ctx.save();
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#d4a36a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    const bobOffset =
      fishing.phase === 'bite' ? Math.sin(elapsed * 28) * 4.5 : Math.sin(elapsed * 4.2) * 1.8;
    const bx = fishing.bobberX;
    const by = fishing.bobberY + bobOffset;

    const midX = (tipX + bx) / 2;
    const midY = (tipY + by) / 2 + (fishing.phase === 'bite' ? 4 : 14);
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();

    const rippleSpeed = fishing.phase === 'bite' ? 38 : 14;
    const ringR = 5 + ((elapsed * rippleSpeed) % 16);
    ctx.strokeStyle =
      fishing.phase === 'bite' ? 'rgba(255, 240, 150, 0.85)' : 'rgba(180, 240, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, fishing.bobberY + 2, ringR, ringR * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#181e28';
    ctx.fillRect(Math.round(bx - 5), Math.round(by - 5), 10, 10);
    ctx.fillStyle = '#e84351';
    ctx.fillRect(Math.round(bx - 4), Math.round(by - 4), 8, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(bx - 4), Math.round(by), 8, 4);

    if (fishing.phase === 'bite') {
      const bounce = Math.abs(Math.sin(elapsed * 14)) * 7;
      const ax = Math.round(bx);
      const ay = Math.round(by - 28 - bounce);
      ctx.fillStyle = '#181d26';
      ctx.fillRect(ax - 10, ay - 12, 20, 22);
      ctx.fillStyle = '#f5c84c';
      ctx.fillRect(ax - 8, ay - 10, 16, 18);
      ctx.fillStyle = '#181d26';
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', ax, ay - 1);
    }

    ctx.restore();
  }

  drawBuildingSign(ctx, x, y, title) {
    if (!title) return;
    ctx.save();
    ctx.font = 'bold 11px "Courier New", Consolas, monospace';
    const w = Math.ceil(ctx.measureText(title).width + 16);
    const bx = Math.round(x - w / 2);
    const by = Math.round(y);
    ctx.fillStyle = 'rgba(15, 20, 30, 0.86)';
    ctx.fillRect(bx, by, w, 19);
    ctx.strokeStyle = 'rgba(212, 174, 102, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 18);
    ctx.fillStyle = '#f5e7c4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, Math.round(x), by + 10);
    ctx.restore();
  }

  drawWarmGlow(ctx, cx, cy, radius, innerColor) {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCharacter(ctx, entity, spriteSet, isNpc, elapsed, isLocal = false) {
    const dir = spriteSet[entity.dir] ? entity.dir : 'down';
    let frameIdx = 0;
    if (entity.moving) {
      const cycle = Math.floor(entity.animTime * 8) % 4;
      frameIdx = cycle === 0 ? 1 : cycle === 2 ? 2 : 0;
    }

    const img = spriteSet[dir][frameIdx];
    const idleBob = isNpc && !entity.moving ? (Math.sin(elapsed * 2.6 + entity.x * 0.05) > 0.5 ? -1 : 0) : 0;

    if (isLocal) {
      ctx.strokeStyle = entity.speedBoost ? 'rgba(94, 234, 212, 0.75)' : 'rgba(243, 224, 155, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(entity.x), Math.round(entity.y + 6), 16, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const drawX = Math.round(entity.x - img.width / 2);
    const drawY = Math.round(entity.y - img.height + 12 + idleBob);

    // Draw equipped hand item behind character when facing up, or in front otherwise
    const shouldDrawHand = !isNpc && !entity.fishing && this.atlas.handItems;
    if (shouldDrawHand && dir === 'up') {
      this.drawHandItem(ctx, entity, dir, elapsed);
    }

    ctx.drawImage(img, drawX, drawY);

    if (shouldDrawHand && dir !== 'up') {
      this.drawHandItem(ctx, entity, dir, elapsed);
    }
  }

  drawNameplate(ctx, x, y, name, subtitle, accentColor, isNpc, isLocal = false, isAdmin = false) {
    ctx.save();
    ctx.font = 'bold 12px "Courier New", Consolas, monospace';
    const nameWidth = ctx.measureText(name).width;
    let subWidth = 0;
    if (subtitle) {
      ctx.font = '10px "Courier New", Consolas, monospace';
      subWidth = ctx.measureText(subtitle).width;
    }

    const dotSpace = isNpc ? 0 : 12;
    const boxW = Math.ceil(Math.max(nameWidth + dotSpace, subWidth) + 14);
    const boxH = subtitle ? 28 : 19;
    const bx = Math.round(x - boxW / 2);
    const by = Math.round(y - boxH);

    ctx.fillStyle = isAdmin
      ? 'rgba(38, 29, 10, 0.9)'
      : isNpc
        ? 'rgba(19, 23, 30, 0.86)'
        : 'rgba(13, 18, 26, 0.78)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = isAdmin
      ? '#f5c84c'
      : isLocal
        ? '#f2cf72'
        : isNpc
          ? accentColor || '#d9b26f'
          : 'rgba(210, 220, 235, 0.35)';
    ctx.lineWidth = isAdmin ? 1.5 : 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

    if (!isNpc) {
      ctx.fillStyle = accentColor || '#3b82f6';
      ctx.fillRect(bx + 6, by + 6, 7, 7);
    }

    ctx.font = 'bold 12px "Courier New", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isAdmin ? '#ffe896' : isNpc ? '#f9e3a8' : '#f5f2e8';
    ctx.fillText(name, Math.round(x + (isNpc ? 0 : 5)), by + 3);

    if (subtitle) {
      ctx.font = '10px "Courier New", Consolas, monospace';
      ctx.fillStyle = isAdmin ? '#f5c84c' : '#bcc6d4';
      ctx.fillText(subtitle, Math.round(x), by + 16);
    }
    ctx.restore();
  }

  drawActionPrompt(ctx, x, y, keyChar, label, borderColor = '#f0c456') {
    ctx.save();
    ctx.font = 'bold 12px "Courier New", Consolas, monospace';
    const textW = ctx.measureText(label).width;
    const totalW = Math.ceil(textW + 38);
    const h = 24;
    const bx = Math.round(x - totalW / 2);
    const by = Math.round(y - h);

    ctx.fillStyle = 'rgba(14, 20, 29, 0.94)';
    ctx.fillRect(bx, by, totalW, h);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, totalW - 2, h - 2);

    ctx.fillStyle = borderColor;
    ctx.fillRect(bx + 5, by + 4, 16, 16);
    ctx.fillStyle = '#141922';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(keyChar, bx + 13, by + 12.5);

    ctx.fillStyle = '#fff5db';
    ctx.textAlign = 'left';
    ctx.fillText(label, bx + 26, by + 12.5);

    ctx.fillStyle = borderColor;
    ctx.fillRect(Math.round(x - 3), by + h, 6, 3);
    ctx.fillRect(Math.round(x - 1), by + h + 3, 2, 2);
    ctx.restore();
  }

  drawSpeechBubble(ctx, x, y, bubble, now) {
    const remaining = bubble.expiresAt - now;
    if (remaining <= 0) return;

    const fadeAlpha = remaining < 550 ? Math.max(0, remaining / 550) : 1;
    const age = now - bubble.createdAt;
    const popOffset = age < 140 ? (1 - age / 140) * 6 : 0;

    ctx.save();
    ctx.globalAlpha = fadeAlpha;
    ctx.font = 'bold 12px "Courier New", Consolas, monospace';

    const maxWidth = 210;
    const words = bubble.text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = 15;
    let maxLineW = 0;
    for (const line of lines) {
      maxLineW = Math.max(maxLineW, ctx.measureText(line).width);
    }

    const padX = 10;
    const padY = 7;
    const boxW = Math.ceil(Math.max(44, maxLineW + padX * 2));
    const boxH = lines.length * lineHeight + padY * 2 - 2;
    const bx = Math.round(x - boxW / 2);
    const by = Math.round(y - boxH - 8 + popOffset);

    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(bx - 2, by, boxW + 4, boxH);
    ctx.fillRect(bx, by - 2, boxW, boxH + 4);

    ctx.fillStyle = '#f8f3e6';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = '#e5dcc7';
    ctx.fillRect(bx, by + boxH - 3, boxW, 3);

    const px = Math.round(x);
    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(px - 5, by + boxH + 2, 10, 3);
    ctx.fillRect(px - 3, by + boxH + 5, 6, 3);
    ctx.fillStyle = '#f8f3e6';
    ctx.fillRect(px - 3, by + boxH, 6, 4);
    ctx.fillRect(px - 1, by + boxH + 4, 2, 2);

    ctx.fillStyle = '#1c212b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], px, by + padY + i * lineHeight);
    }
    ctx.restore();
  }

  drawHandItem(ctx, entity, dir, elapsed) {
    const itemType = entity.equippedItem || 'pickaxe';
    const element = entity.element || 'fire';
    const spriteKey = itemType === 'blade' ? `blade_${element}` : itemType;
    const sprite = this.atlas.handItems?.[spriteKey];
    if (!sprite) return;

    const bob = entity.moving ? Math.sin(entity.animTime * 10) * 1.5 : Math.sin(elapsed * 3) * 0.8;
    const swing = entity.swingProgress || 0;
    const swingAngle = swing > 0 ? Math.sin(swing * Math.PI) * 1.45 : 0;

    let ox = 14;
    let oy = -15 + bob;
    let flipX = 1;
    let baseAngle = 0.08;

    if (dir === 'left') {
      ox = -15;
      oy = -15 + bob;
      flipX = -1;
      baseAngle = -0.08;
    } else if (dir === 'right') {
      ox = 15;
      oy = -15 + bob;
      flipX = 1;
      baseAngle = 0.08;
    } else if (dir === 'up') {
      ox = 12;
      oy = -22 + bob;
      baseAngle = -0.22;
    } else {
      ox = 14;
      oy = -14 + bob;
      baseAngle = 0.14;
    }

    ctx.save();
    ctx.translate(Math.round(entity.x + ox), Math.round(entity.y + oy));
    ctx.scale(flipX, 1);
    ctx.rotate(baseAngle + swingAngle);
    ctx.drawImage(sprite, -8, -sprite.height + 10);
    ctx.restore();
  }

  drawOreNode(ctx, ore, elapsed) {
    const sprite = this.atlas.ores?.[ore.type];
    if (!sprite) return;
    const shake = ore.hitFlash > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    const dx = Math.round(ore.x - 24 + shake);
    const dy = Math.round(ore.y - 24);

    // Subtle crystal gleam pulse
    const pulse = 0.12 + Math.sin(elapsed * 3.5 + ore.x * 0.04) * 0.07;
    this.drawWarmGlow(ctx, ore.x, ore.y - 4, 34, `rgba(125, 211, 252, ${pulse.toFixed(2)})`);
    ctx.drawImage(sprite, dx, dy);

    if (ore.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(dx + 8, dy + 8, 32, 30);
      ctx.restore();
    }

    // Show cracking HP bar once struck
    if (ore.hp < ore.maxHp) {
      const bw = 36;
      const bx = Math.round(ore.x - bw / 2);
      const by = Math.round(ore.y - 30);
      ctx.fillStyle = '#141820';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = ore.color || '#f5c84c';
      ctx.fillRect(bx, by, Math.round((ore.hp / ore.maxHp) * bw), 5);
    }
  }

  drawMonster(ctx, enemy, elapsed) {
    const sprite = this.atlas.monsters?.[enemy.spriteId];
    if (!sprite) return;
    const bob = Math.sin(elapsed * (enemy.isBoss ? 3.5 : 5.2) + enemy.x * 0.04) * 2.5;
    const dx = Math.round(enemy.x - sprite.width / 2);
    const dy = Math.round(enemy.y - sprite.height + 14 + bob);

    if (enemy.isBoss) {
      this.drawWarmGlow(ctx, enemy.x, enemy.y - 14, 66, 'rgba(249, 115, 22, 0.25)');
    }

    ctx.drawImage(sprite, dx, dy);

    // Hit white flash!
    if (enemy.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(dx + 6, dy + 6, sprite.width - 12, sprite.height - 14);
      ctx.restore();
    }

    // Freeze icy tint overlay
    if (enemy.freezeTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#67e8f9';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 2;
      ctx.fillRect(dx + 4, dy + 8, sprite.width - 8, sprite.height - 14);
      ctx.strokeRect(dx + 4, dy + 8, sprite.width - 8, sprite.height - 14);
      ctx.restore();
    }

    // Burn flickering ember sparks
    if (enemy.burnTimer > 0) {
      const fx = Math.round(enemy.x + Math.sin(elapsed * 18) * 12);
      const fy = Math.round(dy + 8 - ((elapsed * 30) % 14));
      ctx.fillStyle = '#ff6b35';
      ctx.fillRect(fx, fy, 6, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fx + 1, fy + 1, 3, 3);
    }

    // Enemy Name & HP Bar
    const barW = enemy.isBoss ? 68 : 42;
    const bx = Math.round(enemy.x - barW / 2);
    const by = Math.round(dy - 10);
    ctx.fillStyle = '#12161f';
    ctx.fillRect(bx - 1, by - 1, barW + 2, 7);
    ctx.fillStyle = enemy.isBoss ? '#f59e0b' : '#ef4444';
    ctx.fillRect(bx, by, Math.max(0, Math.round((enemy.hp / enemy.maxHp) * barW)), 5);

    if (enemy.isBoss) {
      ctx.save();
      ctx.font = 'bold 11px "Courier New", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`👑 ${enemy.name}`, Math.round(enemy.x), by - 5);
      ctx.restore();
    }
  }

  /**
   * Level-Up VFX: Drop an 84px pixel light beam on the hero; flash white, then narrow out.
   */
  drawLevelUpBeams(ctx, camY, localPlayer) {
    if (this.levelUpBeams.length === 0) return;
    ctx.save();
    for (const b of this.levelUpBeams) {
      const cx = Math.round(b.followLocal && localPlayer ? localPlayer.x : b.x);
      const footY = Math.round((b.followLocal && localPlayer ? localPlayer.y : b.y) + 10);
      const topY = Math.round(camY - 24);
      const totalH = Math.max(120, footY - topY);

      const t = b.age;
      const dropEnd = 0.14;
      const flashEnd = 0.36;

      let beamW = 84; // Exact 84px pixel beam width!
      let curBottom = footY;
      let isWhiteFlash = false;
      let alpha = 1;

      if (t < dropEnd) {
        // Phase 1: Drop straight down onto hero at full 84px width
        const p = t / dropEnd;
        curBottom = Math.round(topY + totalH * p);
        beamW = 84;
      } else if (t < flashEnd) {
        // Phase 2: Full 84px pure WHITE flash!
        beamW = 84;
        isWhiteFlash = true;
      } else {
        // Phase 3: Narrow out from 84px -> 0px in crisp 3px pixel steps!
        const p = Math.min(1, (t - flashEnd) / Math.max(0.01, b.duration - flashEnd));
        const eased = p * p;
        beamW = Math.round((84 * (1 - eased)) / 3) * 3;
        alpha = Math.max(0, 1 - p * 0.72);
      }

      if (beamW <= 0) continue;
      const leftX = Math.round(cx - beamW / 2);
      const drawH = Math.max(0, curBottom - topY);

      ctx.globalAlpha = alpha;
      if (isWhiteFlash) {
        // Intense 84px pure white pixel light beam + ground impact flash
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(leftX, topY, beamW, drawH);
        // Pixel-stepped bright halo impact ring at hero's feet
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(leftX - 6, footY - 9, beamW + 12, 12);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(leftX - 3, topY, 3, drawH);
        ctx.fillRect(leftX + beamW, topY, 3, drawH);
      } else {
        // Outer golden-cyan pixel borders + pure white center column
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(leftX, topY, beamW, drawH);
        if (beamW >= 12) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(leftX + 3, topY, beamW - 6, drawH);
        }
        if (beamW >= 24) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(leftX + 9, topY, beamW - 18, drawH);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(leftX + Math.floor(beamW / 3), topY, Math.max(3, Math.floor(beamW / 3)), drawH);
        }
        // Crisp pixel light pad at hero's feet
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(leftX, footY - 6, beamW, 6);
      }
    }
    ctx.restore();
  }

  /**
   * Shift Dash VFX: Pop 3 tall pixel air rings along the path: 74, 56 and 40px in radius.
   */
  drawDashRings(ctx) {
    if (this.dashRings.length === 0) return;
    ctx.save();
    for (const r of this.dashRings) {
      if (r.age < 0) continue;
      const p = Math.min(1, r.age / r.duration);
      // Fast energetic "pop" open, then slight airy expansion & crisp fade
      const popScale = p < 0.16 ? 0.52 + (p / 0.16) * 0.48 : 1.0 + (p - 0.16) * 0.08;
      const ry = r.radius * popScale; // Exact tall air ring vertical radius: 74, 56, 40px!
      const rx = Math.max(10, ry * 0.36); // Tall slender air ring proportions
      const alpha = Math.max(0, 1 - p * p);

      const segments = Math.max(24, Math.round(r.radius * 0.65));
      ctx.globalAlpha = alpha;

      // Pixel-quantized tall air ring (3x3 pixel blocks around the elliptical ring)
      for (let i = 0; i < segments; i += 1) {
        const ang = (Math.PI * 2 * i) / segments;
        const px = Math.round((r.x + Math.cos(ang) * rx) / 3) * 3;
        const py = Math.round((r.y + Math.sin(ang) * ry) / 3) * 3;
        ctx.fillStyle = p < 0.22 ? '#ffffff' : '#bae6fd';
        ctx.fillRect(px - 1, py - 1, 4, 4);
      }

      // Crisp inner pure-white highlight ring
      ctx.globalAlpha = alpha * 0.85;
      for (let i = 0; i < segments; i += 2) {
        const ang = (Math.PI * 2 * i) / segments;
        const px = Math.round((r.x + Math.cos(ang) * (rx - 3)) / 3) * 3;
        const py = Math.round((r.y + Math.sin(ang) * (ry - 3)) / 3) * 3;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 3, 3);
      }
    }
    ctx.restore();
  }

  drawSlashArcs(ctx) {
    if (this.slashArcs.length === 0) return;
    ctx.save();
    for (const s of this.slashArcs) {
      const p = Math.min(1, s.age / s.duration);
      const alpha = 1 - p;
      ctx.globalAlpha = alpha;
      const startA = s.angle - 1.1;
      const endA = s.angle + 1.1;
      const steps = 14;
      for (let i = 0; i <= steps; i += 1) {
        const a = startA + ((endA - startA) * i) / steps;
        const rad = s.radius * (0.75 + p * 0.35);
        const px = Math.round((s.x + Math.cos(a) * rad) / 3) * 3;
        const py = Math.round((s.y + Math.sin(a) * rad) / 3) * 3;
        ctx.fillStyle = s.color;
        ctx.fillRect(px - 3, py - 3, 6, 6);
        ctx.fillStyle = s.glow;
        ctx.fillRect(px - 1, py - 1, 3, 3);
      }
    }
    ctx.restore();
  }

  drawBurstRings(ctx) {
    if (this.burstRings.length === 0) return;
    ctx.save();
    for (const b of this.burstRings) {
      const p = Math.min(1, b.age / b.duration);
      const rad = Math.max(8, b.maxRadius * (0.2 + p * 0.85));
      ctx.globalAlpha = Math.max(0, 1 - p);
      const steps = Math.max(20, Math.round(rad * 0.55));
      for (let i = 0; i < steps; i += 1) {
        const a = (Math.PI * 2 * i) / steps;
        const px = Math.round((b.x + Math.cos(a) * rad) / 3) * 3;
        const py = Math.round((b.y + Math.sin(a) * rad * 0.72) / 3) * 3;
        ctx.fillStyle = i % 2 === 0 ? b.glow : b.color;
        ctx.fillRect(px - 2, py - 2, 5, 5);
      }
    }
    ctx.restore();
  }

  drawLightningBolts(ctx) {
    if (this.lightningBolts.length === 0) return;
    ctx.save();
    for (const l of this.lightningBolts) {
      const alpha = Math.max(0, 1 - l.age / l.duration);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 6;
      ctx.beginPath();
      l.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawVfxParticles(ctx) {
    if (this.vfxParticles.length === 0) return;
    ctx.save();
    for (const p of this.vfxParticles) {
      const alpha = Math.max(0, 1 - p.age / p.duration);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.restore();
  }

  renderMinimap(state) {
    const { activeSpace, localPlayer, remotePlayers, npcs, elapsed } = state;
    const mctx = this.minimapCtx;
    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;

    mctx.imageSmoothingEnabled = false;
    mctx.clearRect(0, 0, mw, mh);
    mctx.drawImage(activeSpace.minimapBase, 0, 0, mw, mh);

    const sx = mw / activeSpace.width;
    const sy = mh / activeSpace.height;

    if (activeSpace.id === 'outdoor') {
      mctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      mctx.lineWidth = 1;
      mctx.strokeRect(
        Math.round(this.camera.x * sx) + 0.5,
        Math.round(this.camera.y * sy) + 0.5,
        Math.round(this.viewW * sx),
        Math.round(this.viewH * sy)
      );
    }

    // Show Dungeon Monsters & Boss on Minimap
    if (activeSpace.isDungeon && activeSpace.dungeonState?.enemies) {
      for (const e of activeSpace.dungeonState.enemies) {
        if (!e.alive) continue;
        const ex = Math.round(e.x * sx);
        const ey = Math.round(e.y * sy);
        mctx.fillStyle = e.isBoss ? '#f59e0b' : '#ef4444';
        const sz = e.isBoss ? 6 : 4;
        mctx.fillRect(ex - sz / 2, ey - sz / 2, sz, sz);
      }
    }

    for (const npc of npcs) {
      const nx = Math.round(npc.x * sx);
      const ny = Math.round(npc.y * sy);
      mctx.fillStyle = '#141820';
      mctx.fillRect(nx - 3, ny - 3, 6, 6);
      mctx.fillStyle = '#f5c84c';
      mctx.fillRect(nx - 2, ny - 2, 4, 4);
    }

    for (const rp of remotePlayers) {
      const rx = Math.round(rp.x * sx);
      const ry = Math.round(rp.y * sy);
      mctx.fillStyle = '#10141c';
      mctx.fillRect(rx - 3, ry - 3, 6, 6);
      mctx.fillStyle = rp.color || '#60a5fa';
      mctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    if (localPlayer) {
      const lx = Math.round(localPlayer.x * sx);
      const ly = Math.round(localPlayer.y * sy);
      const pulse = 5 + Math.sin(elapsed * 6) * 2;
      mctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      mctx.lineWidth = 1.5;
      mctx.beginPath();
      mctx.arc(lx, ly, pulse, 0, Math.PI * 2);
      mctx.stroke();

      mctx.fillStyle = '#11161f';
      mctx.fillRect(lx - 3, ly - 3, 6, 6);
      mctx.fillStyle = '#ffffff';
      mctx.fillRect(lx - 2, ly - 2, 4, 4);
    }
  }
}
