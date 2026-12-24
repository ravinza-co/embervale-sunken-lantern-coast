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
  kept_promise: 'you kept your promise to them',
  heard_of_you: 'word of your deeds reached them',
  favorite_gift: 'you brought their favourite gift',
};

// Deeds weigh differently: saving a skiff outweighs a shared tonic, and
// stealing poisons the ledger. Score drives tier, hearts, prices and perks.
export const DEED_WEIGHTS = {
  saved_skiff: 2, gave_fish: 2, lit_lanterns: 1, sold_ore: 1, gave_herbs: 1,
  caught_fish: 1, rang_bell: 2, fought_near: 1, shared_tonic: 1,
  kept_promise: 2, heard_of_you: 1, favorite_gift: 2, stole: -3,
};

// Deed timeline cards: what you did, and what it changed for you. The HUD
// hero panel renders these at thumbnail size, so consequences stay short.
export const DEED_CARDS = {
  saved_skiff: { icon: '⛵', label: 'Saved her skiff', consequence: '⛵ Ferry FREE' },
  gave_fish: { icon: '🐟', label: 'Fed the harbor', consequence: '🎁 Gift: Trail Cake' },
  lit_lanterns: { icon: '🏮', label: 'Relit 3 lanterns', consequence: '🪙 Prices −20%' },
  sold_ore: { icon: '⛏', label: 'Sold honest ore', consequence: '⚒ Forge discount' },
  gave_herbs: { icon: '🌿', label: 'Brought forge herbs', consequence: '🍵 Healed +30' },
  caught_fish: { icon: '🎣', label: 'Fished at dawn', consequence: '🐟 Spots marked' },
  rang_bell: { icon: '🔔', label: 'Rang the Crown bell', consequence: '♥ Coast remembers' },
  fought_near: { icon: '⚔', label: 'Fought beside them', consequence: '🛡 They trust you' },
  shared_tonic: { icon: '🧪', label: 'Shared a tonic', consequence: '♥ Warm welcome' },
  kept_promise: { icon: '🤝', label: 'Kept your promise', consequence: '♥ Trusted friend' },
  favorite_gift: { icon: '🎁', label: 'Favourite gift', consequence: '🪙 Premium paid' },
  heard_of_you: { icon: '💬', label: 'Heard of your deeds', consequence: '♥ Warmer greeting' },
  stole: { icon: '💢', label: 'Took from their stores', consequence: '💢 Prices suffer' },
};

export function deedCard(deed) {
  return DEED_CARDS[deed] || { icon: '♥', label: MEMORY_LABELS[deed] || deed, consequence: '♥ Remembered' };
}

// One short gossip line per person, driven by what they themselves remember.
export function gossipLine(npc, about = null) {
  const hero = about && about.id !== npc.id ? about.name.split(' ')[0] : null;
  if (npc.memory.includes('stole')) return 'Careful — they remember a theft.';
  if (npc.id === 'mira') return 'My skiff, my harbor — all yours.';
  if (npc.id === 'bram') return npc.memory.includes('sold_ore') ? 'Honest ore. I vouch for them.' : 'Mira trusts them. That counts.';
  if (npc.id === 'wren') return npc.memory.includes('caught_fish') ? 'Best dawn fisher on this coast!' : 'They fed Mira. Harbor eats again.';
  if (npc.id === 'sora') return npc.memory.includes('rang_bell') ? 'The bell sang because of them.' : 'The lanterns burn for them now.';
  if (npc.id === 'kael') return hero ? `${hero} trusts you — dunes are yours.` : 'Mira trusts you — dunes are yours.';
  return 'Word travels fast on this coast.';
}

export function relationshipScore(npc) {
  return npc.memory.reduce((sum, deed) => sum + (DEED_WEIGHTS[deed] || 1), 0);
}

export function relationshipTier(npc) {
  const score = relationshipScore(npc);
  if (npc.memory.includes('stole') && score < 2) return 'Hurt';
  if (score >= 7) return 'Family ♥♥';
  if (score >= 5) return 'Trusted ♥';
  if (score >= 3) return 'Warm';
  if (score >= 1) return 'Grateful';
  return npc.id === 'mira' ? 'Wary' : 'Neutral';
}

export function heartsCount(npc) {
  return Math.max(0, Math.min(5, Math.ceil(relationshipScore(npc) / 2)));
}

