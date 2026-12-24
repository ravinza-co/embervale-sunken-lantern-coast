// Embervale main loop: input, camera, interactions (talk, light, fish, craft,
// trade, shrine fast-travel, stag mount, skiff sailing, sword combat), quest
// advancement, NPC memory writes, autosave and the render order.
import {
  FISHING_SPOTS, HARBOR_LANTERNS, SHRINES, WORLD, clamp, distance,
  enemySpawns, gatherNodes, scatterWorld, sunShards,
} from './world-map-biomes-landmarks.js';
import { NPCS, QUESTS, RECIPES, canCraft, craftItem, heartsText, npcMood, recordNpcMemory, shortName, spreadGossip, tradePrice } from './npc-memory-quest-chain.js';
import { applySave, createPlayer, damagePlayer, gainXp, healPlayer, movePlayer, serializeSave, useTonic } from './player-health-stamina-mount.js';
import {
  drawCharacter, drawCompanionCat, drawDayWeather, drawEmberStag, drawEnemy, drawGround,
  drawScenery, drawSkiff, labelPill, roundRect,
} from './render-painted-world.js';
import { drawHud } from './hud-minimap-quest-inventory.js';
import { drawForegroundDepth } from './spectacle-bunting-palms-godrays.js';
import { clockLabel, sfx, weatherFor } from './sound-daycycle-weather.js';
import { applyStagedShot } from './staged-screenshot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

export function createState() {
  const state = {
    player: createPlayer(),
    npcs: NPCS.map((n) => ({ ...n, memory: [], mood: npcMood({ ...n, memory: [] }) })),
    lanterns: HARBOR_LANTERNS.map((l) => ({ ...l })),
    shrines: SHRINES, shrinesLit: ['shrine-harbor'],
    shards: sunShards(), nodes: gatherNodes(), enemies: enemySpawns(),
    scatter: scatterWorld(7),
    stag: { x: 700, y: 2100 },
    skiff: { x: 390, y: 2190 },
    questIndex: 0, questProgress: 0, bellRung: false,
    dayTime: 0.34, time: 0, weather: 'clear', weatherLabel: '✨ CLEAR', weatherEffect: 'road clear', rainTimer: 0,
    clockLabel: '', currentBiome: 'Lantern Harbor',
    nearNpc: null, speechNpc: null, speechLines: null,
    showMap: false, showQuests: false, showTrade: false, showMemoryBoard: false,
    toast: '🏮 Welcome to Embervale — light the harbor lanterns (E)', toastTimer: 6,
    savedLabel: 'autosave on', staged: null, particles: [],
  };
  return state;
}

const state = createState();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyStagedShot(state, shot);
else {
  try {
    const saved = localStorage.getItem('embervale-save-v1');
    if (saved && applySave(state, saved)) { state.toast = '💾 Save loaded — the coast remembers you'; state.toastTimer = 5; }
  } catch { /* offline file play without storage still works */ }
}

const keys = {};
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  handleActionKey(e.code);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('pointerdown', () => attack());

function toast(text, seconds = 4) { state.toast = text; state.toastTimer = seconds; status.textContent = text; }

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, sp = 40 + Math.random() * 130;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.8, color });
  }
}

function completeQuestIfReady() {
  const q = QUESTS[state.questIndex];
  if (!q || state.questProgress < q.target) return;
  state.questIndex += 1; state.questProgress = 0;
  state.player.coins += q.coins; gainXp(state.player, q.xp); sfx.quest();
  const next = QUESTS[state.questIndex];
  toast(`♥ QUEST COMPLETE: ${q.title} — 🎁 ${q.reward} · +${q.coins} coin · +${q.xp} XP${next ? ` · Next: ${next.title}` : ' · The coast is lit!'}`, 6);
  autosave();
}

function autosave() {
  if (state.staged) return;
  try {
    localStorage.setItem('embervale-save-v1', serializeSave(state));
    state.savedLabel = '💾 saved just now';
  } catch { state.savedLabel = 'save unavailable'; }
}

