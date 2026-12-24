// HUD that never hides the game: health + stamina + XP, quest banner, labelled
// minimap with route and landmarks, inventory hotbar, NPC memory dialogue,
// big map, quest log and trade/craft panels. Every system is named on screen.
import {
  BIOME_NOTES, LANDMARKS, LANTERN_ROAD, WORLD, BIOMES,
  collectibleLedger, fastTravelMenuEntries, totalRouteMetres,
} from './world-map-biomes-landmarks.js';
import {
  QUESTS, RECIPES, canCraft, dialogueFor, heartsText, memoryBadge,
  priceReason, questProgressText, relationshipScore, tradePrice, unlockedPerks,
} from './npc-memory-quest-chain.js';
import { roundRect } from './render-painted-world.js';

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(9,16,28,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 2; ctx.stroke();
}

function bar(ctx, x, y, w, label, value, max, color, icon) {
  ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(`${icon} ${label}`, x, y + 4);
  ctx.fillStyle = '#26324a'; roundRect(ctx, x + 86, y - 8, w, 15, 7); ctx.fill();
  const frac = Math.max(0, Math.min(1, value / max));
  const g = ctx.createLinearGradient(x + 86, 0, x + 86 + w, 0);
  g.addColorStop(0, color); g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g; roundRect(ctx, x + 86, y - 8, Math.max(12, w * frac), 15, 7); ctx.fill();
  ctx.font = '900 11px system-ui'; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(9,16,28,.85)'; ctx.lineWidth = 3.4;
  ctx.strokeText(`${Math.round(value)}/${max}`, x + 86 + w / 2, y + 4);
  ctx.fillStyle = '#fff';
  ctx.fillText(`${Math.round(value)}/${max}`, x + 86 + w / 2, y + 4);
}

export function drawHud(ctx, state) {
  const p = state.player;
  // big map first, so health/stamina/quest/inventory stay visible over it
  if (state.showMap) drawBigMap(ctx, state);
  // title + vitals, top-left
  panel(ctx, 14, 12, 374, 124);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = '900 20px system-ui';
  ctx.fillText('🏮 EMBERVALE', 28, 37);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffe45e'; ctx.font = '900 16px system-ui';
  ctx.fillText(`● ${p.coins} coin   ★ ${p.shards}/12`, 374, 37);
  ctx.textAlign = 'left'; ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 12px system-ui';
  ctx.fillText(`${state.currentBiome || 'Lantern Harbor'} · ${state.clockLabel} · ${state.weatherLabel}`, 28, 56);
  ctx.textAlign = 'right';
  ctx.fillStyle = p.mounted ? '#ffb703' : p.sailing ? '#7fe7dc' : '#cbd5e1';
  ctx.font = '900 12px system-ui';
  ctx.fillText(p.mounted ? 'RIDING EMBER STAG' : p.sailing ? 'SAILING SKIFF' : 'ON FOOT', 374, 56);
  bar(ctx, 28, 80, 232, 'HEALTH', p.hp, p.maxHp, '#ff5d5d', '❤');
  bar(ctx, 28, 104, 232, 'STAMINA', p.stamina, p.maxStamina, '#57d977', '⚡');
  bar(ctx, 28, 128, 232, `XP · Lv ${p.level}`, p.xp, 100, '#cdb4ff', '★');

  drawQuestBanner(ctx, state);
  drawMinimap(ctx, state, 1018, 12, 248, 176);
  drawInventoryHotbar(ctx, state);
  if (p.mounted || p.sailing) drawVehicleGauge(ctx, state);
  drawControlsHint(ctx, state);
  if (state.toast && state.toastTimer > 0) drawToast(ctx, state);
  if (state.nearNpc && !state.showMap) drawNpcDialogue(ctx, state, state.nearNpc);
  if (state.showMemoryBoard) drawMemoryBoard(ctx, state);
  if (state.showQuests) drawQuestLog(ctx, state);
  if (state.showTrade && state.nearNpc) drawTradePanel(ctx, state, state.nearNpc);
}

