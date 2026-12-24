// Embervale logic tests: world shape, NPC memory, quests, crafting, trading,
// movement/stamina/mount, save round-trip. Run: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BIOMES, LANDMARKS, LANTERN_ROAD, SHRINES, WORLD, biomeAt, collectibleLedger,
  compassBearingLabel, enemySpawns, fastTravelMenuEntries, gatherNodes,
  isWater, routeDistanceMetres, scatterWorld, sunShards, totalRouteMetres,
} from '../game/src/world-map-biomes-landmarks.js';
import {
  NPCS, QUESTS, RECIPES, canCraft, craftItem, dialogueFor, heartsText,
  memoryBadge, npcMood, priceReason, recordNpcMemory, relationshipScore,
  spreadGossip, tradePrice, unlockedPerks,
} from '../game/src/npc-memory-quest-chain.js';
import {
  applySave, createPlayer, damagePlayer, gainXp, healPlayer, movePlayer,
  serializeSave, useTonic,
} from '../game/src/player-health-stamina-mount.js';

test('world is one crossable coast with five biomes and a route', () => {
  assert.equal(BIOMES.length, 5);
  assert.ok(WORLD.width >= 3000 && WORLD.height >= 2000);
  assert.ok(LANTERN_ROAD.length >= 10);
  assert.ok(LANDMARKS.length >= 8);
  assert.equal(SHRINES.length, 5);
  assert.equal(sunShards().length, 12);
  assert.equal(biomeAt(560, 1960).id, 'harbor');
  assert.equal(biomeAt(2720, 760).id, 'dunes');
  assert.ok(isWater(430, 760), 'pinewood lake is water');
  assert.ok(!isWater(560, 1960), 'harbor town is land');
});

test('map systems: bearings, fast travel menu, collectible ledger', () => {
  assert.equal(compassBearingLabel({ x: 0, y: 0 }, { x: 100, y: 0 }), 'E');
  assert.equal(compassBearingLabel({ x: 0, y: 0 }, { x: 0, y: -100 }), 'N');
  assert.equal(routeDistanceMetres({ x: 0, y: 0 }, { x: 300, y: 400 }), 50);
  const menu = fastTravelMenuEntries({ x: 560, y: 1960 }, ['shrine-harbor']);
  assert.equal(menu.length, 5);
  assert.equal(menu[0].lit, true);
  assert.equal(menu[1].lit, false);
  assert.ok(menu.every((e) => e.metres >= 0 && e.bearing.length >= 1));
  const ledger = collectibleLedger({
    shards: sunShards().map((s, i) => ({ ...s, taken: i < 6 })),
    lanterns: [{ lit: true }, { lit: true }, { lit: false }],
    shrinesLit: ['shrine-harbor', 'shrine-pine'],
  });
  assert.equal(ledger.shards, 6);
  assert.equal(ledger.lanterns, 2);
  assert.ok(ledger.coastLit > 40 && ledger.coastLit < 70);
  assert.ok(totalRouteMetres() > 400);
});

test('scatter is deterministic and rich', () => {
  const a = scatterWorld(7), b = scatterWorld(7);
  assert.deepEqual(a.trees.length, b.trees.length);
  assert.ok(a.trees.length > 60 && a.houses.length >= 8);
  assert.ok(gatherNodes().length >= 30);
  assert.ok(enemySpawns().length >= 8);
});

test('NPC memory changes mood, badge, dialogue and prices', () => {
  const mira = { ...NPCS[0], memory: [] };
  assert.equal(npcMood(mira), 'Wary');
  const waryPrice = tradePrice(mira, 'fish');
  recordNpcMemory(mira, 'saved_skiff');
  recordNpcMemory(mira, 'gave_fish');
  recordNpcMemory(mira, 'lit_lanterns');
  assert.equal(mira.mood, 'Trusted ♥');
  assert.match(memoryBadge(mira), /MIRA REMEMBERS: saved her skiff/);
  assert.match(dialogueFor(mira, 2), /came back, lantern-bearer/);
  assert.ok(tradePrice(mira, 'fish') > waryPrice, 'trusted friends pay more');
  const hurt = { ...NPCS[1], memory: ['stole'] };
  assert.equal(npcMood(hurt), 'Hurt');
});