function attack() {
  const p = state.player;
  if (p.attackTimer > 0) return;
  p.attackTimer = 0.38; sfx.sword();
  for (const e of state.enemies) {
    if (!e.alive || distance(p, e) > 104) continue;
    e.hp -= 16; e.hitFlash = 0.18; sfx.hit();
    burst(e.x, e.y, '#ffe45e', 10);
    if (e.hp <= 0) {
      e.alive = false; gainXp(p, 25); p.coins += 8;
      toast(`⚔ ${e.name} defeated · +25 XP · +8 coin`, 3.5);
      if (e.kind === 'thorn' && QUESTS[state.questIndex]?.id === 'thorns') {
        state.questProgress += 1; completeQuestIfReady();
      }
      for (const npc of state.npcs) if (distance(npc, e) < 520) recordNpcMemory(npc, 'fought_near');
      if (e.id.startsWith('thorn') && !state.npcs[0].memory.includes('saved_skiff')) {
        recordNpcMemory(state.npcs[0], 'saved_skiff');
      }
      autosave();
    }
  }
}

function nearest(list, maxDist) {
  let best = null, bestD = maxDist;
  for (const item of list) {
    const d = distance(state.player, item);
    if (d < bestD) { bestD = d; best = item; }
  }
  return best;
}

function interact() {
  const p = state.player;
  const lantern = nearest(state.lanterns.filter((l) => !l.lit), 110);
  if (lantern) {
    lantern.lit = true; sfx.lantern(); burst(lantern.x, lantern.y - 60, '#ffd166', 22);
    if (QUESTS[state.questIndex]?.id === 'lanterns') {
      state.questProgress = state.lanterns.filter((l) => l.lit).length;
      if (state.questProgress >= 3) {
        recordNpcMemory(state.npcs[0], 'lit_lanterns');
        spreadGossip(state.npcs, 'mira');
      }
      completeQuestIfReady();
    }
    toast(`🏮 ${lantern.name} lit (${state.lanterns.filter((l) => l.lit).length}/3)`, 3.5);
    autosave(); return;
  }
  const shrine = nearest(state.shrines, 110);
  if (shrine && !state.shrinesLit.includes(shrine.id)) {
    state.shrinesLit.push(shrine.id); sfx.lantern(); burst(shrine.x, shrine.y - 40, '#ffd166', 24);
    toast(`🏮 ${shrine.name} lit — fast travel unlocked (keys 1–5)`, 4.5); autosave(); return;
  }
  if (distance(p, { x: 1720, y: 430 }) < 190 && !state.bellRung) {
    state.bellRung = true; sfx.bell(); burst(1720, 330, '#ffe45e', 60);
    recordNpcMemory(state.npcs[3], 'rang_bell');
    spreadGossip(state.npcs, 'sora');
    if (QUESTS[state.questIndex]?.id === 'bell') { state.questProgress = 1; completeQuestIfReady(); }
    toast('🔔 THE SUNKEN CROWN BELL RINGS — the whole coast hears you', 6); autosave(); return;
  }
  const npc = state.nearNpc;
  if (npc) {
    if (npc.id === 'mira' && QUESTS[state.questIndex]?.id === 'silverfin' && p.inventory.fish >= 2) {
      p.inventory.fish -= 2; recordNpcMemory(npc, 'gave_fish');
      state.questProgress = 2; completeQuestIfReady();
      toast('🐟 Mira takes the silverfin — “Nobody feeds this harbor but you.” Skiff unlocked (B)', 5.5);
    } else if (npc.id === 'bram' && p.inventory.ore > 0) {
      const price = tradePrice(npc, 'ore');
      p.inventory.ore -= 1; p.coins += price; recordNpcMemory(npc, 'sold_ore'); sfx.coin();
      toast(`⛏ Sold Crown Ore to Bram for ${price} coin — he remembers honest trade`, 4);
    } else if (npc.id === 'sora' && p.inventory.herb >= 2) {
      p.inventory.herb -= 2; recordNpcMemory(npc, 'shared_tonic'); healPlayer(p, 30);
      toast('🌿 Elder Sora brews forge tea — healed 30, and she remembers', 4);
    } else {
      toast(`${npc.name}: mood ${npc.mood} · press T to trade`, 3);
    }
    autosave();
  }
}