export function heartsText(npc) {
  const filled = heartsCount(npc);
  return '♥'.repeat(filled) + '♡'.repeat(5 - filled);
}

// "Elder Sora" is Sora on every board and pill — never a truncated "Elder".
export function shortName(npc) {
  return npc.name.replace(/^Elder /, '').split(' ')[0];
}

// Hero-panel read-out: score, hearts, tier, and how far the next tier is,
// so the big mood/hearts display always shows progress, not just a label.
export const TIER_LADDER = [
  { at: 1, tier: 'Grateful' }, { at: 3, tier: 'Warm' },
  { at: 5, tier: 'Trusted ♥' }, { at: 7, tier: 'Family ♥♥' },
];

export function relationshipProgress(npc) {
  const score = relationshipScore(npc);
  const next = TIER_LADDER.find((step) => score < step.at) || null;
  return {
    score,
    hearts: heartsCount(npc),
    heartsText: heartsText(npc),
    tier: relationshipTier(npc),
    nextTier: next ? next.tier : null,
    nextAt: next ? next.at : null,
    pointsToNext: next ? next.at - score : 0,
    frac: next ? Math.max(0, Math.min(1, score / next.at)) : 1,
  };
}

export const FAVORITE_GIFTS = { mira: 'fish', bram: 'ore', wren: 'fish', sora: 'herb', kael: 'tonic' };
export const isFavoriteGift = (npc, item) => FAVORITE_GIFTS[npc.id] === item;

export const NPC_PERKS = {
  mira: 'Free skiff crossings + harbor discount',
  bram: 'Forge discount + brighter blade',
  wren: 'Dawn fishing spots marked',
  sora: 'Lanterns burn brighter',
  kael: 'Dune shortcuts + oasis cache',
};

export function unlockedPerks(npc) {
  return relationshipScore(npc) >= 5 ? [NPC_PERKS[npc.id]] : [];
}

// Big deeds travel: when the coast hears of you, everyone warms a little.
export function spreadGossip(npcs, sourceId) {
  const warmed = [];
  for (const npc of npcs) {
    if (npc.id === sourceId || npc.memory.includes('heard_of_you')) continue;
    recordNpcMemory(npc, 'heard_of_you');
    warmed.push(npc.name);
  }
  return warmed;
}

export function priceReason(npc, item) {
  if (isFavoriteGift(npc, item)) return 'their favourite — premium paid';
  const score = relationshipScore(npc);
  if (score >= 5) return 'trusted friend — best prices';
  if (score >= 1) return 'remembered kindness';
  if (npc.memory.includes('stole')) return 'hurt — prices suffer';
  return 'stranger prices';
}

export function recordNpcMemory(npc, deed) {
  if (!npc.memory.includes(deed)) npc.memory.push(deed);
  npc.mood = npcMood(npc);
  return npc.mood;
}

