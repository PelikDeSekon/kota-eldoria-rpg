/**
 * HTML5 Canvas 2D Renderer for Kota Eldoria.
 * Supports seamless rendering of both the 2880x2880 outdoor urban harbor city
 * and handcrafted indoor building interiors, plus live animated fishing rods & bobbers,
 * door entry/exit prompts, "[F] Memancing" prompts, speech bubbles, and adaptive minimap.
 */

import { TILE_SIZE } from './pixelEngine.js';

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

    // Ambient warm city lights / firefly motes
    this.particles = Array.from({ length: 36 }, () => ({
      x: Math.random() * world.width,
      y: Math.random() * world.height,
      vx: (Math.random() - 0.5) * 12,
      vy: -3 - Math.random() * 7,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() < 0.5 ? 2 : 3,
      gold: Math.random() < 0.65,
    }));

    this.resize();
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
      this.camera.x = (space.width - this.viewW) / 2;
      this.camera.y = (space.height - this.viewH) / 2;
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
      // Center compact indoor room gracefully (or follow if viewport is smaller than room)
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

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 2.4;
      if (p.y < 60) p.y = this.world.height - 60;
      if (p.x < 60) p.x = this.world.width - 60;
      if (p.x > this.world.width - 60) p.x = 60;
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
      fishSpot,
      isFishing,
      dialogOpen,
      fadeAlpha,
      elapsed,
      now,
    } = state;

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const isOutdoor = activeSpace.id === 'outdoor';

    const camX = Math.round(this.camera.x);
    const camY = Math.round(this.camera.y);

    // Background fill
    ctx.fillStyle = isOutdoor ? '#162421' : activeSpace.bgColor || '#131924';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Ground Layer (Chunked Outdoor City vs Handcrafted Indoor Room)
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

      // Animated Harbor Water Overlay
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

      // Highlight Pier Fishing Spots with animated pulsing ripples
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
      // Indoor room backdrop shadow + floorplan
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(10, 14, activeSpace.width, activeSpace.height);
      ctx.drawImage(activeSpace.floorCanvas, 0, 0);
      ctx.strokeStyle = '#6c7c94';
      ctx.lineWidth = 2;
      ctx.strokeRect(-1, -1, activeSpace.width + 2, activeSpace.height + 2);
    }

    // 2. Highlight active doorways subtly on ground
    for (const door of activeSpace.doors || []) {
      const pulse = 0.25 + Math.sin(elapsed * 4.2) * 0.14;
      ctx.fillStyle = `rgba(245, 200, 76, ${pulse.toFixed(2)})`;
      ctx.fillRect(Math.round(door.x - 22), Math.round(door.y - 12), 44, 10);
    }

    // 3. Y-Sorted Renderables (buildings, furniture, props, NPCs, players)
    const pad = 180;
    const renderQueue = [];
    const fountainFrame = Math.floor(elapsed * 5.2) % this.atlas.props.fountain.length;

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

    for (const item of renderQueue) {
      if (item.type === 'prop') {
        const p = item.prop;
        if (p.kind === 'building') {
          ctx.drawImage(this.atlas.buildings[p.spriteKey], p.x, p.y);
        } else if (p.kind === 'fountain') {
          ctx.drawImage(this.atlas.props.fountain[fountainFrame], p.x, p.y);
        } else {
          if (p.spriteKey === 'streetLamp') {
            this.drawWarmGlow(ctx, p.x + p.w / 2, p.y + 12, 58, 'rgba(255, 214, 112, 0.2)');
          } else if (p.spriteKey === 'holoMap') {
            this.drawWarmGlow(ctx, p.x + p.w / 2, p.y + p.h / 2, 74, 'rgba(72, 210, 255, 0.22)');
          }
          ctx.drawImage(this.atlas.props[p.spriteKey], p.x, p.y);
        }
      } else if (item.type === 'npc') {
        this.drawCharacter(ctx, item.entity, this.atlas.npcs[item.entity.spriteId], true, elapsed);
      } else if (item.type === 'player') {
        const sprites = this.atlas.getPlayerSprites(item.entity.color);
        this.drawCharacter(ctx, item.entity, sprites, false, elapsed, item.isLocal);
      }
    }

    // 4. Active Fishing Rods, Curved Lines, Bobbers & Bite Alerts (for local & remote players!)
    if (isOutdoor) {
      for (const rp of remotePlayers) {
        if (rp.fishing) this.drawFishingLineAndBobber(ctx, rp, rp.fishing, elapsed);
      }
      if (localPlayer?.fishing) {
        this.drawFishingLineAndBobber(ctx, localPlayer, localPlayer.fishing, elapsed);
      }

      // Subtle floating building title banners above enterable facades
      for (const door of activeSpace.doors) {
        if (
          door.x < camX - 160 ||
          door.x > camX + this.viewW + 160 ||
          door.y < camY - 160 ||
          door.y > camY + this.viewH + 160
        ) {
          continue;
        }
        this.drawBuildingSign(ctx, door.x, door.y - 208, door.buildingLabel);
      }

      // Ambient city light motes
      for (const p of this.particles) {
        if (p.x < camX - 20 || p.x > camX + this.viewW + 20 || p.y < camY - 20 || p.y > camY + this.viewH + 20) {
          continue;
        }
        const alpha = 0.24 + Math.sin(p.phase) * 0.2;
        ctx.fillStyle = p.gold ? `rgba(255, 230, 145, ${alpha})` : `rgba(170, 238, 255, ${alpha})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }

    // 5. Floating Nameplates
    for (const npc of npcs) {
      this.drawNameplate(ctx, npc.x, npc.y - 54, npc.name, npc.role, npc.accentColor, true);
    }
    for (const rp of remotePlayers) {
      this.drawNameplate(ctx, rp.x, rp.y - 52, rp.nickname, null, rp.color, false);
    }
    if (localPlayer) {
      this.drawNameplate(ctx, localPlayer.x, localPlayer.y - 52, localPlayer.nickname, null, localPlayer.color, false, true);
    }

    // 6. Floating Context Prompts ([E] Bicara NPC, [E] Masuk/Keluar Gedung, [F] Memancing)
    if (!dialogOpen && !isFishing) {
      const bob = Math.sin(elapsed * 5.2) * 3.5;
      if (nearestNpc) {
        this.drawActionPrompt(ctx, nearestNpc.x, nearestNpc.y - 86 + bob, 'E', 'Bicara', '#f0c456');
      } else if (nearestDoor) {
        this.drawActionPrompt(ctx, nearestDoor.x, nearestDoor.y - 46 + bob, 'E', nearestDoor.label, '#f0c456');
      }
      if (fishSpot && isOutdoor && !nearestNpc) {
        this.drawActionPrompt(ctx, localPlayer.x, localPlayer.y - 84 + bob, 'F', `Memancing (${fishSpot.spotName})`, '#5eead4');
      }
    }

    // 7. Pixel Speech Bubbles (5 seconds)
    for (const rp of remotePlayers) {
      if (rp.speechBubble && now < rp.speechBubble.expiresAt) {
        this.drawSpeechBubble(ctx, rp.x, rp.y - 74, rp.speechBubble, now);
      }
    }
    if (localPlayer?.speechBubble && now < localPlayer.speechBubble.expiresAt) {
      this.drawSpeechBubble(ctx, localPlayer.x, localPlayer.y - 74, localPlayer.speechBubble, now);
    }

    ctx.restore();

    // 8. Smooth Fade Transition when entering/exiting rooms
    if (fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(10, 14, 22, ${Math.min(1, fadeAlpha).toFixed(3)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // 9. Adaptive Real-Time Minimap (Outdoor City OR Indoor Room Floorplan)
    this.renderMinimap(state);
  }

  drawFishingLineAndBobber(ctx, player, fishing, elapsed) {
    const dir = player.dir || 'left';
    const handX = player.x + (dir === 'right' ? 14 : dir === 'left' ? -14 : 8);
    const handY = player.y - 16;

    // Pixel fishing rod extending toward bobber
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

    // Bobbing motion (violent tug during bite!)
    const bobOffset =
      fishing.phase === 'bite'
        ? Math.sin(elapsed * 28) * 4.5
        : Math.sin(elapsed * 4.2) * 1.8;
    const bx = fishing.bobberX;
    const by = fishing.bobberY + bobOffset;

    // Curved fishing line
    const midX = (tipX + bx) / 2;
    const midY = (tipY + by) / 2 + (fishing.phase === 'bite' ? 4 : 14);
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();

    // Water splash rings around bobber
    const rippleSpeed = fishing.phase === 'bite' ? 38 : 14;
    const ringR = 5 + ((elapsed * rippleSpeed) % 16);
    ctx.strokeStyle =
      fishing.phase === 'bite' ? 'rgba(255, 240, 150, 0.85)' : 'rgba(180, 240, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, fishing.bobberY + 2, ringR, ringR * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Red & white pixel fishing bobber
    ctx.fillStyle = '#181e28';
    ctx.fillRect(Math.round(bx - 5), Math.round(by - 5), 10, 10);
    ctx.fillStyle = '#e84351';
    ctx.fillRect(Math.round(bx - 4), Math.round(by - 4), 8, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(bx - 4), Math.round(by), 8, 4);

    // Dramatic bouncing "!" alert badge above bobber during bite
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
    ctx.fillStyle = 'rgba(15, 20, 30, 0.84)';
    ctx.fillRect(bx, by, w, 19);
    ctx.strokeStyle = 'rgba(212, 174, 102, 0.65)';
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
      ctx.strokeStyle = 'rgba(243, 224, 155, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(entity.x), Math.round(entity.y + 6), 16, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const drawX = Math.round(entity.x - img.width / 2);
    const drawY = Math.round(entity.y - img.height + 12 + idleBob);
    ctx.drawImage(img, drawX, drawY);
  }

  drawNameplate(ctx, x, y, name, subtitle, accentColor, isNpc, isLocal = false) {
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

    ctx.fillStyle = isNpc ? 'rgba(19, 23, 30, 0.86)' : 'rgba(13, 18, 26, 0.78)';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = isLocal ? '#f2cf72' : isNpc ? accentColor || '#d9b26f' : 'rgba(210, 220, 235, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

    if (!isNpc) {
      ctx.fillStyle = accentColor || '#3b82f6';
      ctx.fillRect(bx + 6, by + 6, 7, 7);
    }

    ctx.font = 'bold 12px "Courier New", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isNpc ? '#f9e3a8' : '#f5f2e8';
    ctx.fillText(name, Math.round(x + (isNpc ? 0 : 5)), by + 3);

    if (subtitle) {
      ctx.font = '10px "Courier New", Consolas, monospace';
      ctx.fillStyle = '#bcc6d4';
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