function fish() {
  const spot = nearest(FISHING_SPOTS, 150);
  if (!spot) { toast('🎣 No fishing water here — pier, lake, oasis or marsh dock', 3); return; }
  state.player.inventory.fish += 1; sfx.fish(); burst(spot.x, spot.y, '#9be7ff', 14);
  recordNpcMemory(state.npcs[2], 'caught_fish');
  if (QUESTS[state.questIndex]?.id === 'silverfin') {
    state.questProgress = Math.min(2, state.player.inventory.fish);
  }
  toast(`🐟 Silverfin caught at ${spot.name}! (${state.player.inventory.fish} in pack)`, 3.5);
  autosave();
}

function craft() {
  const recipe = RECIPES.find((r) => canCraft(state.player.inventory, r));
  if (!recipe) { toast('🧪 Crafting needs herbs/wood/ore — gather glowing nodes (walk over them)', 3.5); return; }
  craftItem(state.player.inventory, recipe); sfx.pickup();
  if (recipe.id === 'tonic' && QUESTS[state.questIndex]?.id === 'tonic') {
    state.questProgress = 1; completeQuestIfReady();
  }
  toast(`${recipe.icon} Crafted ${recipe.name} (${recipe.rarity.toUpperCase()}) — ${recipe.effect}`, 3.5); autosave();
}

function tradeSellBest() {
  const npc = state.nearNpc;
  if (!npc) { toast('🪙 Stand beside a named person to trade', 3); return; }
  state.showTrade = !state.showTrade;
  if (!state.showTrade) return;
  const sellable = ['ore', 'fish', 'herb', 'wood'].filter((k) => state.player.inventory[k] > 0);
  if (!sellable.length) { toast('🎒 Nothing to sell yet — fish, gather, mine', 3); return; }
  const item = sellable.sort((a, b) => tradePrice(npc, b) - tradePrice(npc, a))[0];
  const price = tradePrice(npc, item);
  state.player.inventory[item] -= 1; state.player.coins += price; sfx.coin();
  if (npc.id === 'bram' && item === 'ore') recordNpcMemory(npc, 'sold_ore');
  toast(`🪙 Sold ${item} to ${npc.name.split(' ')[0]} for ${price} coin (mood ${npc.mood})`, 3.5);
  autosave();
}

function toggleMount() {
  const p = state.player;
  if (p.sailing) { p.sailing = false; toast('⛵ You step off the skiff', 2.5); return; }
  p.mounted = !p.mounted;
  if (p.mounted) { state.stag.x = p.x; state.stag.y = p.y; sfx.stag(); toast('🦌 Ember stag called — gallop with WASD, R to dismount', 3.5); }
  else { state.stag.x = p.x + 70; state.stag.y = p.y + 20; toast('🦌 Stag waits nearby, ember mane glowing', 2.5); }
}

function toggleSkiff() {
  const p = state.player;
  if (p.sailing) { p.sailing = false; toast('⛵ Docked. Mira nods from the pier.', 2.5); return; }
  if (distance(p, state.skiff) > 260 && !state.npcs[0].memory.includes('gave_fish')) {
    toast('⛵ Mira guards the skiff — feed the harbor first, or walk to the pier', 3.5); return;
  }
  p.mounted = false; p.sailing = true; p.x = state.skiff.x; p.y = state.skiff.y;
  toast('⛵ Sailing Mira’s skiff — cross the sea and marsh water', 3.5);
}

