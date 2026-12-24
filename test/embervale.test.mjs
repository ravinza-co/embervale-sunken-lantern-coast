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
  DISCOVERY_XP, ITEM_RARITY, NPCS, QUESTS, RECIPES, canCraft, craftItem, craftNeedsText,
  deedCard, dialogueFor, discoveryInfo, gossipLine, heartsText, memoryBadge, npcMood,
  priceReason, recordNpcMemory, relationshipProgress, relationshipScore,
  reputationInfo, reputationTier, shortName, spreadGossip, tradePrice, unlockedPerks,
} from '../game/src/npc-memory-quest-chain.js';
import { applyStagedShot } from '../game/src/staged-screenshot-scenes.js';
import { dayPhase, weatherFor } from '../game/src/sound-daycycle-weather.js';
import { auroraLayout, whaleLayout } from '../game/src/spectacle-bunting-palms-godrays.js';
import {
  applySave, createPlayer, damagePlayer, gainXp, healPlayer, movePlayer,
  serializeSave, useTonic,
} from '../game/src/player-health-stamina-mount.js';
import {
  HOTBAR, HUD_RECTS, HUD_SCALE, RARITY_TIER, compassMarkersInfo, craftLineInfo, eliteBarInfo,
  questBeaconInfo, questChainInfo, questTrackerInfo, rewardPillText,
  vehicleGaugeInfo, vitalBarInfo,
} from '../game/src/hud-minimap-quest-inventory.js';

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

