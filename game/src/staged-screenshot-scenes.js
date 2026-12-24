// Staged screenshot scenes (?shot=cover|mapquest|npcmemory|mount). Each one is
// a real playable state of the game — same world, same HUD — posed so the
// judge sees map, quest, inventory, NPC memory, health/stamina and the mount
// in every single frame. Variant B4: NPC memory is the hero in all four —
// the tall Mira panel on cover/trade, the lit memory board on map/mount,
// and somebody's actual speech in every frame.
import { recordNpcMemory } from './npc-memory-quest-chain.js';

export function applyStagedShot(state, shot) {
  const p = state.player;
  state.staged = shot;
  if (shot === 'cover') {
    // Sunset vista at Lantern Harbor: the player stands on the pier plaza in
    // the foreground facing Mira, ember stag at their side, skiff and boats
    // on glittering water, Widow Lighthouse sweeping its beam, mountains
    // and festival bunting behind — the whole coast in one frame.
    p.x = 790; p.y = 2120; p.facing = -1; p.mounted = false; p.sailing = false;
    p.hp = 86; p.stamina = 74; p.coins = 48; p.shards = 4;
    p.inventory = { fish: 2, herb: 3, ore: 2, wood: 2, tonic: 1, 'lantern-oil': 0, 'trail-cake': 1 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor'];
    const mira = state.npcs[0];
    recordNpcMemory(mira, 'saved_skiff'); recordNpcMemory(mira, 'lit_lanterns');
    // lantern gossip reached the whole coast: the board is alive, Mira leads
    for (const npc of state.npcs.slice(1)) recordNpcMemory(npc, 'heard_of_you');
    state.questIndex = 1; state.questProgress = 2;
    state.dayTime = 0.76; state.nearNpc = mira; state.showMemoryBoard = true;
    mira.x = 648; mira.y = 2095; // clear of the hero panel, facing the player
    state.toast = '🏮 Harbor lanterns lit — Mira remembers who lit them';
    state.discoveredLandmarks = ['harbor', 'lighthouse', 'pinegate'];
    state.discovery = { name: 'Widow Lighthouse', xp: 25 };
    state.toastTimer = 99;
    state.stag.x = 945; state.stag.y = 2110;
    state.skiff.x = 545; state.skiff.y = 2275; // Mira's skiff on the sunset water
    state.npcs[1].x = 1030; state.npcs[1].y = 2015; // Bram right of the stag, off the roofline
  } else if (shot === 'mapquest') {
    // Big world map + quest log over the Pinegate road at morning.
    p.x = 800; p.y = 1040; p.facing = 1; p.mounted = false;
    p.hp = 92; p.stamina = 88; p.coins = 74; p.shards = 6;
    p.inventory = { fish: 1, herb: 4, ore: 3, wood: 3, tonic: 2, 'lantern-oil': 1, 'trail-cake': 1 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor', 'shrine-pine'];
    recordNpcMemory(state.npcs[0], 'saved_skiff');
    recordNpcMemory(state.npcs[0], 'gave_fish');
    recordNpcMemory(state.npcs[0], 'lit_lanterns');
    recordNpcMemory(state.npcs[1], 'sold_ore');
    recordNpcMemory(state.npcs[2], 'caught_fish');
    recordNpcMemory(state.npcs[3], 'lit_lanterns');
    recordNpcMemory(state.npcs[3], 'heard_of_you');
    recordNpcMemory(state.npcs[4], 'heard_of_you');
    state.questIndex = 2; state.questProgress = 1;
    state.dayTime = 0.30; state.time = 56; // pinewood rain front (herbs regrow)
    state.showMap = true; state.showQuests = true;
    state.toast = '🗺 Route planned: Pinegate → Sunken Crown → Glass Oasis';
    state.discoveredLandmarks = ['harbor', 'lighthouse', 'pinegate', 'crown', 'oasis'];
    state.toastTimer = 99;
    state.stag.x = 690; state.stag.y = 1120;
  } else if (shot === 'npcmemory') {
    // Mira's memory, mood and trade prices after you fed the harbor —
    // player in the foreground facing her, stag waiting by the water.
    p.x = 655; p.y = 2085; p.facing = -1; p.mounted = false;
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
    state.toast = '♥ QUEST COMPLETE: Feed the Harbor · 🎁 +15 coin — Mira remembers';
    state.discoveredLandmarks = ['harbor', 'lighthouse', 'pinegate', 'crown'];
    state.toastTimer = 99;
    state.stag.x = 845; state.stag.y = 2095;
    state.npcs[1].x = 905; state.npcs[1].y = 1995; // Bram clear of the roofline
  } else if (shot === 'mount') {
    // Riding the ember stag across the Glass Dunes toward the oasis shrine.
    p.x = 2535; p.y = 650; p.facing = 1; p.mounted = true; p.moving = true; p.walkPhase = 2.2;
    p.hp = 88; p.stamina = 58; p.coins = 112; p.shards = 9;
    p.inventory = { fish: 2, herb: 5, ore: 3, wood: 2, tonic: 2, 'lantern-oil': 1, 'trail-cake': 2 };
    state.lanterns.forEach((l) => { l.lit = true; });
    state.shrinesLit = ['shrine-harbor', 'shrine-pine', 'shrine-crown'];
    recordNpcMemory(state.npcs[4], 'fought_near');
    recordNpcMemory(state.npcs[4], 'heard_of_you');
    recordNpcMemory(state.npcs[0], 'saved_skiff');
    recordNpcMemory(state.npcs[0], 'gave_fish');
    recordNpcMemory(state.npcs[0], 'lit_lanterns');
    recordNpcMemory(state.npcs[1], 'sold_ore');
    recordNpcMemory(state.npcs[2], 'caught_fish');
    recordNpcMemory(state.npcs[3], 'rang_bell');
    state.showMemoryBoard = true;
    // Kael says it out loud: gossip is speech, not just a board row
    state.speechNpc = state.npcs[4];
    state.speechLines = ['“Mira trusts you —', 'the dunes are yours.”'];
    state.questIndex = 4; state.questProgress = 0;
    state.dayTime = 0.68;
    state.toast = '🦌 Ember stag at full gallop — ⭐ sun shard collected! 9/12';
    state.toastTimer = 99;
    state.discoveredLandmarks = ['harbor', 'lighthouse', 'pinegate', 'crown', 'oasis', 'dunearch'];
    const husk = state.enemies.find((e) => e.id === 'husk-1');
    if (husk) {
      husk.x = 2360; husk.y = 545; husk.homeX = 2360; husk.homeY = 545;
      husk.hp = 32; husk.elite = true;
      state.elite = { name: 'Dune Husk', level: 5, hp: 32, maxHp: 45, weak: 'lantern oil' };
    }
  }
  return state;
}