function fastTravel(index) {
  const shrine = state.shrines[index];
  if (!shrine) return;
  if (!state.shrinesLit.includes(shrine.id)) { toast(`🕯 ${shrine.name} is unlit — walk there and press E first`, 3.5); return; }
  state.player.x = shrine.x + 40; state.player.y = shrine.y + 60;
  state.player.mounted = false; state.player.sailing = false;
  burst(state.player.x, state.player.y, '#ffd166', 26); sfx.lantern();
  toast(`🏮 Fast travel → ${shrine.name}`, 3.5);
}

function handleActionKey(code) {
  if (code === 'Space') attack();
  else if (code === 'KeyE') interact();
  else if (code === 'KeyF') fish();
  else if (code === 'KeyC') craft();
  else if (code === 'KeyT') tradeSellBest();
  else if (code === 'KeyR') toggleMount();
  else if (code === 'KeyB') toggleSkiff();
  else if (code === 'KeyM') state.showMap = !state.showMap;
  else if (code === 'KeyQ') state.showQuests = !state.showQuests;
  else if (code === 'KeyN') state.showMemoryBoard = !state.showMemoryBoard;
  else if (code === 'KeyH') toast(useTonic(state.player) ? '🧪 Ember tonic — healed 50, stamina full' : '🧪 No tonic — craft one with C', 3);
  else if (code.startsWith('Digit')) fastTravel(Number(code.slice(5)) - 1);
}

function update(dt) {
  state.time += dt;
  if (!state.staged) state.dayTime = (state.dayTime + dt / 240) % 1;
  state.clockLabel = clockLabel(state.dayTime);
  [state.weather, state.weatherLabel, state.weatherEffect] = weatherFor(state);
  state.toastTimer = Math.max(0, state.toastTimer - dt);

  const input = {
    left: keys.KeyA || keys.ArrowLeft, right: keys.KeyD || keys.ArrowRight,
    up: keys.KeyW || keys.ArrowUp, down: keys.KeyS || keys.ArrowDown,
    sprint: keys.ShiftLeft || keys.ShiftRight,
  };
  if (!state.staged) {
    movePlayer(state.player, input, dt);
    // weather is a system, not just a sky: pinewood rain regrows ember
    // herbs, dune heat drains a galloping stag's stamina faster
    if (state.weather === 'rain') {
      state.rainTimer += dt;
      if (state.rainTimer > 20) {
        state.rainTimer = 0;
        const herb = state.nodes.find((n) => n.kind === 'herb' && n.taken);
        if (herb) herb.taken = false;
      }
    }
    if (state.weatherLabel.includes('HOT') && state.player.mounted && state.player.moving) {
      state.player.stamina = Math.max(0, state.player.stamina - 3 * dt);
    }
  }
  if (state.player.mounted) { state.stag.x = state.player.x; state.stag.y = state.player.y; }
  if (state.player.sailing) { state.skiff.x = state.player.x; state.skiff.y = state.player.y; }

  state.nearNpc = state.staged ? state.nearNpc : nearest(state.npcs, 150);

  // pickups by walking over them (staged screenshot scenes stay posed)
  for (const s of state.staged ? [] : state.shards) {
    if (!s.taken && distance(state.player, s) < 56) {
      s.taken = true; state.player.shards += 1; gainXp(state.player, 15); sfx.shard();
      burst(s.x, s.y, '#ffe45e', 20);
      toast(`⭐ Sun shard ${state.player.shards}/12 collected`, 3); autosave();
    }
  }
  for (const n of state.staged ? [] : state.nodes) {
    if (!n.taken && distance(state.player, n) < 52) {
      n.taken = true; state.player.inventory[n.kind] += 1; sfx.pickup();
      toast(`${n.icon} Gathered ${n.name} (×${state.player.inventory[n.kind]})`, 2.6); autosave();
    }
  }

  // enemies wander, chase, and bite
  for (const e of state.enemies) {
    if (!e.alive) continue;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    const d = distance(state.player, e);
    if (!state.staged && d < 300 && d > 54) {
      e.x += (state.player.x - e.x) / d * 92 * dt;
      e.y += (state.player.y - e.y) / d * 92 * dt;
    } else if (!state.staged) {
      e.wander += dt * 0.7;
      e.x = e.homeX + Math.sin(e.wander) * 46;
      e.y = e.homeY + Math.cos(e.wander * 0.8) * 36;
    }
    if (!state.staged && d < 58 && state.player.hurtTimer <= 0) {
      const died = damagePlayer(state.player, 9); sfx.hit();
      toast(died ? '💀 You fall… and wake at Harbor Shrine, lantern still lit' : `💢 ${e.name} hits you! HP ${Math.round(state.player.hp)} — SPACE to fight, H tonic`, 3);
      if (died) { state.player.hp = 60; state.player.x = 700; state.player.y = 1940; state.player.mounted = false; }
    }
  }

  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt; }
}