export function npcMood(npc) {
  return relationshipTier(npc);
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

// Five-quest chain: every step pays coin + XP on top of its story reward,
// and the HUD chain strip / quest log show that reward before you finish.
export const QUESTS = [
  { id: 'lanterns', title: 'Relight the Harbor Lanterns', detail: 'Light 3 lanterns: Pier · Market · Gate', target: 3, coins: 20, xp: 40, reward: 'Mira trusts you · 20 coin', rewardShort: '+20● Mira trusts', rewardToken: '+20● trusts' },
  { id: 'silverfin', title: 'Feed the Harbor', detail: 'Catch 2 silverfin (F at the pier) and bring them to Mira', target: 2, coins: 15, xp: 40, reward: 'Skiff unlocked · Mira Warm', rewardShort: '⛵ Skiff +15●', rewardToken: '⛵skiff+15●' },
  { id: 'thorns', title: 'Clear the Thorn Sprites', detail: 'Defeat 3 thorn sprites on the Pinegate road (SPACE)', target: 3, coins: 35, xp: 50, reward: 'Pinegate road safe · Elder Sora', rewardShort: '+35● road safe', rewardToken: '+35● safe' },
  { id: 'tonic', title: 'Craft an Ember Tonic', detail: 'Gather 2 ember herbs + 1 pinewood, craft at a campfire (C)', target: 1, coins: 10, xp: 40, reward: 'EPIC tonic heals 50 · share it', rewardShort: 'EPIC tonic +10●', rewardToken: 'EPIC+10●' },
  { id: 'bell', title: 'Ring the Sunken Crown Bell', detail: 'Cross the coast, gather sun shards, ring the bell (E)', target: 1, coins: 60, xp: 80, reward: 'Coast remembers you · +60●', rewardShort: '🔔 +60● remembered', rewardToken: '🔔+60●' },
];

// One rarity table for inventory, trade and crafting, so a RARE silverfin
// and an EPIC tonic read the same everywhere they appear.
export const ITEM_RARITY = {
  fish: 'rare', herb: 'uncommon', ore: 'rare', wood: 'common',
  tonic: 'epic', 'lantern-oil': 'legendary', 'trail-cake': 'uncommon',
};

export const RECIPES = [
  { id: 'tonic', name: 'Ember Tonic', icon: '🧪', needs: { herb: 2, wood: 1 }, effect: 'Heal 50', rarity: ITEM_RARITY.tonic },
  { id: 'lantern-oil', name: 'Lantern Oil', icon: '🏮', needs: { herb: 1, ore: 1 }, effect: 'Lanterns burn brighter', rarity: ITEM_RARITY['lantern-oil'] },
  { id: 'trail-cake', name: 'Trail Cake', icon: '🍰', needs: { fish: 1, herb: 1 }, effect: 'Stamina full', rarity: ITEM_RARITY['trail-cake'] },
];

// "2 herb + 1 wood" — the recipe cost as the hotbar craft line shows it.
export function craftNeedsText(recipe) {
  return Object.entries(recipe.needs).map(([k, n]) => `${n} ${k}`).join(' + ');
}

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
  const base = { ore: 14, herb: 6, fish: 9, wood: 4, shard: 40, tonic: 22 }[item] || 5;
  const score = relationshipScore(npc);
  const favorite = isFavoriteGift(npc, item) ? 1.35 : 1;
  return Math.max(1, Math.round(base * (1 + Math.max(0, score) * 0.12) * favorite));
}

export function questProgressText(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return 'All quests complete — the coast is lit 🏮';
  const have = Math.min(state.questProgress, q.target);
  return `${q.title}  ${have}/${q.target}`;
}

// --- C5 systems depth: coast reputation / factions + landmark discovery ---
// Reputation is not a separate grind: it is the sum of what named people
// already remember, grouped into the three home factions of the coast.
export const FACTIONS = [
  { id: 'harbor', name: 'Harbor', icon: '⚓', npcIds: ['mira', 'bram', 'wren'] },
  { id: 'pinegate', name: 'Pinegate', icon: '🌲', npcIds: ['sora'] },
  { id: 'dunes', name: 'Dunes', icon: '💧', npcIds: ['kael'] },
];

export function reputationTier(total) {
  if (total >= 11) return 'Coast Family';
  if (total >= 8) return 'Trusted';
  if (total >= 5) return 'Warm';
  if (total >= 2) return 'Known';
  return 'Stranger';
}

export function reputationInfo(npcs) {
  const byId = Object.fromEntries((npcs || []).map((n) => [n.id, n]));
  const factions = FACTIONS.map((f) => ({
    ...f,
    score: f.npcIds.reduce((sum, id) => sum + (byId[id] ? relationshipScore(byId[id]) : 0), 0),
  }));
  const total = factions.reduce((sum, f) => sum + f.score, 0);
  return {
    total,
    tier: reputationTier(total),
    factions,
    // progress toward the next reputation tier (11 = Coast Family, capped)
    frac: Math.max(0, Math.min(1, total / 11)),
    text: `⚑ ${reputationTier(total)} · ${total} pts`,
    factionText: factions.map((f) => `${f.icon} ${f.name} ${f.score}`).join(' · '),
  };
}

// Discovery pays flat XP per landmark, so exploring off the lantern road
// is worth it even between quests.
export const DISCOVERY_XP = 25;

export function discoveryInfo(discoveredIds = [], total = 8) {
  const count = Math.min(total, new Set(discoveredIds || []).size);
  return {
    count,
    total,
    xpEarned: count * DISCOVERY_XP,
    pct: total ? Math.round(count / total * 100) : 0,
    text: `✦ DISCOVERED ${count}/${total} landmarks`,
  };
}
