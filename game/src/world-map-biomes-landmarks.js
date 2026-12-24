// Embervale world data: one continuous coast you can cross on foot, by ember stag,
// or by sail skiff. Five named biomes, a lantern road that stitches them together,
// shrines for fast travel, fishing water, ore, herbs and twelve sun shards.

export const WORLD = { width: 3400, height: 2400, name: 'The Sunken Lantern Coast' };

export const BIOMES = [
  { id: 'harbor', name: 'Lantern Harbor', x: 120, y: 1500, w: 980, h: 820, ground: '#478a5e', ground2: '#2f6247', accent: '#ffd166' },
  { id: 'pinewood', name: 'Ember Pinewood', x: 60, y: 80, w: 1150, h: 1250, ground: '#27603f', ground2: '#1c4630', accent: '#ff9e57' },
  { id: 'crown', name: 'Sunken Crown', x: 1180, y: 60, w: 1050, h: 1050, ground: '#66505c', ground2: '#43313e', accent: '#ff6b4a' },
  { id: 'dunes', name: 'Glass Dunes', x: 2180, y: 80, w: 1140, h: 1180, ground: '#e6bf74', ground2: '#c98f45', accent: '#7fe7dc' },
  { id: 'marsh', name: 'Mistmarsh', x: 1650, y: 1220, w: 1690, h: 1100, ground: '#3f7264', ground2: '#2c5049', accent: '#b8f1cc' },
];

export const LANDMARKS = [
  { id: 'harbor', name: 'Lantern Harbor', x: 560, y: 1960, icon: '⚓', kind: 'town' },
  { id: 'lighthouse', name: 'Widow Lighthouse', x: 300, y: 2180, icon: '🗼', kind: 'tower' },
  { id: 'pinegate', name: 'Pinegate Camp', x: 760, y: 980, icon: '🌲', kind: 'camp' },
  { id: 'crown', name: 'Sunken Crown Bell', x: 1720, y: 520, icon: '🔔', kind: 'ruin' },
  { id: 'oasis', name: 'Glass Oasis', x: 2720, y: 760, icon: '💧', kind: 'oasis' },
  { id: 'dunearch', name: 'Dune Arch', x: 3020, y: 340, icon: '🌉', kind: 'arch' },
  { id: 'marshdock', name: 'Mistmarsh Dock', x: 2380, y: 1760, icon: '🛶', kind: 'dock' },
  { id: 'shrine-east', name: 'East Lantern Shrine', x: 2960, y: 1980, icon: '🏮', kind: 'shrine' },
];

// The lantern road: the route drawn on every map and dotted through the world.
export const LANTERN_ROAD = [
  [560, 1960], [700, 1660], [760, 1320], [760, 980], [1080, 820], [1400, 700],
  [1720, 520], [2050, 560], [2380, 680], [2720, 760], [3020, 980], [2880, 1400],
  [2380, 1760], [2960, 1980],
];

export const SHRINES = [
  { id: 'shrine-harbor', name: 'Harbor Shrine', x: 660, y: 1880 },
  { id: 'shrine-pine', name: 'Pinegate Shrine', x: 840, y: 1020 },
  { id: 'shrine-crown', name: 'Crown Shrine', x: 1600, y: 640 },
  { id: 'shrine-oasis', name: 'Oasis Shrine', x: 2640, y: 840 },
  { id: 'shrine-marsh', name: 'Mistmarsh Shrine', x: 2460, y: 1840 },
];

export const HARBOR_LANTERNS = [
  { id: 'lantern-pier', name: 'Pier Lantern', x: 430, y: 2050, lit: false },
  { id: 'lantern-market', name: 'Market Lantern', x: 640, y: 1920, lit: false },
  { id: 'lantern-gate', name: 'Gate Lantern', x: 720, y: 1720, lit: false },
];

export const FISHING_SPOTS = [
  { id: 'fish-pier', name: 'Harbor Pier', x: 360, y: 2130 },
  { id: 'fish-lake', name: 'Pinewood Lake', x: 430, y: 760 },
  { id: 'fish-oasis', name: 'Glass Oasis', x: 2720, y: 820 },
  { id: 'fish-marsh', name: 'Mistmarsh Dock', x: 2380, y: 1830 },
];

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function biomeAt(x, y) {
  let best = BIOMES[0], bestD = Infinity;
  for (const b of BIOMES) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const d = (x - cx) ** 2 + (y - cy) ** 2;
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}

export function isWater(x, y) {
  const lake = (x - 430) ** 2 / 260 ** 2 + (y - 760) ** 2 / 170 ** 2 < 1;
  const oasis = (x - 2720) ** 2 / 240 ** 2 + (y - 790) ** 2 / 150 ** 2 < 1;
  const sea = y > 2240 - Math.sin(x / 420) * 60 && x < 1250;
  const marshPool = (x - 2380) ** 2 / 380 ** 2 + (y - 1900) ** 2 / 190 ** 2 < 1;
  return lake || oasis || sea || marshPool;
}