function drawQuestBanner(ctx, state) {
  const q = QUESTS[state.questIndex];
  panel(ctx, 398, 12, 606, 66, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 13px system-ui';
  ctx.fillText(`📜 QUEST ${Math.min(state.questIndex + 1, QUESTS.length)}/${QUESTS.length} — ${q ? q.title.toUpperCase() : 'THE COAST IS LIT'}`, 701, 36);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(q ? `${q.detail}   ·   ${Math.min(state.questProgress, q.target)}/${q.target}` : 'Free roam: shards, shrines, fishing, trading', 701, 60);
  // quest pips
  QUESTS.forEach((_, i) => {
    ctx.fillStyle = i < state.questIndex ? '#57d977' : i === state.questIndex ? '#ffd166' : '#475569';
    ctx.beginPath(); ctx.arc(651 + i * 25, 70, 5, 0, 6.29); ctx.fill();
  });
}

export function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.92);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('MAP · Lantern Coast', x + 12, y + 21);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'right';
  ctx.fillText('M = big map · N ↑', x + w - 10, y + 21);
  const mx = x + 10, my = y + 28, mw = w - 20, mh = h - 40;
  const sx = (wx) => mx + wx / WORLD.width * mw;
  const sy = (wy) => my + wy / WORLD.height * mh;
  for (const b of BIOMES) {
    ctx.fillStyle = b.ground;
    ctx.beginPath(); ctx.ellipse(sx(b.x + b.w / 2), sy(b.y + b.h / 2), b.w / WORLD.width * mw / 2, b.h / WORLD.height * mh / 2, 0, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6; ctx.setLineDash([5, 4]);
  ctx.beginPath();
  LANTERN_ROAD.forEach(([wx, wy], i) => { i ? ctx.lineTo(sx(wx), sy(wy)) : ctx.moveTo(sx(wx), sy(wy)); });
  ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '13px serif'; ctx.textAlign = 'center';
  for (const l of LANDMARKS) ctx.fillText(l.icon, sx(l.x), sy(l.y) + 4);
  for (const s of state.shards) if (!s.taken) { ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 2.6, 0, 6.29); ctx.fill(); }
  for (const n of state.npcs) { ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(sx(n.x), sy(n.y), 3.6, 0, 6.29); ctx.fill(); }
  // quest target pulse
  const target = questTarget(state);
  if (target) {
    const pulse = 7 + Math.sin(state.time * 4) * 2.5;
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx(target.x), sy(target.y), pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ff5d8f'; ctx.font = '900 12px system-ui'; ctx.fillText('!', sx(target.x), sy(target.y) + 4);
  }
  // player arrow
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.facing > 0 ? Math.PI / 2 : -Math.PI / 2);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#173f5f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function questTarget(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return null;
  if (q.id === 'lanterns') return state.lanterns.find((l) => !l.lit) || null;
  if (q.id === 'silverfin') return state.player.inventory.fish >= 2 ? state.npcs[0] : { x: 360, y: 2130 };
  if (q.id === 'thorns') return state.enemies.find((e) => e.alive && e.kind === 'thorn') || null;
  if (q.id === 'tonic') return { x: 760, y: 980 };
  if (q.id === 'bell') return { x: 1720, y: 520 };
  return null;
}

const HOTBAR = [
  ['fish', '🐟', 'Silverfin'], ['herb', '🌿', 'Herb'], ['ore', '⛏', 'Ore'],
  ['wood', '🪵', 'Wood'], ['tonic', '🧪', 'Tonic'], ['lantern-oil', '🏮', 'Oil'], ['trail-cake', '🍰', 'Cake'],
];

function drawInventoryHotbar(ctx, state) {
  const w = HOTBAR.length * 82 + 118, x = 660 - w / 2, y = 720 - 92;
  panel(ctx, x, y, w, 80, 0.92);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('🎒 INVENTORY', x + 12, y + 20);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 10px system-ui';
  ctx.fillText('H tonic · C craft', x + 12, y + 38);
  ctx.fillStyle = '#ffe45e'; ctx.font = '900 15px system-ui';
  ctx.fillText(`⭐ ${state.player.shards}`, x + 12, y + 64);
  HOTBAR.forEach(([key, icon, name], i) => {
    const sx = x + 108 + i * 82;
    ctx.fillStyle = 'rgba(255,255,255,.08)'; roundRect(ctx, sx, y + 10, 74, 60, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
    drawItemIcon(ctx, key, sx + 24, y + 34);
    ctx.fillStyle = '#fff'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`×${state.player.inventory[key] || 0}`, sx + 44, y + 42);
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(name, sx + 39, y + 63);
  });
}

