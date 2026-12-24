// The lantern-bearer: health, stamina, sprint, sword, ember stag mount,
// sail skiff, inventory, coins, shards, XP and a save that survives reloads.
import { WORLD, clamp, isWater } from './world-map-biomes-landmarks.js';

export function createPlayer() {
  return {
    x: 560, y: 2070, vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false,
    hp: 86, maxHp: 100, stamina: 74, maxStamina: 100, xp: 35, level: 3,
    coins: 48, shards: 4, mounted: false, sailing: false, attackTimer: 0,
    hurtTimer: 0, lanternGlow: 1,
    inventory: { fish: 2, herb: 3, ore: 2, wood: 2, tonic: 1, 'lantern-oil': 0, 'trail-cake': 1 },
  };
}

export function movePlayer(player, input, dt) {
  const sprinting = input.sprint && player.stamina > 1 && !player.mounted;
  let speed = player.mounted ? 430 : player.sailing ? 300 : sprinting ? 285 : 195;
  if (isWater(player.x, player.y) && !player.sailing && !player.mounted) speed *= 0.45; // wading
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  player.moving = Boolean(input.left || input.right || input.up || input.down);
  if (player.moving) {
    player.x = clamp(player.x + dx * speed * dt, 50, WORLD.width - 50);
    player.y = clamp(player.y + dy * speed * dt, 60, WORLD.height - 40);
    if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
    player.walkPhase += dt * (player.mounted ? 11 : sprinting ? 13 : 9);
    if (sprinting) player.stamina = clamp(player.stamina - 26 * dt, 0, player.maxStamina);
    if (player.mounted) player.stamina = clamp(player.stamina - 5 * dt, 0, player.maxStamina);
  }
  if (!sprinting) player.stamina = clamp(player.stamina + (player.moving ? 7 : 16) * dt, 0, player.maxStamina);
  player.attackTimer = Math.max(0, player.attackTimer - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  return { speed, sprinting };
}

export function damagePlayer(player, amount) {
  player.hp = clamp(player.hp - amount, 0, player.maxHp);
  player.hurtTimer = 0.35;
  return player.hp <= 0;
}

export function healPlayer(player, amount) {
  player.hp = clamp(player.hp + amount, 0, player.maxHp);
  return player.hp;
}

export function useTonic(player) {
  if ((player.inventory.tonic || 0) < 1) return false;
  player.inventory.tonic -= 1;
  healPlayer(player, 50);
  player.stamina = player.maxStamina;
  return true;
}

export function gainXp(player, amount) {
  player.xp += amount;
  while (player.xp >= 100) { player.xp -= 100; player.level += 1; player.maxHp += 10; player.hp = player.maxHp; }
  return player.level;
}

export function serializeSave(state) {
  return JSON.stringify({
    player: state.player, questIndex: state.questIndex, questProgress: state.questProgress,
    npcMemory: state.npcs.map((n) => [n.id, n.memory]),
    lanternsLit: state.lanterns.filter((l) => l.lit).map((l) => l.id),
    shardsTaken: state.shards.filter((s) => s.taken).map((s) => s.id),
    shrinesLit: state.shrinesLit, bellRung: state.bellRung, dayTime: state.dayTime,
  });
}

export function applySave(state, json) {
  try {
    const data = JSON.parse(json);
    Object.assign(state.player, data.player);
    state.questIndex = data.questIndex; state.questProgress = data.questProgress;
    for (const [id, memory] of data.npcMemory || []) {
      const npc = state.npcs.find((n) => n.id === id);
      if (npc) npc.memory = memory;
    }
    for (const l of state.lanterns) l.lit = (data.lanternsLit || []).includes(l.id);
    for (const s of state.shards) s.taken = (data.shardsTaken || []).includes(s.id);
    state.shrinesLit = data.shrinesLit || [];
    state.bellRung = Boolean(data.bellRung);
    state.dayTime = data.dayTime ?? state.dayTime;
    return true;
  } catch { return false; }
}
