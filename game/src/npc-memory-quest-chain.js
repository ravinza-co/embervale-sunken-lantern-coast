// People who remember you. Every named NPC keeps a ledger of what the player
// actually did — helped, fed, traded, fought beside, stole from — and their
// mood badge, greeting and prices change because of it. Quests, crafting and
// trading all read from that same memory, so kindness is a real system.

export const NPCS = [
  { id: 'mira', name: 'Mira the Ferrymaster', role: 'Ferrymaster · Harbor', x: 520, y: 2020, color: '#ff8fab', hat: '#7c2d4e', memory: [], mood: 'Wary' },
  { id: 'bram', name: 'Bram the Smith', role: 'Smith · Market', x: 660, y: 1965, color: '#ffb703', hat: '#5a3a1a', memory: [], mood: 'Neutral' },
  { id: 'wren', name: 'Wren the Fisher', role: 'Fisher · Pier', x: 400, y: 2090, color: '#7fe7dc', hat: '#175e63', memory: [], mood: 'Friendly' },
  { id: 'sora', name: 'Elder Sora', role: 'Lantern Keeper · Pinegate', x: 790, y: 950, color: '#cdb4ff', hat: '#43307a', memory: [], mood: 'Watching' },
  { id: 'kael', name: 'Kael the Dune Guide', role: 'Guide · Glass Oasis', x: 2660, y: 700, color: '#ffd166', hat: '#8a5a12', memory: [], mood: 'Neutral' },
];

export const MEMORY_LABELS = {
  saved_skiff: 'you saved her skiff from the thorn sprites',
  gave_fish: 'you gave her silverfin when the harbor was hungry',
  lit_lanterns: 'you relit the harbor lanterns',
  sold_ore: 'you sold him honest Crown Ore',
  gave_herbs: 'you brought ember herbs for the forge tea',
  caught_fish: 'you fished beside her at dawn',
  rang_bell: 'you rang the Sunken Crown bell',
  stole: 'you took from their stores',
  fought_near: 'you fought off monsters beside them',
  shared_tonic: 'you shared an ember tonic',
};

export function recordNpcMemory(npc, deed) {
  if (!npc.memory.includes(deed)) npc.memory.push(deed);
  npc.mood = npcMood(npc);
  return npc.mood;
}

export function npcMood(npc) {
  const good = npc.memory.filter((m) => m !== 'stole').length;
  if (npc.memory.includes('stole') && good < 2) return 'Hurt';
  if (good >= 3) return 'Trusted ♥';
  if (good === 2) return 'Warm';
  if (good === 1) return 'Grateful';
  return npc.id === 'mira' ? 'Wary' : 'Neutral';
}

export function memoryBadge(npc) {
  if (!npc.memory.length) return `${npc.name.split(' ')[0].toUpperCase()} HAS NOT MET YOU YET`;
  const deeds = npc.memory.map((m) => (MEMORY_LABELS[m] || m).replace(/^you /, '')).join(' · ');
  return `${npc.name.split(' ')[0].toUpperCase()} REMEMBERS: ${deeds}`;
}

export function dialogueFor(npc, questIndex) {
  const good = npc.memory.filter((m) => m !== 'stole').length;
  if (npc.id === 'mira') {
    if (good >= 3) return '“You came back, lantern-bearer. My skiff, my harbor, my trust — all yours. Cross whenever you like.”';
    if (npc.memory.includes('gave_fish')) return '“Silverfin, still warm from the pier. Nobody feeds this harbor but you. The skiff is yours.”';
    if (npc.memory.includes('saved_skiff')) return '“Those thorn sprites would have sunk her. I remember a debt, friend.”';
    return '“Harbor lanterns are dark and my skiff is trapped by thorn sprites. Prove you are not just passing through.”';
  }
  if (npc.id === 'bram') {
    if (npc.memory.includes('sold_ore')) return '“Honest ore, honest coin. Bring Crown Ore and I will forge you a brighter blade.”';
    return '“Crown Ore from the Sunken Crown, herbs for forge tea — I pay fair, and I remember fair.”';
  }
  if (npc.id === 'wren') {
    if (npc.memory.includes('caught_fish')) return '“Best dawn fisher on this coast, and I taught you half of it. Silverfin are biting at the pier.”';
    return '“Stand at a fishing spot and press F. Silverfin first — Mira pretends she is not hungry.”';
  }
  if (npc.id === 'sora') {
    if (npc.memory.includes('rang_bell')) return '“The bell sang again because of you. The whole coast heard it. So did I.”';
    return '“Twelve sun shards, one bell, one road of lanterns. Walk it all, child, and the coast will know your name.”';
  }
  if (npc.id === 'kael') return '“Glass Dunes eat the careless. Ride the ember stag, drink at the oasis, follow my markers.”';
  return '“Safe roads, traveller.”';
}

export const QUESTS = [
  { id: 'lanterns', title: 'Relight the Harbor Lanterns', detail: 'Light 3 lanterns: Pier · Market · Gate', target: 3, reward: 'Mira trusts you · 20 coin' },
  { id: 'silverfin', title: 'Feed the Harbor', detail: 'Catch 2 silverfin (F at the pier) and bring them to Mira', target: 2, reward: 'Skiff unlocked · Mira Warm' },
  { id: 'thorns', title: 'Clear the Thorn Sprites', detail: 'Defeat 3 thorn sprites on the Pinegate road (SPACE)', target: 3, reward: 'Pinegate road safe · Elder Sora' },
  { id: 'tonic', title: 'Craft an Ember Tonic', detail: 'Gather 2 ember herbs + 1 pinewood, craft at a campfire (C)', target: 1, reward: 'Tonic heals 50 · share it' },
  { id: 'bell', title: 'Ring the Sunken Crown Bell', detail: 'Cross the coast, gather sun shards, ring the bell (E)', target: 1, reward: 'The coast remembers you' },
];

export const RECIPES = [
  { id: 'tonic', name: 'Ember Tonic', icon: '🧪', needs: { herb: 2, wood: 1 }, effect: 'Heal 50' },
  { id: 'lantern-oil', name: 'Lantern Oil', icon: '🏮', needs: { herb: 1, ore: 1 }, effect: 'Lanterns burn brighter' },
  { id: 'trail-cake', name: 'Trail Cake', icon: '🍰', needs: { fish: 1, herb: 1 }, effect: 'Stamina full' },
];

export function canCraft(inventory, recipe) {
  return Object.entries(recipe.needs).every(([k, n]) => (inventory[k] || 0) >= n);
}

export function craftItem(inventory, recipe) {
  if (!canCraft(inventory, recipe)) return false;
  for (const [k, n] of Object.entries(recipe.needs)) inventory[k] -= n;
  inventory[recipe.id] = (inventory[recipe.id] || 0) + 1;
  return true;
}

// Trading prices bend with memory: people who trust you pay more, charge less.
export function tradePrice(npc, item) {
  const base = { ore: 14, herb: 6, fish: 9, wood: 4, shard: 40 }[item] || 5;
  const good = npc.memory.filter((m) => m !== 'stole').length;
  const hurt = npc.memory.includes('stole') ? 0.6 : 1;
  return Math.max(1, Math.round(base * (1 + good * 0.15) * hurt));
}

export function questProgressText(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return 'All quests complete — the coast is lit 🏮';
  const have = Math.min(state.questProgress, q.target);
  return `${q.title}  ${have}/${q.target}`;
}
