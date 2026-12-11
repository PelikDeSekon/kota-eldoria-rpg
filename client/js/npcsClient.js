/**
 * Room-aware client-side NPC entity controller for Kota Eldoria.
 * Manages collision-safe patrol AI across both outdoor city streets and indoor buildings,
 * NPC body collision, and proximity detection for "[E] Bicara".
 */

export const INTERACT_RADIUS = 96;

export class NpcManager {
  constructor(getSpace) {
    this.getSpace = getSpace;
    this.npcs = [];
    this.activeTalkNpcId = null;
  }

  loadFromData(npcDataList) {
    this.npcs = npcDataList.map((data, idx) => ({
      ...data,
      room: data.room || 'outdoor',
      homeX: data.x,
      homeY: data.y,
      x: data.x,
      y: data.y,
      dir: data.dir || 'down',
      moving: false,
      animTime: idx * 0.7,
      waitTimer: 1.5 + idx * 0.8,
      targetX: data.x,
      targetY: data.y,
    }));
  }

  getNpcsInRoom(roomId) {
    return this.npcs.filter((n) => n.room === roomId);
  }

  setTalkingNpc(npcId, playerPos) {
    this.activeTalkNpcId = npcId;
    if (!npcId || !playerPos) return;
    const npc = this.getById(npcId);
    if (!npc) return;
    npc.moving = false;
    npc.dir = this.computeFacingDir(npc.x, npc.y, playerPos.x, playerPos.y);
  }

  getById(id) {
    return this.npcs.find((n) => n.id === id) ?? null;
  }

  computeFacingDir(fromX, fromY, toX, toY) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx >= 0 ? 'right' : 'left';
    }
    return dy >= 0 ? 'down' : 'up';
  }

  update(dt, localPlayer, currentRoom) {
    for (const npc of this.npcs) {
      npc.animTime += dt;
      const space = this.getSpace(npc.room);
      if (!space) continue;

      const sameRoomAsLocal = localPlayer && npc.room === currentRoom;

      if (npc.id === this.activeTalkNpcId && sameRoomAsLocal) {
        npc.moving = false;
        npc.dir = this.computeFacingDir(npc.x, npc.y, localPlayer.x, localPlayer.y);
        continue;
      }

      if (!npc.patrol) continue;

      if (npc.waitTimer > 0) {
        npc.waitTimer -= dt;
        npc.moving = false;
        if (npc.waitTimer <= 0) {
          const { minX, maxX, minY, maxY } = npc.patrol;
          for (let attempt = 0; attempt < 5; attempt += 1) {
            const candidateX = minX + Math.random() * (maxX - minX);
            const candidateY = minY + Math.random() * (maxY - minY);
            if (!space.isBlocked(candidateX, candidateY, 15, 11)) {
              npc.targetX = candidateX;
              npc.targetY = candidateY;
              break;
            }
          }
        }
        continue;
      }

      const dx = npc.targetX - npc.x;
      const dy = npc.targetY - npc.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 4) {
        npc.moving = false;
        npc.waitTimer = 2.2 + Math.random() * 2.8;
        continue;
      }

      const speed = npc.patrol.speed || 34;
      const step = Math.min(dist, speed * dt);
      const nx = npc.x + (dx / dist) * step;
      const ny = npc.y + (dy / dist) * step;

      const blockedBySpace = space.isBlocked(nx, ny, 14, 10);
      const blockedByPlayer =
        sameRoomAsLocal && Math.hypot(nx - localPlayer.x, ny - localPlayer.y) < 32;

      if (!blockedBySpace && !blockedByPlayer) {
        npc.x = nx;
        npc.y = ny;
        npc.moving = true;
        npc.dir = this.computeFacingDir(0, 0, dx, dy);
      } else {
        npc.moving = false;
        npc.waitTimer = 1.4;
      }
    }
  }

  isBlockedByNpc(x, y, roomId, minDist = 30) {
    for (const npc of this.npcs) {
      if (npc.room !== roomId) continue;
      if (Math.hypot(x - npc.x, y - npc.y) < minDist) {
        return true;
      }
    }
    return false;
  }

  findNearestInteractable(player, roomId) {
    if (!player) return null;
    let best = null;
    let bestDist = INTERACT_RADIUS;

    for (const npc of this.npcs) {
      if (npc.room !== roomId) continue;
      const dist = Math.hypot(npc.x - player.x, npc.y - player.y);
      if (dist <= bestDist) {
        best = npc;
        bestDist = dist;
      }
    }
    return best;
  }
}