// In-world speech bubble (staged scenes): a person's memory, said out loud
// over their head, clear of every HUD panel.
function drawSpeechBubble(ctx, x, y, lines) {
  ctx.font = 'italic 700 15px system-ui';
  const w = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 30;
  const h = lines.length * 20 + 18;
  ctx.fillStyle = 'rgba(255,241,214,.97)';
  roundRect(ctx, x - w / 2, y - h, w, h, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(157,44,92,.65)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 2); ctx.lineTo(x + 2, y + 14); ctx.lineTo(x + 13, y - 2);
  ctx.closePath(); ctx.fillStyle = 'rgba(255,241,214,.97)'; ctx.fill();
  ctx.fillStyle = '#1c2430'; ctx.textAlign = 'center';
  lines.forEach((line, i) => ctx.fillText(line, x, y - h + 26 + i * 20));
}

function camera() {
  return {
    x: clamp(state.player.x - 640, 0, WORLD.width - 1280),
    y: clamp(state.player.y - 380, 0, WORLD.height - 720),
  };
}

function render() {
  const cam = camera();
  const p = state.player;
  drawGround(ctx, state, cam);
  drawScenery(ctx, state, cam);

  // campfire at Pinegate (crafting place, labelled)
  const fx = 760 - cam.x, fy = 1030 - cam.y;
  if (fx > -80 && fy > -80 && fx < 1360 && fy < 800) {
    ctx.font = '40px serif'; ctx.textAlign = 'center'; ctx.fillText('🔥', fx, fy);
    if (!state.staged && distance(p, { x: 760, y: 1030 }) < 460) labelPill(ctx, fx, fy + 30, 'Campfire · press C to craft', '#ffd166');
  }
  // fishing spots (label only when close, to keep the frame clean)
  for (const spot of FISHING_SPOTS) {
    const x = spot.x - cam.x, y = spot.y - cam.y;
    if (x < -90 || y < -90 || x > 1370 || y > 810) continue;
    ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.fillText('🎣', x, y + Math.sin(state.time * 2 + x) * 3);
    if (!state.staged && distance(p, spot) < 460) labelPill(ctx, x, y + 28, `${spot.name} · F fish`, '#9be7ff');
  }

  // skiff + stag + NPCs + enemies + player, sorted by depth
  const actors = [];
  actors.push({ y: state.skiff.y, draw: () => drawSkiff(ctx, state.skiff.x - cam.x, state.skiff.y - cam.y, 1, state.time) });
  if (!p.mounted) actors.push({ y: state.stag.y, draw: () => {
    drawEmberStag(ctx, state.stag.x - cam.x, state.stag.y - cam.y, 1, state.time * 2, false, false);
    if (distance(p, state.stag) < 560) {
      labelPill(ctx, state.stag.x - cam.x, state.stag.y - cam.y - 212, '🦌 Ember Stag · R ride', '#ffb703');
    }
  } });
  for (const npc of state.npcs) {
    actors.push({ y: npc.y, draw: () => {
      drawCharacter(ctx, npc.x - cam.x, npc.y - cam.y, {
        color: npc.color, hat: npc.hat, facing: p.x >= npc.x ? 1 : -1,
        walkPhase: state.time * 2 + npc.x, moving: false,
        scale: npc.id === 'mira' ? 2.32 : state.nearNpc === npc ? 1.9 : 1.68, // v7 hero cast
        kind: npc.id === 'mira' ? 'mira' : 'npc', lantern: npc.id === 'mira',
      });
      // Vista rule (variant A): in staged scenes only the person in
      // conversation — or one who truly remembers you — carries a name
      // pill, so the sunset harbour stays the hero. In play, nearby
      // people are labelled (variant C distance rule).
      const labelled = distance(p, npc) < 620
        && (!state.staged || npc === state.nearNpc || npc === state.speechNpc || /Warm|Trusted|Family/.test(npc.mood));
      if (labelled) {
        // full name for the person you are with, short label for bystanders
        // hearts ride on the name pill: memory is visible in the world,
        // not only inside panels
        const label = state.nearNpc === npc
          ? `${shortName(npc)} · ${npc.mood} ${heartsText(npc)}`
          : `${shortName(npc)} · ${npc.mood}${npc.memory.length ? ' ' + heartsText(npc) : ''}`;
        labelPill(ctx, npc.x - cam.x, npc.y - cam.y - (npc.id === 'mira' ? 232 : state.nearNpc === npc ? 196 : 178), label, npc.mood.includes('Trusted') ? '#8ff0b3' : '#fff');
        if (state.speechNpc === npc && state.speechLines) {
          drawSpeechBubble(ctx, npc.x - cam.x + 44, npc.y - cam.y - 222, state.speechLines);
        }
      }
    } });
  }
  for (const e of state.enemies) actors.push({ y: e.y, draw: () => drawEnemy(ctx, e, cam, state.time) });
  actors.push({ y: p.y + 2, draw: () => {
    if (p.mounted) {
      drawEmberStag(ctx, p.x - cam.x, p.y - cam.y, p.facing, p.walkPhase, p.moving || Boolean(state.staged), true);
      labelPill(ctx, p.x - cam.x - 196, p.y - cam.y - 252, 'YOU · Lantern-Bearer Lv ' + p.level + ' · riding Ember Stag', '#ffe45e'); // v7 clear of toast
    } else if (p.sailing) {
      drawCharacter(ctx, p.x - cam.x, p.y - cam.y - 34, {
        color: '#2e8fb8', hat: '#173f5f', facing: p.facing, walkPhase: p.walkPhase, moving: false, scale: 1.55, lantern: true, sword: false, kind: 'player',
      });
      labelPill(ctx, p.x - cam.x, p.y - cam.y - 216, 'YOU · sailing Mira’s skiff', '#9be7ff');
    } else {
      drawCompanionCat(ctx, p.x - cam.x - p.facing * 84, p.y - cam.y + 38, p.facing, state.time);
      drawCharacter(ctx, p.x - cam.x, p.y - cam.y, {
        color: '#2e8fb8', hat: '#173f5f', facing: p.facing, walkPhase: p.walkPhase,
        moving: p.moving, scale: 2.38, lantern: true, sword: false, kind: 'player', hurt: p.hurtTimer > 0,
      });
      labelPill(ctx, p.x - cam.x, p.y - cam.y - 238, 'YOU · Lv ' + p.level, '#ffe45e');
      if (p.attackTimer > 0.18) {
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(p.x - cam.x + p.facing * 34, p.y - cam.y - 26, 52, p.facing > 0 ? -1.2 : 2.2, p.facing > 0 ? 0.7 : 4.1);
        ctx.stroke();
      }
    }
  } });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, 4, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // foreground depth plane (leviathan tail, pine-branch frame) in front of
  // the cast, behind the HUD — labels always land on top, never overlapped
  drawForegroundDepth(ctx, state, cam);
  drawDayWeather(ctx, state);
  drawHud(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
update(0.016);
render();
requestAnimationFrame(frame);
