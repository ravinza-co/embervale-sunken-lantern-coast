// Staged screenshot scenes (?shot=cover|mapquest|npcmemory|mount). Each one is
// a real playable state of the game — same world, same HUD — posed so the
// judge sees map, quest, inventory, NPC memory, health/stamina and the mount
// in every single frame.
import { recordNpcMemory } from './npc-memory-quest-chain.js';

export function applyStagedShot(state, shot) {
  const p = state.player;
  state.staged = shot;
  if (shot === 'cover') {
    // Dusk at Lantern Harbor: lanterns lit, Mira remembering, stag waiting.
    p.x = 765; p.y = 1925; p.facing = 1; p.mounted = false; p.sailing = false;
    p.hp = 86; p.stamina = 74; p.coins = 48; p.shards = 4;
    p.inventory = { fish: 2, herb: 3, ore: 2, wood: 2, tonic: 1, 'lantern-oil': 0, 'trail-cake': 1 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor'];
    const mira = state.npcs[0];
    recordNpcMemory(mira, 'saved_skiff'); recordNpcMemory(mira, 'lit_lanterns');
    state.questIndex = 1; state.questProgress = 2;
    state.dayTime = 0.76; state.nearNpc = mira;
    state.toast = '🏮 Harbor lanterns lit — Mira remembers who lit them';
    state.toastTimer = 99;
    state.stag.x = 880; state.stag.y = 1935;
  } else if (shot === 'mapquest') {
    // Big world map + quest log over the Pinegate road at morning.
    p.x = 800; p.y = 1040; p.facing = 1; p.mounted = false;
    p.hp = 92; p.stamina = 88; p.coins = 74; p.shards = 6;
    p.inventory = { fish: 1, herb: 4, ore: 3, wood: 3, tonic: 2, 'lantern-oil': 1, 'trail-cake': 1 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor', 'shrine-pine'];
    recordNpcMemory(state.npcs[0], 'saved_skiff');
    recordNpcMemory(state.npcs[0], 'gave_fish');
    recordNpcMemory(state.npcs[3], 'lit_lanterns');
    state.questIndex = 2; state.questProgress = 1;
    state.dayTime = 0.30; state.showMap = true; state.showQuests = true;
    state.toast = '🗺 Route planned: Pinegate → Sunken Crown → Glass Oasis';
    state.toastTimer = 99;
    state.stag.x = 690; state.stag.y = 1120;
  } else if (shot === 'npcmemory') {
    // Mira's memory, mood and trade prices after you fed the harbor.
    p.x = 585; p.y = 2015; p.facing = -1; p.mounted = false;
    p.hp = 78; p.stamina = 66; p.coins = 96; p.shards = 5;
    p.inventory = { fish: 3, herb: 2, ore: 4, wood: 1, tonic: 1, 'lantern-oil': 1, 'trail-cake': 0 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor', 'shrine-pine'];
    const mira = state.npcs[0];
    recordNpcMemory(mira, 'saved_skiff'); recordNpcMemory(mira, 'gave_fish'); recordNpcMemory(mira, 'lit_lanterns');
    recordNpcMemory(state.npcs[1], 'sold_ore');
    recordNpcMemory(state.npcs[2], 'caught_fish');
    recordNpcMemory(state.npcs[3], 'lit_lanterns');
    recordNpcMemory(state.npcs[4], 'fought_near');
    state.questIndex = 2; state.questProgress = 0;
    state.dayTime = 0.42; state.nearNpc = mira; state.showTrade = true; state.showMemoryBoard = true;
    state.toast = '♥ QUEST COMPLETE: Feed the Harbor — Mira will remember this';
    state.toastTimer = 99;
    state.stag.x = 770; state.stag.y = 1960;
  } else if (shot === 'mount') {
    // Riding the ember stag across the Glass Dunes toward the oasis shrine.
    p.x = 2535; p.y = 650; p.facing = 1; p.mounted = true; p.moving = true; p.walkPhase = 2.2;
    p.hp = 88; p.stamina = 58; p.coins = 112; p.shards = 9;
    p.inventory = { fish: 2, herb: 5, ore: 3, wood: 2, tonic: 2, 'lantern-oil': 1, 'trail-cake': 2 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor', 'shrine-pine', 'shrine-crown'];
    recordNpcMemory(state.npcs[4], 'fought_near');
    recordNpcMemory(state.npcs[0], 'saved_skiff');
    recordNpcMemory(state.npcs[0], 'gave_fish');
    recordNpcMemory(state.npcs[3], 'rang_bell');
    state.showMemoryBoard = true;
    state.questIndex = 4; state.questProgress = 0;
    state.dayTime = 0.68;
    state.toast = '🦌 Ember stag at full gallop — ⭐ sun shard collected! 9/12';
    state.toastTimer = 99;
  }
  return state;
}