// Drawn item icons (no emoji font needed): fish, herb, ore, wood, tonic, cake.
export function drawItemIcon(ctx, key, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (key === 'fish') {
    ctx.fillStyle = '#7fe7dc';
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 8, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(21, -8); ctx.lineTo(21, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#173f5f'; ctx.beginPath(); ctx.arc(-8, -2, 2.4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#2e8fb8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-2, 0, 6, -1.1, 1.1); ctx.stroke();
  } else if (key === 'herb') {
    ctx.strokeStyle = '#57d977'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.quadraticCurveTo(1, 0, 0, -12); ctx.stroke();
    ctx.fillStyle = '#57d977';
    for (const [dx, dy, r] of [[-8, -4, -0.7], [8, -8, 0.7], [-7, 4, -0.7], [7, 1, 0.7]]) {
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(r);
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.6, 0, 0, 6.29); ctx.fill(); ctx.restore();
    }
  } else if (key === 'ore') {
    ctx.fillStyle = '#9aa3b8';
    ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-7, -10); ctx.lineTo(8, -13); ctx.lineTo(15, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    for (const [dx, dy] of [[-5, -2], [5, 3], [0, -8]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 6.29); ctx.fill(); }
  } else if (key === 'wood') {
    ctx.fillStyle = '#a9713f'; roundRect(ctx, -16, -7, 32, 14, 7); ctx.fill();
    ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.ellipse(16, 0, 5, 7, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a4f28'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(12, -3); ctx.moveTo(-14, 3); ctx.lineTo(12, 3); ctx.stroke();
  } else if (key === 'tonic') {
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath(); ctx.moveTo(-4, -13); ctx.lineTo(4, -13); ctx.lineTo(6, -4); ctx.quadraticCurveTo(14, 2, 11, 10);
    ctx.quadraticCurveTo(0, 15, -11, 10); ctx.quadraticCurveTo(-14, 2, -6, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('+', 0, 9);
    ctx.fillStyle = '#c98f1b'; ctx.fillRect(-5, -16, 10, 5);
  } else if (key === 'lantern-oil') {
    ctx.fillStyle = '#ffd166'; roundRect(ctx, -10, -11, 20, 24, 6); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#ff7b3d'; ctx.beginPath(); ctx.arc(0, 1, 5.4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.beginPath(); ctx.arc(0, -13, 6, Math.PI, 0); ctx.stroke();
  } else {
    ctx.fillStyle = '#f3e2c2'; roundRect(ctx, -14, -2, 28, 13, 3); ctx.fill();
    ctx.fillStyle = '#ff8fab'; roundRect(ctx, -14, -9, 28, 9, 4); ctx.fill();
    ctx.fillStyle = '#d94f3d'; ctx.beginPath(); ctx.arc(0, -12, 4.4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

// Vehicle gauge: stag gallop / skiff sail speed with stamina, labelled.
export function drawVehicleGauge(ctx, state) {
  const p = state.player;
  const x = 966, y = 528, w = 300, h = 86;
  panel(ctx, x, y, w, h, 0.92);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = '900 15px system-ui';
  ctx.fillText(p.mounted ? 'EMBER STAG' : 'MIRA’S SKIFF', x + 16, y + 26);
  const kmh = p.mounted ? 43 : 30;
  ctx.fillStyle = '#fff'; ctx.font = '900 26px system-ui'; ctx.textAlign = 'right';
  ctx.fillText(`${kmh} km/h`, x + w - 16, y + 30);
  ctx.textAlign = 'left'; ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 12px system-ui';
  ctx.fillText(p.mounted ? 'R dismount · stamina drains slowly' : 'B dock · wind fills the sail', x + 16, y + 50);
  ctx.fillStyle = '#26324a'; roundRect(ctx, x + 16, y + 60, w - 32, 13, 6); ctx.fill();
  ctx.fillStyle = '#ffb703'; roundRect(ctx, x + 16, y + 60, (w - 32) * Math.max(0.06, p.stamina / p.maxStamina), 13, 6); ctx.fill();
}

function drawControlsHint(ctx, state) {
  panel(ctx, 14, 720 - 92, 292, 80, 0.82);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('CONTROLS', 26, 720 - 72);
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12.5px system-ui';
  ctx.fillText('WASD move · SHIFT sprint · SPACE sword', 26, 720 - 52);
  ctx.fillText('E talk/light · F fish · R stag · B skiff', 26, 720 - 34);
  ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui';
  ctx.fillText('M map · Q quests · T trade · 1-5 shrine travel', 26, 720 - 18);
}

function drawToast(ctx, state) {
  ctx.font = '900 19px system-ui';
  const w = Math.min(980, ctx.measureText(state.toast).width + 56);
  const x = 640 - w / 2, y = 92;
  panel(ctx, x, y, w, 46, 0.95);
  ctx.fillStyle = '#ffe45e'; ctx.textAlign = 'center';
  ctx.fillText(state.toast, 640, y + 30);
}

export function drawNpcDialogue(ctx, state, npc) {
  const x = 330, y = 408, w = 620, h = 202;
  panel(ctx, x, y, w, h, 0.95);
  // portrait medallion
  ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(x + 52, y + 56, 38, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.font = '42px serif'; ctx.textAlign = 'center';
  ctx.fillText(npc.id === 'mira' ? '⛵' : npc.id === 'bram' ? '⚒' : npc.id === 'wren' ? '🎣' : npc.id === 'sora' ? '🏮' : '🧭', x + 52, y + 70);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui';
  ctx.fillText(npc.name, x + 104, y + 36);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 12px system-ui';
  ctx.fillText(npc.role, x + 104, y + 56);
  // mood badge
  ctx.font = '900 12px system-ui';
  const mood = `MOOD: ${npc.mood}`;
  const mw = ctx.measureText(mood).width + 22;
  ctx.fillStyle = npc.mood.includes('Trusted') ? '#1f7a48' : npc.mood === 'Hurt' ? '#9d2c2c' : '#7a5a12';
  roundRect(ctx, x + w - mw - 14, y + 16, mw, 26, 13); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(mood, x + w - mw / 2 - 14, y + 34);
  // memory badge — the hero system, impossible to miss, wraps to two lines
  ctx.textAlign = 'left';
  const badge = memoryBadge(npc);
  ctx.font = '900 13px system-ui';
  const badgeLines = wrapLines(ctx, badge, w - 140, 2);
  const bh = badgeLines.length > 1 ? 44 : 27;
  ctx.fillStyle = 'rgba(255,209,102,.18)'; roundRect(ctx, x + 104, y + 64, w - 118, bh, 9); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  badgeLines.forEach((line, i) => ctx.fillText(line, x + 116, y + 82 + i * 18));
  ctx.fillStyle = '#ff8fab'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(heartsText(npc), x + 52, y + 112);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px system-ui';
  ctx.fillText(`${relationshipScore(npc)} deed-points`, x + 52, y + 130);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1f5f9'; ctx.font = 'italic 600 16px system-ui';
  wrapText(ctx, dialogueFor(npc, state.questIndex), x + 104, y + 64 + bh + 26, w - 128, 21, 2);
  const perks = unlockedPerks(npc);
  if (perks.length) {
    ctx.fillStyle = '#8ff0b3'; ctx.font = '900 13px system-ui';
    ctx.fillText(`✓ PERK OPEN: ${perks[0]}`, x + 104, y + h - 28);
  }
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11.5px system-ui';
  ctx.fillText('E talk / give quest item · T trade · N memory board', x + 104, y + h - 10);
}

function wrapLines(ctx, text, maxW, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      lines.push(line.trim()); line = '';
      if (lines.length >= maxLines) return lines;
    }
    line += word + ' ';
  }
  if (line.trim() && lines.length < maxLines) lines.push(line.trim());
  return lines;
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = '';
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}

// The coast remembers you: every named person's hearts, tier and deed count.
export function drawMemoryBoard(ctx, state) {
  const x = 966, y = 200, w = 300, h = 252;
  panel(ctx, x, y, w, h, 0.96);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ff8fab'; ctx.font = '900 16px system-ui';
  ctx.fillText('♥ THE COAST REMEMBERS YOU', x + 16, y + 30);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px system-ui';
  ctx.fillText('deeds → hearts → mood → prices & perks', x + 16, y + 50);
  state.npcs.forEach((npc, i) => {
    const yy = y + 82 + i * 32;
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(x + 24, yy - 5, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 14px system-ui';
    ctx.fillText(npc.name.split(' ')[0], x + 42, yy);
    ctx.fillStyle = '#ff8fab'; ctx.font = '13px system-ui';
    ctx.fillText(heartsText(npc), x + 104, yy);
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(`${npc.mood} · ${npc.memory.length} deeds`, x + w - 14, yy);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#94a3b8'; ctx.font = 'italic bold 11.5px system-ui';
  ctx.fillText('Big deeds spread as gossip to everyone.', x + 16, y + h - 14);
}

function drawBigMap(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,20,.62)'; ctx.fillRect(0, 0, 1280, 720);
  const x = 36, y = 96, w = 830, h = 528;
  panel(ctx, x, y, w, h, 0.97);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 24px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('THE SUNKEN LANTERN COAST — world map', x + 24, y + 40);
  ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 13.5px system-ui';
  ctx.fillText(`Route: Harbor → Pinegate → Sunken Crown → Glass Oasis → Mistmarsh · ★ ${state.player.shards}/12 shards · ${state.shrinesLit.length}/5 shrines lit`, x + 24, y + 66);
  const mx = x + 26, my = y + 84, mw = w - 52, mh = h - 196;
  const sx = (wx) => mx + wx / WORLD.width * mw;
  const sy = (wy) => my + wy / WORLD.height * mh;
  for (const b of BIOMES) {
    ctx.fillStyle = b.ground;
    ctx.beginPath(); ctx.ellipse(sx(b.x + b.w / 2), sy(b.y + b.h / 2), b.w / WORLD.width * mw / 2, b.h / WORLD.height * mh / 2, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(b.name, sx(b.x + b.w / 2), sy(b.y + b.h / 2) - 38);
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = 'bold 11px system-ui';
    ctx.fillText(BIOME_NOTES[b.id] || '', sx(b.x + b.w / 2), sy(b.y + b.h / 2) - 22);
  }
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
  ctx.beginPath();
  LANTERN_ROAD.forEach(([wx, wy], i) => { i ? ctx.lineTo(sx(wx), sy(wy)) : ctx.moveTo(sx(wx), sy(wy)); });
  ctx.stroke(); ctx.setLineDash([]);
  for (const l of LANDMARKS) {
    const lx = l.id === 'dunearch' ? sx(l.x) - 34 : sx(l.x);
    ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.fillText(l.icon, lx, sy(l.y));
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12.5px system-ui';
    ctx.fillText(l.name, lx, sy(l.y) + 20);
  }
  for (const s of state.shrines) {
    ctx.font = '20px serif'; ctx.fillText(state.shrinesLit.includes(s.id) ? '🏮' : '🕯', sx(s.x), sy(s.y));
  }
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.arc(px, py, 10, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 13px system-ui'; ctx.fillText('YOU', px, py - 16);
  // legend, fast-travel chips with distance + bearing, collectible ledger
  const ledger = collectibleLedger(state);
  ctx.textAlign = 'left'; ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 12.5px system-ui';
  ctx.fillText('LEGEND — dashed gold: lantern road · 🏮 lit shrine · 🕯 unlit · ★ sun shard · ! quest · ● person', x + 24, y + h - 78);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 12.5px system-ui';
  ctx.fillText('FAST TRAVEL', x + 24, y + h - 50);
  fastTravelMenuEntries(state.player, state.shrinesLit).forEach((entry, i) => {
    const cx = x + 118 + i * 140;
    ctx.fillStyle = entry.lit ? 'rgba(255,209,102,.22)' : 'rgba(255,255,255,.07)';
    roundRect(ctx, cx, y + h - 66, 132, 24, 8); ctx.fill();
    ctx.strokeStyle = entry.lit ? '#ffd166' : '#475569'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = entry.lit ? '#ffe9a8' : '#94a3b8'; ctx.font = '900 11.5px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`${entry.key} ${entry.name} ${entry.bearing} · ${entry.metres} m`, cx + 66, y + h - 50);
  });
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe45e'; ctx.font = '900 13px system-ui';
  ctx.fillText(`COLLECTIBLES ★ Sun shards ${ledger.shards}/12 · 🏮 Shrines ${ledger.shrines}/5 · Harbor lanterns ${ledger.lanterns}/3 · coast ${ledger.coastLit}% lit`, x + 24, y + h - 24);
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11.5px system-ui'; ctx.textAlign = 'right';
  ctx.fillText(`lantern road ${totalRouteMetres()} m · M close`, x + w - 20, y + h - 24);
  const remembered = state.npcs.filter((n) => n.memory.length);
  if (remembered.length) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#ff8fab'; ctx.font = '900 12.5px system-ui';
    const line = remembered.map((n) => `${n.name.split(' ')[0]} ${heartsText(n)} ${n.mood}`).join(' · ');
    ctx.fillText(`♥ REMEMBERED BY: ${line}`, x + 24, y + h - 102);
  }
}

function drawQuestLog(ctx, state) {
  const x = 882, y = 200, w = 372, h = 330;
  panel(ctx, x, y, w, h, 0.96);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 20px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('📜 QUEST LOG', x + 20, y + 36);
  QUESTS.forEach((q, i) => {
    const yy = y + 72 + i * 52;
    const done = i < state.questIndex, active = i === state.questIndex;
    ctx.fillStyle = done ? '#57d977' : active ? '#ffd166' : '#64748b';
    ctx.font = '900 15px system-ui';
    ctx.fillText(`${done ? '✓' : active ? '▶' : '○'} ${q.title}`, x + 20, yy);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '12.5px system-ui';
    ctx.fillText(active ? `${q.detail.split(' (')[0]} (${Math.min(state.questProgress, q.target)}/${q.target})` : q.reward, x + 42, yy + 19);
  });
}

function drawTradePanel(ctx, state, npc) {
  const x = 28, y = 200, w = 360, h = 300;
  panel(ctx, x, y, w, h, 0.96);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`TRADE — ${npc.name.split(' ')[0]} ${heartsText(npc)}`, x + 18, y + 34);
  ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 12.5px system-ui';
  ctx.fillText(`Mood ${npc.mood} · ${priceReason(npc, 'fish')}`, x + 18, y + 56);
  const rows = [['fish', '🐟 Silverfin'], ['ore', '⛏ Crown Ore'], ['herb', '🌿 Ember Herb'], ['wood', '🪵 Pinewood']];
  rows.forEach(([key, name], i) => {
    const yy = y + 92 + i * 42;
    ctx.fillStyle = 'rgba(255,255,255,.07)'; roundRect(ctx, x + 14, yy - 24, w - 28, 36, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui'; ctx.fillText(name, x + 26, yy);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffe45e'; ctx.font = '900 15px system-ui';
    ctx.fillText(`sell ${tradePrice(npc, key)} 🪙 · have ×${state.player.inventory[key] || 0}`, x + w - 26, yy);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 12px system-ui';
  ctx.fillText('Press T again to sell 1 of your best item', x + 18, y + h - 16);
  // crafting strip under trade, one recipe per line so nothing clips
  ctx.fillStyle = '#ffd166'; ctx.font = '900 12.5px system-ui';
  RECIPES.forEach((r, i) => {
    ctx.fillText(`CRAFT ${r.name}: ${canCraft(state.player.inventory, r) ? 'ready — press C' : 'needs ingredients'}`, x + 18, y + h - 64 + i * 17);
  });
}