test('relationship hearts, perks, gossip and price reasons', () => {
  const mira = { ...NPCS[0], memory: ['saved_skiff', 'gave_fish', 'lit_lanterns'] };
  assert.equal(relationshipScore(mira), 5);
  assert.equal(heartsText(mira), '♥♥♥♡♡');
  assert.deepEqual(unlockedPerks(mira), ['Free skiff crossings + harbor discount']);
  assert.match(priceReason(mira, 'fish'), /favourite/);
  const npcs = NPCS.map((n) => ({ ...n, memory: [] }));
  const warmed = spreadGossip(npcs, 'mira');
  assert.equal(warmed.length, 4);
  assert.ok(npcs[1].memory.includes('heard_of_you'));
  assert.equal(spreadGossip(npcs, 'mira').length, 0, 'gossip spreads once');
});

test('quest chain is five deep with rewards', () => {
  assert.equal(QUESTS.length, 5);
  assert.deepEqual(QUESTS.map((q) => q.id), ['lanterns', 'silverfin', 'thorns', 'tonic', 'bell']);
  assert.ok(QUESTS.every((q) => q.target >= 1 && q.reward.length > 4));
});

test('crafting consumes ingredients and refuses when short', () => {
  const inv = { herb: 2, wood: 1, ore: 0, fish: 0 };
  const tonic = RECIPES.find((r) => r.id === 'tonic');
  assert.ok(canCraft(inv, tonic));
  assert.ok(craftItem(inv, tonic));
  assert.equal(inv.herb, 0); assert.equal(inv.tonic, 1);
  assert.equal(craftItem(inv, tonic), false);
});

test('movement, sprint stamina, mount speed and wading', () => {
  const p = createPlayer();
  p.x = 1000; p.y = 1000; p.stamina = 100;
  const walk = movePlayer(p, { right: true }, 1);
  assert.ok(p.x > 1000 && walk.speed > 150);
  const before = p.stamina;
  movePlayer(p, { right: true, sprint: true }, 1);
  assert.ok(p.stamina < before, 'sprint drains stamina');
  p.mounted = true;
  const ride = movePlayer(p, { right: true }, 0.5);
  assert.ok(ride.speed >= 400, 'stag gallops faster than sprinting');
  p.mounted = false; p.x = 430; p.y = 760;
  const wade = movePlayer(p, { right: true }, 0.1);
  assert.ok(wade.speed < 120, 'wading is slow');
});

test('health, tonic, xp levels', () => {
  const p = createPlayer();
  assert.equal(damagePlayer(p, 30), false);
  assert.ok(useTonic(p));
  assert.equal(p.hp, p.maxHp);
  assert.equal(healPlayer(p, 999), p.maxHp);
  const lvl = gainXp(p, 250);
  assert.ok(lvl >= 5 && p.maxHp > 100);
});

test('save round-trips player, memory, lanterns and shards', () => {
  const state = {
    player: createPlayer(), questIndex: 2, questProgress: 1,
    npcs: NPCS.map((n) => ({ ...n, memory: n.id === 'mira' ? ['gave_fish'] : [] })),
    lanterns: [{ id: 'lantern-pier', lit: true }, { id: 'lantern-market', lit: false }],
    shards: sunShards().map((s, i) => ({ ...s, taken: i < 3 })),
    shrinesLit: ['shrine-harbor', 'shrine-pine'], bellRung: false, dayTime: 0.5,
  };
  state.player.coins = 123;
  const restored = {
    player: createPlayer(), questIndex: 0, questProgress: 0,
    npcs: NPCS.map((n) => ({ ...n, memory: [] })),
    lanterns: [{ id: 'lantern-pier', lit: false }, { id: 'lantern-market', lit: false }],
    shards: sunShards(), shrinesLit: [], bellRung: false, dayTime: 0.3,
  };
  assert.ok(applySave(restored, serializeSave(state)));
  assert.equal(restored.player.coins, 123);
  assert.equal(restored.questIndex, 2);
  assert.deepEqual(restored.npcs[0].memory, ['gave_fish']);
  assert.equal(restored.lanterns[0].lit, true);
  assert.equal(restored.shards.filter((s) => s.taken).length, 3);
  assert.equal(applySave(restored, 'not json'), false);
});