export function scatterWorld(seed = 7) {
  const rnd = seededRandom(seed);
  const trees = [], rocks = [], flowers = [], reeds = [], cacti = [], houses = [];
  for (let i = 0; i < 340; i++) {
    const x = 80 + rnd() * (WORLD.width - 160), y = 80 + rnd() * (WORLD.height - 160);
    if (isWater(x, y)) continue;
    const b = biomeAt(x, y).id;
    if (b === 'pinewood' || b === 'harbor') trees.push({ x, y, s: 0.8 + rnd() * 0.9, hue: rnd() });
    else if (b === 'dunes') { if (rnd() < 0.5) cacti.push({ x, y, s: 0.7 + rnd() * 0.8 }); else rocks.push({ x, y, s: 0.6 + rnd() }); }
    else if (b === 'marsh') reeds.push({ x, y, s: 0.7 + rnd() * 0.9 });
    else rocks.push({ x, y, s: 0.7 + rnd() * 1.3 });
    if (rnd() < 0.55) flowers.push({ x: x + 30 - rnd() * 60, y: y + 30 - rnd() * 60, c: ['#ffd166', '#ff8fab', '#b8f1cc', '#cdb4ff'][i % 4] });
  }
  const houseSpots = [[470, 1900], [610, 1860], [700, 1990], [520, 2030], [660, 2090], [760, 930], [2380, 1690], [2480, 1720]];
  houseSpots.forEach(([x, y], i) => houses.push({ x, y, w: 110 + (i % 3) * 18, h: 84, roof: ['#b5523c', '#7c4a8c', '#2e6f8e', '#c46a2d'][i % 4], lit: true }));
  return { trees, rocks, flowers, reeds, cacti, houses };
}

export function sunShards() {
  return LANDMARKS.concat(SHRINES.slice(0, 4)).map((l, i) => ({
    id: `shard-${i}`, x: l.x + 90 - (i % 3) * 70, y: l.y - 80 + (i % 4) * 35, taken: false,
  }));
}

export function gatherNodes() {
  const rnd = seededRandom(31);
  const nodes = [];
  for (let i = 0; i < 14; i++) nodes.push({ id: `herb-${i}`, kind: 'herb', icon: '🌿', name: 'Ember Herb', x: 200 + rnd() * 1300, y: 300 + rnd() * 1700, taken: false });
  for (let i = 0; i < 12; i++) nodes.push({ id: `ore-${i}`, kind: 'ore', icon: '⛏', name: 'Crown Ore', x: 1250 + rnd() * 1100, y: 180 + rnd() * 900, taken: false });
  for (let i = 0; i < 10; i++) nodes.push({ id: `wood-${i}`, kind: 'wood', icon: '🪵', name: 'Pinewood', x: 150 + rnd() * 1100, y: 200 + rnd() * 1300, taken: false });
  return nodes;
}

export function enemySpawns() {
  return [
    { id: 'thorn-1', kind: 'thorn', name: 'Thorn Sprite', x: 900, y: 1180, hp: 30, maxHp: 30 },
    { id: 'thorn-2', kind: 'thorn', name: 'Thorn Sprite', x: 1020, y: 1080, hp: 30, maxHp: 30 },
    { id: 'thorn-3', kind: 'thorn', name: 'Thorn Sprite', x: 830, y: 1280, hp: 30, maxHp: 30 },
    { id: 'husk-1', kind: 'husk', name: 'Dune Husk', x: 2560, y: 560, hp: 45, maxHp: 45 },
    { id: 'husk-2', kind: 'husk', name: 'Dune Husk', x: 2920, y: 1120, hp: 45, maxHp: 45 },
    { id: 'wisp-1', kind: 'wisp', name: 'Marsh Wisp', x: 2180, y: 1620, hp: 35, maxHp: 35 },
    { id: 'wisp-2', kind: 'wisp', name: 'Marsh Wisp', x: 2680, y: 1520, hp: 35, maxHp: 35 },
    { id: 'crown-1', kind: 'husk', name: 'Crown Husk', x: 1840, y: 460, hp: 60, maxHp: 60 },
  ].map((e) => ({ ...e, homeX: e.x, homeY: e.y, alive: true, hitFlash: 0, wander: Math.random() * 6.28 }));
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// --- Map systems merged from the competing systems variant ---
export const BIOME_NOTES = {
  harbor: 'town · pier fishing · Mira + skiff',
  pinewood: 'herbs + pinewood · thorn sprites',
  crown: 'Crown Ore · bell ruin · husks',
  dunes: 'crystals · oasis · Kael',
  marsh: 'reeds + wisps · dock · glow mushrooms',
};

export function routeDistanceMetres(a, b) {
  return Math.round(distance(a, b) / 10);
}

export function compassBearingLabel(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360 / 45) % 8;
  return names[idx];
}

export function fastTravelMenuEntries(player, shrinesLit = []) {
  return SHRINES.map((shrine, i) => ({
    key: i + 1,
    name: shrine.name.replace(' Shrine', ''),
    lit: shrinesLit.includes(shrine.id),
    metres: routeDistanceMetres(player, shrine),
    bearing: compassBearingLabel(player, shrine),
  }));
}

export function collectibleLedger(state) {
  const shards = state.player?.shards ?? state.shards.filter((s) => s.taken).length;
  const lanterns = state.lanterns.filter((l) => l.lit).length;
  const coastLit = Math.round((shards / 12 * 0.5 + state.shrinesLit.length / 5 * 0.3 + lanterns / 3 * 0.2) * 100);
  return { shards, lanterns, shrines: state.shrinesLit.length, coastLit };
}

export function totalRouteMetres() {
  let total = 0;
  for (let i = 1; i < LANTERN_ROAD.length; i++) {
    total += Math.hypot(LANTERN_ROAD[i][0] - LANTERN_ROAD[i - 1][0], LANTERN_ROAD[i][1] - LANTERN_ROAD[i - 1][1]);
  }
  return Math.round(total / 10);
}