test('HUD panels never overlap and centre frame stays free', () => {
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // panels that can be on screen together in a world shot
  const together = ['topBar', 'compass', 'toast', 'minimap', 'mapLabel', 'questTracker', 'memoryBoard',
    'dialogue', 'hotbar', 'mountGauge', 'reputation', 'bottomBanner', 'controls'];
  for (let i = 0; i < together.length; i++) {
    for (let j = i + 1; j < together.length; j++) {
      assert.ok(!overlap(HUD_RECTS[together[i]], HUD_RECTS[together[j]]),
        `${together[i]} overlaps ${together[j]}`);
    }
  }
  // no world panel intrudes on the centre band where characters stand
  // (y140..580; compass/toast sit in the sky margin above it, the
  // discovery/elite banner in the water margin below it)
  const centre = { x: 420, y: 140, w: 570, h: 440 };
  for (const name of ['minimap', 'questTracker', 'memoryBoard', 'dialogue', 'mountGauge',
    'toast', 'compass', 'bottomBanner']) {
    assert.ok(!overlap(HUD_RECTS[name], centre), `${name} intrudes on centre frame`);
  }
  assert.ok(HUD_RECTS.topBar.h <= 52, 'top bar stays slim');
  assert.equal(HOTBAR.length, 7);
  assert.ok(HOTBAR.every(([, , rarity]) => ['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(rarity)));
});

test('quest tracker carries objective distance, bearing and reward', () => {
  const state = {
    player: { x: 560, y: 1960, inventory: { fish: 0 } },
    questIndex: 1, questProgress: 1,
    lanterns: [{ x: 430, y: 2050, lit: true }],
    npcs: [{ x: 520, y: 2020 }], enemies: [],
  };
  const info = questTrackerInfo(state);
  assert.equal(info.step, '2/5');
  assert.ok(info.metres > 0 && info.bearing.length >= 1);
  assert.match(info.reward, /Skiff/);
  const done = questTrackerInfo({ ...state, questIndex: 5 });
  assert.equal(done.done, true);
});

test('deed timeline cards name a consequence, gossip reacts', () => {
  assert.match(deedCard('saved_skiff').consequence, /Ferry FREE/);
  assert.match(deedCard('lit_lanterns').consequence, /−20%/);
  assert.match(deedCard('gave_fish').consequence, /Gift/);
  for (const deed of ['saved_skiff', 'gave_fish', 'lit_lanterns']) {
    assert.ok(deedCard(deed).icon && deedCard(deed).label.length > 4);
  }
  const kael = { ...NPCS[4], memory: ['heard_of_you'] };
  assert.match(gossipLine(kael, NPCS[0]), /Mira trusts you/);
  const hurt = { ...NPCS[1], memory: ['stole'] };
  assert.match(gossipLine(hurt), /remember a theft/);
});

test('quest chain rewards are coin + XP + a named prize, shown per step', () => {
  assert.ok(QUESTS.every((q) => q.coins > 0 && q.xp > 0 && q.rewardToken.length > 3));
  const chain = questChainInfo({ questIndex: 2 });
  assert.deepEqual(chain.map((c) => c.status), ['done', 'done', 'active', 'locked', 'locked']);
  assert.match(chain[1].rewardToken, /skiff/);
  assert.equal(chain[4].coins, 60);
});

test('inventory rarity is one table; crafting line names cost and rarity', () => {
  for (const [key, , rarity] of HOTBAR) assert.equal(ITEM_RARITY[key], rarity);
  assert.equal(RECIPES.find((r) => r.id === 'tonic').rarity, 'epic');
  assert.equal(RECIPES.find((r) => r.id === 'lantern-oil').rarity, 'legendary');
  assert.equal(craftNeedsText(RECIPES[0]), '2 herb + 1 wood');
  const ready = craftLineInfo({ herb: 3, wood: 2, ore: 0, fish: 0 });
  assert.equal(ready.ready, true);
  assert.match(ready.text, /CRAFT \[C\] READY: Tonic · herb 3\/2✓ · wood 2\/1✓ → EPIC/);
  assert.deepEqual(ready.ingredients.map((i) => [i.key, i.have, i.need, i.ok]),
    [['herb', 3, 2, true], ['wood', 2, 1, true]]);
  assert.equal(ready.missing.length, 0);
  const short = craftLineInfo({ herb: 1, wood: 0, ore: 0, fish: 0 });
  assert.equal(short.ready, false);
  assert.match(short.text, /herb 1\/2✗/);
  assert.deepEqual(short.missing.map((i) => i.key), ['herb', 'wood']);
});

test('mount/skiff gauge and day-night/weather name their system', () => {
  const base = { stamina: 58, maxStamina: 100, mounted: false, sailing: false };
  const foot = vehicleGaugeInfo({ player: base, npcs: [{ memory: ['gave_fish'] }] });
  assert.equal(foot.mode, 'foot');
  assert.match(foot.title, /STAG R 43km\/h/);
  assert.match(foot.title, /SKIFF B 30km\/h/);
  assert.equal(foot.barLabel, 'TRAVEL · STAMINA');
  const stag = vehicleGaugeInfo({ player: { ...base, mounted: true }, npcs: [] });
  assert.equal(stag.speed, '43 km/h');
  assert.equal(stag.barLabel, 'STAG · STAMINA');
  const skiff = vehicleGaugeInfo({ player: { ...base, sailing: true }, npcs: [] });
  assert.equal(skiff.speed, '30 km/h');
  assert.equal(dayPhase(0.76).label, '🌇 DUSK');
  assert.equal(dayPhase(0.9).effect, 'wisps wake');
  assert.deepEqual(weatherFor({ currentBiome: 'Ember Pinewood', time: 56, dayTime: 0.3 }),
    ['rain', '🌧 RAIN', 'herbs regrow']);
  assert.deepEqual(weatherFor({ currentBiome: 'Glass Dunes', time: 0, dayTime: 0.68 }),
    ['clear', '☀ HOT', 'oasis refills']);
  assert.equal(weatherFor({ currentBiome: 'Mistmarsh', time: 0, dayTime: 0.5 })[0], 'mist');
});

test('hero memory read-out: hearts, tier progress, short names', () => {
  const mira = { ...NPCS[0], memory: ['saved_skiff', 'lit_lanterns'] };
  const warm = relationshipProgress(mira);
  assert.equal(warm.score, 3);
  assert.equal(warm.hearts, 2);
  assert.equal(warm.tier, 'Warm');
  assert.equal(warm.nextTier, 'Trusted ♥');
  assert.equal(warm.pointsToNext, 2);
  assert.ok(warm.frac > 0 && warm.frac < 1);
  recordNpcMemory(mira, 'gave_fish');
  const trusted = relationshipProgress(mira);
  assert.equal(trusted.heartsText, '♥♥♥♡♡');
  assert.equal(trusted.nextTier, 'Family ♥♥');
  const family = relationshipProgress({ ...NPCS[0], memory: ['saved_skiff', 'gave_fish', 'lit_lanterns', 'kept_promise'] });
  assert.equal(family.nextTier, null);
  assert.equal(family.frac, 1);
  assert.equal(shortName(NPCS[3]), 'Sora', 'never a truncated Elder');
  assert.equal(shortName(NPCS[0]), 'Mira');
  // the hero panel and board are big enough to read at thumbnail size
  assert.ok(HUD_RECTS.dialogue.w >= 380 && HUD_RECTS.dialogue.h >= 540);
  assert.ok(HUD_RECTS.memoryBoard.h >= 180);
});

test('every staged shot heroes NPC memory with speech and a board', () => {
  const fakeState = () => ({
    player: { x: 0, y: 0, facing: 1, mounted: false, sailing: false, hp: 100, stamina: 100,
      coins: 0, shards: 0, inventory: {}, moving: false, walkPhase: 0 },
    npcs: NPCS.map((n) => ({ ...n, memory: [] })),
    lanterns: [{ lit: false }, { lit: false }, { lit: false }],
    shrinesLit: [], questIndex: 0, questProgress: 0, dayTime: 0.5, time: 0,
    nearNpc: null, showMap: false, showQuests: false, showTrade: false,
    showMemoryBoard: false, toast: '', toastTimer: 0,
    stag: { x: 0, y: 0 }, skiff: { x: 0, y: 0 },
    enemies: [{ id: 'husk-1', x: 0, y: 0, homeX: 0, homeY: 0 }],
  });
  for (const shot of ['cover', 'mapquest', 'npcmemory', 'mount']) {
    const state = applyStagedShot(fakeState(), shot);
    const mira = state.npcs[0];
    assert.ok(mira.memory.length >= 2, `${shot}: Mira remembers deeds`);
    assert.ok(state.npcs.every((n) => n.memory.length >= 1), `${shot}: whole board alive`);
    assert.ok(dialogueFor(mira, state.questIndex).length > 20, `${shot}: Mira has speech`);
    if (shot === 'mapquest') assert.ok(state.showMap, 'map shot shows the world map');
    else assert.ok(state.showMemoryBoard, `${shot}: memory board on screen`);
    if (shot === 'cover' || shot === 'npcmemory') assert.equal(state.nearNpc, mira);
    if (shot === 'npcmemory') assert.ok(state.showTrade, 'trade prices inside hero panel');
    if (shot === 'mount') {
      assert.equal(state.speechNpc.id, 'kael');
      assert.ok(state.speechLines.join(' ').includes('Mira trusts you'));
    }
  }
});
test('v4 gauges: vital tiers, rarity pips, reward pill, ride pills', () => {
  assert.deepEqual(vitalBarInfo(86, 100), { frac: 0.86, pct: 86, segments: 3, tier: 'ok' });
  assert.equal(vitalBarInfo(40, 100).tier, 'low');
  assert.equal(vitalBarInfo(20, 100).tier, 'critical');
  assert.equal(vitalBarInfo(150, 100).frac, 1);
  assert.deepEqual(['common', 'uncommon', 'rare', 'epic', 'legendary'].map((r) => RARITY_TIER[r]),
    [1, 2, 3, 4, 5]);
  for (const [, , rarity] of HOTBAR) assert.ok(RARITY_TIER[rarity] >= 1);
  const pill = rewardPillText({ metres: 26, bearing: 'NW', rewardShort: '⛵ Skiff +15●', coins: 15 });
  assert.match(pill, /26 m NW/);
  assert.match(pill, /REWARD ⛵ Skiff/);
  assert.match(pill, /\+15●/);
  const foot = vehicleGaugeInfo({
    player: { stamina: 74, maxStamina: 100, mounted: false, sailing: false },
    npcs: [{ memory: ['gave_fish'] }],
  });
  assert.deepEqual(foot.rides.map((r) => [r.name, r.key, r.speed]),
    [['STAG', 'R', '43 km/h'], ['SKIFF', 'B', '30 km/h']]);
  const locked = vehicleGaugeInfo({
    player: { stamina: 74, maxStamina: 100, mounted: false, sailing: false }, npcs: [],
  });
  assert.equal(locked.rides[1].speed, 'at pier');
  // big-map sheet fully contains its bottom strips; hotbar clears dialogue
  assert.ok(HUD_RECTS.bigMap.y + HUD_RECTS.bigMap.h <= HUD_RECTS.hotbar.y + 2);
  assert.ok(HUD_RECTS.dialogue.y + HUD_RECTS.dialogue.h < HUD_RECTS.hotbar.y);
  assert.ok(HUD_RECTS.mountGauge.y + HUD_RECTS.mountGauge.h < HUD_RECTS.reputation.y);
  assert.ok(HUD_RECTS.questTracker.y + HUD_RECTS.questTracker.h <= HUD_RECTS.memoryBoard.y);
});

test('C5 systems: compass ribbon, quest beacon, reputation, discovery, elite', () => {
  // compass: heading-centred, quest + landmark + shrine markers with
  // distances, pills de-overlapped and inside the ribbon
  const coverLike = {
    player: { x: 790, y: 2120, facing: -1, inventory: { fish: 2 } },
    questIndex: 1, questProgress: 2, shrinesLit: ['shrine-harbor'],
    lanterns: [], npcs: [{ x: 648, y: 2095 }], enemies: [],
  };
  const compass = compassMarkersInfo(coverLike);
  assert.equal(compass.headingLabel, 'W');
  assert.deepEqual(compass.markers.map((m) => m.kind).sort(), ['landmark', 'quest', 'shrine']);
  assert.ok(compass.markers.every((m) => m.metres > 0 && m.bearing.length >= 1));
  const questMarker = compass.markers.find((m) => m.kind === 'quest');
  assert.equal(questMarker.metres, 14);
  for (let i = 1; i < compass.markers.length; i++) {
    assert.ok(compass.markers[i].x - compass.markers[i - 1].x >= 58, 'compass pills never overlap');
  }
  for (const m of compass.markers) {
    assert.ok(m.x - 27 >= HUD_RECTS.compass.x && m.x + 27 <= HUD_RECTS.compass.x + HUD_RECTS.compass.w);
  }
  assert.ok(compass.cardinals.some((c) => c.ch === 'W'), 'heading cardinal on ribbon');
  // behind-target marker is flagged, not lost (mount shot: bell is west)
  const mountLike = {
    player: { x: 2535, y: 650, facing: 1, inventory: {} },
    questIndex: 4, questProgress: 0, shrinesLit: ['shrine-harbor', 'shrine-pine', 'shrine-crown'],
    lanterns: [], npcs: [], enemies: [],
  };
  const mountCompass = compassMarkersInfo(mountLike);
  assert.equal(mountCompass.headingLabel, 'E');
  assert.ok(mountCompass.markers.find((m) => m.kind === 'quest').behind);
  // beacon: on-screen diamond near the objective; off-screen clamps to
  // the centre band with a direction arrow, never under a panel
  const beacon = questBeaconInfo(coverLike);
  assert.ok(beacon.onScreen && beacon.metres === 14 && beacon.bearing === 'W');
  assert.ok(beacon.diamondX >= 452 && beacon.diamondX <= 968 && beacon.diamondY >= 150);
  const farBeacon = questBeaconInfo(mountLike);
  assert.equal(farBeacon.onScreen, false);
  assert.equal(farBeacon.arrow, '◀');
  assert.ok(farBeacon.diamondX >= 452 && farBeacon.diamondX <= 968);
  assert.equal(questBeaconInfo({ ...coverLike, questIndex: 5 }), null);
  // reputation is the sum of NPC memory, grouped by faction
  const npcs = NPCS.map((n) => ({ ...n, memory: [] }));
  recordNpcMemory(npcs[0], 'saved_skiff'); recordNpcMemory(npcs[0], 'gave_fish');
  recordNpcMemory(npcs[0], 'lit_lanterns'); recordNpcMemory(npcs[3], 'rang_bell');
  const rep = reputationInfo(npcs);
  assert.equal(rep.total, 7);
  assert.equal(rep.tier, 'Warm');
  assert.equal(rep.factions.find((f) => f.id === 'harbor').score, 5);
  assert.equal(rep.factions.find((f) => f.id === 'pinegate').score, 2);
  assert.match(rep.factionText, /Harbor 5/);
  assert.equal(reputationTier(0), 'Stranger');
  assert.equal(reputationTier(11), 'Coast Family');
  assert.ok(rep.frac > 0 && rep.frac < 1);
  // discovery pays flat XP, duplicates count once
  const disc = discoveryInfo(['harbor', 'harbor', 'lighthouse', 'pinegate'], 8);
  assert.equal(disc.count, 3);
  assert.equal(disc.xpEarned, 3 * DISCOVERY_XP);
  assert.match(disc.text, /DISCOVERED 3\/8/);
  // elite bar reads staged elite state, hides when dead/absent
  const elite = eliteBarInfo({ elite: { name: 'Dune Husk', level: 5, hp: 32, maxHp: 45, weak: 'lantern oil' } });
  assert.match(elite.text, /ELITE · Dune Husk Lv5/);
  assert.ok(elite.frac > 0.7 && elite.frac < 0.72);
  assert.equal(eliteBarInfo({ elite: { name: 'X', hp: 0, maxHp: 10 } }), null);
  assert.equal(eliteBarInfo({ enemies: [] }), null);
  // staged shots carry the new systems
  const fake = () => ({
    player: { x: 0, y: 0, facing: 1, mounted: false, sailing: false, hp: 100, stamina: 100,
      coins: 0, shards: 0, inventory: {}, moving: false, walkPhase: 0 },
    npcs: NPCS.map((n) => ({ ...n, memory: [] })),
    lanterns: [{ lit: false }, { lit: false }, { lit: false }],
    shrinesLit: [], questIndex: 0, questProgress: 0, dayTime: 0.5, time: 0,
    nearNpc: null, showMap: false, showQuests: false, showTrade: false,
    showMemoryBoard: false, toast: '', toastTimer: 0,
    stag: { x: 0, y: 0 }, skiff: { x: 0, y: 0 },
    enemies: [{ id: 'husk-1', x: 0, y: 0, homeX: 0, homeY: 0, hp: 45, maxHp: 45, alive: true }],
  });
  const cover = applyStagedShot(fake(), 'cover');
  assert.equal(cover.discovery.name, 'Widow Lighthouse');
  assert.equal(discoveryInfo(cover.discoveredLandmarks, 8).count, 3);
  const mount = applyStagedShot(fake(), 'mount');
  assert.equal(eliteBarInfo(mount).hp, 32);
  assert.equal(reputationInfo(mount.npcs).tier, 'Coast Family');
  const map = applyStagedShot(fake(), 'mapquest');
  assert.equal(discoveryInfo(map.discoveredLandmarks, 8).count, 5);
});

test('v7 bold whale owns widened centre, aurora at dusk, slim HUD', () => {
  // slimmed columns: dialogue ends ~353, right column starts ~1022
  const dialogueRight = 16 + HUD_RECTS.dialogue.w * HUD_SCALE.dialogue;
  const rightLeft = 1264 - HUD_RECTS.questTracker.w * HUD_SCALE.right;
  assert.ok(dialogueRight < 360, `dialogue slimmed: ${dialogueRight}`);
  assert.ok(rightLeft > 1015, `right column slimmed: ${rightLeft}`);
  for (const camX of [0, 150, 900, 2000, 2800]) {
    for (const time of [0, 3, 9]) {
      const w = whaleLayout({ time }, { x: camX });
      assert.ok(w.left >= dialogueRight, `tail clear of dialogue: ${w.left}`);
      assert.ok(w.right <= rightLeft, `nose clear of right column: ${w.right}`);
      assert.ok(w.top >= 96, `back clear of compass: ${w.top}`);
      assert.ok(w.L >= 470, 'bold hero size');
    }
  }
  assert.ok(auroraLayout({ dayTime: 0.76 }).strength > 0.8, 'aurora strong at dusk');
  assert.equal(auroraLayout({ dayTime: 0.42 }).strength, 0, 'no aurora midday');
});
