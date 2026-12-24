// v4 merged HUD: variant B4 NPC-memory hero panel + variant C4 systems
// sharpening (gauge value pills + quarter ticks, quest reward pill,
// rarity pips/stripes, craft have/need, ride pills). NPC memory is the hero. Talking to a named person opens
// a tall left-hand memory panel — big mood pill, big hearts with progress
// to the next tier, their actual speech, and deed→consequence cards at
// reading size — while map / quest / inventory / health / stamina keep
// their labelled edge panels and the cast owns the centre frame.
// Professional game HUD (variant C redesign): one slim top bar carries
// health / stamina / level / day-night + weather / coin / shards, a round
// terrain minimap with compass sits top-right over a quest tracker
// (objective + distance + bearing + reward), the inventory hotbar is a
// polished rarity-glow strip along the bottom, and NPC memory is always
// labelled (chip, or the full board). The centre of the frame belongs to
// the world and its characters — no panel is allowed to sit there.
// Every shot still names map / quest / inventory / NPC memory / health /
// stamina; HUD_RECTS is exported so tests can prove panels never overlap.
import {
  BIOME_NOTES, LANDMARKS, LANTERN_ROAD, SHRINES, WORLD, BIOMES,
  collectibleLedger, compassBearingLabel, fastTravelMenuEntries,
  routeDistanceMetres, totalRouteMetres,
} from './world-map-biomes-landmarks.js';
import {
  DEED_WEIGHTS, DISCOVERY_XP, ITEM_RARITY, QUESTS, RECIPES, canCraft, craftNeedsText, deedCard,
  dialogueFor, discoveryInfo, gossipLine, heartsText, memoryBadge, priceReason,
  relationshipProgress, relationshipScore, reputationInfo, shortName, tradePrice, unlockedPerks,
} from './npc-memory-quest-chain.js';
import { roundRect } from './render-painted-world.js';

// Fixed panel geometry (1280x720). The NPC-memory hero panel owns the
// left column, map/quest/board the right column, inventory the bottom
// centre — the centre band x 420..990, y 100..620 stays panel-free so
// Mira, the player and the stag are never covered. Trade prices live
// inside the hero panel (memory sets the price), not in a rival panel.
export const HUD_RECTS = {
  topBar: { x: 0, y: 0, w: 1280, h: 48 },
  // C5: compass ribbon in the sky margin under the top bar, toast below
  // it — both clear of the dialogue panel (ends x408), the minimap
  // (starts x1072) and every character label (y>=118).
  compass: { x: 424, y: 50, w: 572, h: 28 },
  toast: { x: 420, y: 82, w: 560, h: 28 },
  minimap: { x: 1072, y: 58, w: 184, h: 184 },
  mapLabel: { x: 1072, y: 246, w: 184, h: 24 },
  questTracker: { x: 1004, y: 274, w: 260, h: 104 },
  memoryBoard: { x: 1004, y: 382, w: 260, h: 186 },
  questLog: { x: 1004, y: 382, w: 260, h: 186 },
  dialogue: { x: 16, y: 64, w: 392, h: 560 },
  controls: { x: 16, y: 664, w: 356, h: 44 },
  hotbar: { x: 412, y: 628, w: 512, h: 80 },
  mountGauge: { x: 1004, y: 572, w: 260, h: 58 },
  // C5: reputation/faction + discovery panel in the dead space under the
  // travel gauge; bottom banner (discovery toast / elite bar) in the
  // water margin above the hotbar, clear of dialogue and right column.
  reputation: { x: 1004, y: 634, w: 260, h: 74 },
  memoryChip: { x: 1004, y: 634, w: 260, h: 74 },
  bottomBanner: { x: 424, y: 586, w: 392, h: 36 },
  bigMap: { x: 20, y: 100, w: 1240, h: 522 },
};

const INK = 'rgba(8,14,24,.88)';
const GOLD = '#ffd166';

// v7 BOLD: columns slimmed by transform so the world/whale own the centre.
// Dialogue renders at 86% (ends x~353), right column at 93% (starts x~1022);
// every label stays, text still >=10px effective. Exported for tests.
export const HUD_SCALE = { dialogue: 0.86, right: 0.93 };
function scaled(ctx, anchorX, anchorY, scale, draw) {
  ctx.save();
  ctx.translate(anchorX, anchorY); ctx.scale(scale, scale);
  ctx.translate(-anchorX, -anchorY);
  draw();
  ctx.restore();
}

function panel(ctx, r, alpha = 0.78, radius = 14) { // v7: lighter glass, world shows through
  ctx.fillStyle = `rgba(8,14,24,${alpha})`;
  roundRect(ctx, r.x, r.y, r.w, r.h, radius); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1;
  roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, radius - 3); ctx.stroke();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

// Gauge state, exported for tests: fraction, quarter segments and a
// critical/low/ok tier so a draining bar changes read, not just length.
export function vitalBarInfo(value, max) {
  const frac = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  return {
    frac, pct: Math.round(frac * 100),
    segments: Math.round(frac * 4),
    tier: frac <= 0.25 ? 'critical' : frac <= 0.5 ? 'low' : 'ok',
  };
}

// Sleek labelled bar: name inside left, quarter ticks, and the value in
// its own dark pill at the right so digits never fight the fill colour.
function sleekBar(ctx, x, y, w, h, label, value, max, c0, c1) {
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  const frac = Math.max(0, Math.min(1, value / max));
  if (frac > 0.01) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g;
    roundRect(ctx, x + 1.5, y + 1.5, Math.max(h - 3, (w - 3) * frac), h - 3, (h - 3) / 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    roundRect(ctx, x + 4, y + 2.5, Math.max(6, (w - 8) * frac), (h - 3) / 2.6, 4); ctx.fill();
  }
  // quarter ticks: read 25/50/75% at a glance
  ctx.strokeStyle = 'rgba(8,14,24,.55)'; ctx.lineWidth = 1.6;
  for (const q of [0.25, 0.5, 0.75]) {
    ctx.beginPath(); ctx.moveTo(x + w * q, y + 2); ctx.lineTo(x + w * q, y + h - 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  const info = vitalBarInfo(value, max);
  ctx.font = '900 11px system-ui'; ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(5,10,18,.8)'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
  ctx.strokeText(label, x + 9, y + h / 2 + 4);
  ctx.fillStyle = '#fff'; ctx.fillText(label, x + 9, y + h / 2 + 4);
  // value pill (red when critical) — digits sit on ink, never on the fill
  const val = `${Math.round(value)}/${max}`;
  ctx.font = '900 11.5px system-ui';
  const vw = ctx.measureText(val).width + 14;
  ctx.fillStyle = info.tier === 'critical' ? 'rgba(157,44,44,.95)' : 'rgba(8,14,24,.82)';
  roundRect(ctx, x + w - vw - 3, y + 2, vw, h - 4, (h - 4) / 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(val, x + w - vw / 2 - 3, y + h / 2 + 4);
}

export function drawHud(ctx, state) {
  if (!state.showMap) drawQuestBeacon(ctx, state); // world overlay, under panels
  if (state.showMap) drawBigMap(ctx, state);
  drawTopBar(ctx, state);
  if (!state.showMap) drawCompassRibbon(ctx, state);
  if (state.toast && state.toastTimer > 0) drawToast(ctx, state);
  drawInventoryHotbar(ctx, state);
  if (state.showMap) return; // big map carries quest log + memory + legend
  drawMinimap(ctx, state);
  const right = (rect, draw) => scaled(ctx, 1264, rect.y, HUD_SCALE.right, draw);
  right(HUD_RECTS.questTracker, () => drawQuestTracker(ctx, state));
  if (state.showMemoryBoard) right(HUD_RECTS.memoryBoard, () => drawMemoryBoard(ctx, state));
  else if (state.showQuests) right(HUD_RECTS.questLog, () => drawQuestLog(ctx, state));
  right(HUD_RECTS.mountGauge, () => drawVehicleGauge(ctx, state)); // stag + skiff labelled
  right(HUD_RECTS.reputation, () => drawReputationPanel(ctx, state)); // factions + discovery
  drawBottomBanner(ctx, state); // elite health bar, else discovery toast
  if (state.nearNpc) scaled(ctx, 16, 64, HUD_SCALE.dialogue,
    () => drawNpcDialogue(ctx, state, state.nearNpc)); // hero panel; trade inside
  else if (!state.showTrade) drawControlsHint(ctx, state);
}

// --- Slim top bar: identity, vitals, day/night + weather, purse, mode ---
function drawTopBar(ctx, state) {
  const p = state.player;
  const g = ctx.createLinearGradient(0, 0, 0, 48);
  g.addColorStop(0, 'rgba(10,18,30,.94)'); g.addColorStop(1, 'rgba(10,18,30,.78)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 48);
  ctx.fillStyle = 'rgba(255,209,102,.75)'; ctx.fillRect(0, 47, 1280, 1.6);
  text(ctx, '🏮 EMBERVALE', 14, 31, '900 17px system-ui', GOLD);
  // level medallion + XP
  ctx.fillStyle = '#173f5f'; ctx.beginPath(); ctx.arc(172, 24, 17, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${p.level}`, 172, 30, '900 16px system-ui', '#fff', 'center');
  text(ctx, 'Lv', 172, 14, '900 8.5px system-ui', '#9be7ff', 'center');
  text(ctx, `XP ${p.xp}/100`, 194, 20, '900 10px system-ui', '#cdb4ff');
  ctx.fillStyle = 'rgba(255,255,255,.16)'; roundRect(ctx, 194, 26, 46, 6, 3); ctx.fill();
  ctx.fillStyle = '#cdb4ff'; roundRect(ctx, 194, 26, 46 * Math.min(1, p.xp / 100), 6, 3); ctx.fill();
  // health + stamina, sleek and always labelled
  sleekBar(ctx, 252, 6, 216, 17, '❤ HEALTH', p.hp, p.maxHp, '#e63946', '#ff8fab');
  sleekBar(ctx, 252, 26, 216, 16, '⚡ STAMINA', p.stamina, p.maxStamina, '#2a9d5c', '#8ff0b3');
  // place + day/night dial + weather
  text(ctx, state.currentBiome || 'Lantern Harbor', 484, 21, '900 14.5px system-ui', '#fff');
  drawDayDial(ctx, 500, 38, state.dayTime);
  // day-night phase + weather + what it does, shrunk to fit before the purse
  const skyLine = `${state.clockLabel} · ${state.weatherLabel}${state.weatherEffect ? ' · ' + state.weatherEffect : ''}`;
  let skySize = 12;
  ctx.font = `900 ${skySize}px system-ui`;
  while (ctx.measureText(skyLine).width > 272 && skySize > 10) {
    skySize -= 0.5; ctx.font = `900 ${skySize}px system-ui`;
  }
  text(ctx, skyLine, 520, 42, `900 ${skySize}px system-ui`, '#ffe9a8');
  // purse
  text(ctx, `● ${p.coins} coin`, 806, 30, '900 15px system-ui', '#ffe45e');
  text(ctx, `★ ${p.shards}/12 shards`, 896, 30, '900 15px system-ui', '#ffe45e');
  // travel mode pill
  const mode = p.mounted ? '🦌 RIDING STAG' : p.sailing ? '⛵ SAILING SKIFF' : '🥾 ON FOOT';
  ctx.font = '900 12px system-ui';
  const mw = ctx.measureText(mode).width + 24;
  ctx.fillStyle = p.mounted ? 'rgba(255,183,3,.22)' : p.sailing ? 'rgba(127,231,220,.20)' : 'rgba(255,255,255,.10)';
  roundRect(ctx, 1264 - mw, 12, mw, 24, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, mode, 1264 - mw / 2, 28, '900 12px system-ui', '#fff', 'center');
}

// Sun/moon arc: dot travels the arc as the day turns.
function drawDayDial(ctx, cx, cy, dayTime) {
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 13, Math.PI, 0); ctx.stroke();
  const a = Math.PI + Math.min(1, Math.max(0, dayTime)) * Math.PI;
  const sx = cx + Math.cos(a) * 13, sy = cy + Math.sin(a) * 13;
  const night = dayTime > 0.82 || dayTime < 0.06;
  ctx.fillStyle = night ? '#e2e8f0' : '#ffd166';
  ctx.beginPath(); ctx.arc(sx, sy, 4.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
}

function drawToast(ctx, state) {
  // Toast sits under the compass ribbon in world shots (y82, clear of
  // character labels at y>=118); on the big map it keeps the y56 slot
  // above the map sheet. Type shrinks before it touches either panel.
  const cx = state.showMap ? 640 : 700, maxW = state.showMap ? 760 : 560;
  const y = state.showMap ? 56 : HUD_RECTS.toast.y, h = state.showMap ? 34 : HUD_RECTS.toast.h;
  let size = 15;
  ctx.font = `900 ${size}px system-ui`;
  while (ctx.measureText(state.toast).width + 44 > maxW && size > 11) {
    size -= 0.5; ctx.font = `900 ${size}px system-ui`;
  }
  const w = Math.min(maxW, ctx.measureText(state.toast).width + 44);
  const r = { x: cx - w / 2, y, w, h };
  panel(ctx, r, 0.92, h / 2);
  text(ctx, state.toast, cx, y + h / 2 + size * 0.36, `900 ${size}px system-ui`, '#ffe45e', 'center');
}


// --- C5 systems depth -------------------------------------------------
// Compass ribbon: heading-centred bearing strip. Markers are the quest
// objective, the nearest landmark and the nearest lit shrine (fast
// travel), each with its distance; cardinals ride behind them. Marker
// x positions are de-overlapped in compassMarkersInfo so pills never
// collide however the bearings cluster.
const wrapDeg = (d) => ((d + 540) % 360) - 180;
const bearingDeg = (from, to) => (Math.atan2(to.x - from.x, -(to.y - from.y)) * 180 / Math.PI + 360) % 360;

export function compassMarkersInfo(state) {
  const r = HUD_RECTS.compass, p = state.player;
  const heading = p.facing > 0 ? 90 : 270; // E / W, the way the sprite faces
  const toX = (rel) => r.x + r.w / 2 + (rel / 180) * (r.w / 2 - 34);
  const cardinals = [['N', 0], ['E', 90], ['S', 180], ['W', 270]]
    .map(([ch, deg]) => ({ ch, rel: wrapDeg(deg - heading) }))
    .filter((c) => Math.abs(c.rel) <= 165)
    .map((c) => ({ ...c, x: toX(c.rel) }));
  const nearest = (list) => [...list].sort((a, b) =>
    Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  const raw = [];
  const target = questTarget(state);
  if (target) raw.push({ kind: 'quest', icon: '◆', name: 'Quest objective', at: target });
  const landmark = nearest(LANDMARKS);
  if (landmark) raw.push({ kind: 'landmark', icon: landmark.icon, name: landmark.name, at: landmark });
  const litShrines = SHRINES.filter((sh) => (state.shrinesLit || []).includes(sh.id));
  const shrine = nearest(litShrines.length ? litShrines : SHRINES);
  if (shrine) raw.push({ kind: 'shrine', icon: '🏮', name: `${shrine.name} fast travel`, at: shrine });
  const markers = raw.map((m) => {
    const rel = wrapDeg(bearingDeg(p, m.at) - heading);
    return {
      kind: m.kind, icon: m.icon, name: m.name, rel,
      metres: routeDistanceMetres(p, m.at),
      bearing: compassBearingLabel(p, m.at),
      behind: Math.abs(rel) > 150,
      x: toX(rel),
    };
  }).sort((a, b) => a.x - b.x);
  // de-overlap pills (58px pitch), then pull back inside the ribbon
  for (let i = 1; i < markers.length; i++) {
    if (markers[i].x < markers[i - 1].x + 58) markers[i].x = markers[i - 1].x + 58;
  }
  for (let i = markers.length - 1; i >= 0; i--) {
    const maxX = r.x + r.w - 34 - (markers.length - 1 - i) * 58;
    if (markers[i].x > maxX) markers[i].x = maxX;
    if (markers[i].x < r.x + 34) markers[i].x = r.x + 34;
  }
  return { heading, headingLabel: heading === 90 ? 'E' : 'W', cardinals, markers };
}

function drawCompassRibbon(ctx, state) {
  const r = HUD_RECTS.compass, info = compassMarkersInfo(state);
  panel(ctx, r, 0.88, 14);
  text(ctx, '🧭', r.x + 17, r.y + 19, '13px serif', '#fff', 'center');
  // bearing ticks every 30 degrees of relative bearing
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2;
  for (let rel = -150; rel <= 150; rel += 30) {
    const x = r.x + r.w / 2 + (rel / 180) * (r.w / 2 - 34);
    ctx.beginPath(); ctx.moveTo(x, r.y + r.h - 6); ctx.lineTo(x, r.y + r.h - 2); ctx.stroke();
  }
  for (const c of info.cardinals) {
    text(ctx, c.ch, c.x, r.y + 19, '900 12px system-ui',
      c.ch === 'N' ? '#ff5d5d' : 'rgba(255,255,255,.75)', 'center');
  }
  // heading caret at ribbon centre
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2 - 6, r.y + 1); ctx.lineTo(r.x + r.w / 2 + 6, r.y + 1);
  ctx.lineTo(r.x + r.w / 2, r.y + 8); ctx.closePath(); ctx.fill();
  for (const m of info.markers) {
    const label = `${m.behind ? (m.rel < 0 ? '◀' : '▶') : ''}${m.icon} ${m.metres}m`;
    ctx.fillStyle = m.kind === 'quest' ? 'rgba(157,44,92,.95)' : 'rgba(8,14,24,.92)';
    roundRect(ctx, m.x - 27, r.y + 4, 54, 20, 10); ctx.fill();
    ctx.strokeStyle = m.kind === 'quest' ? '#ff8fab' : 'rgba(255,209,102,.7)';
    ctx.lineWidth = 1.3; ctx.stroke();
    text(ctx, label, m.x, r.y + 18, '900 10.5px system-ui',
      m.kind === 'quest' ? '#fff' : '#ffe9a8', 'center');
  }
}

// Quest beacon: a pulsing diamond over the objective in the world, with
// distance + bearing. Off-screen targets clamp to the centre band edge
// with a direction arrow, so the diamond never hides under a panel.
export function questBeaconInfo(state) {
  const target = questTarget(state);
  if (!target) return null;
  const p = state.player;
  const camX = Math.max(0, Math.min(WORLD.width - 1280, p.x - 640));
  const camY = Math.max(0, Math.min(WORLD.height - 720, p.y - 380));
  const tx = target.x - camX, ty = target.y - camY;
  const onScreen = tx >= 424 && tx <= 996 && ty >= 130 && ty <= 620;
  const diamondX = onScreen
    ? Math.max(452, Math.min(968, tx + (tx < 800 ? 64 : -64)))
    : Math.max(452, Math.min(968, tx));
  const diamondY = onScreen
    ? Math.max(150, Math.min(540, ty - 150))
    : Math.max(170, Math.min(520, ty - 60));
  return {
    target, tx, ty, onScreen, diamondX, diamondY,
    metres: routeDistanceMetres(p, target),
    bearing: compassBearingLabel(p, target),
    arrow: onScreen ? '' : ty < 130 ? '▲' : ty > 620 ? '▼' : tx < 424 ? '◀' : '▶',
  };
}

function drawQuestBeacon(ctx, state) {
  const info = questBeaconInfo(state);
  if (!info) return;
  const { diamondX: x, diamondY: y } = info;
  if (info.onScreen) { // faint beam from diamond down to the objective
    ctx.strokeStyle = 'rgba(255,93,143,.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(info.tx, info.ty - 46); ctx.stroke();
    ctx.setLineDash([]);
  }
  const pulse = 13 + Math.sin((state.time || 0) * 4) * 2.5;
  ctx.save();
  ctx.shadowColor = '#ff5d8f'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#ff5d8f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y - pulse); ctx.lineTo(x + pulse * 0.72, y);
  ctx.lineTo(x, y + pulse); ctx.lineTo(x - pulse * 0.72, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, '!', x, y + 5, '900 13px system-ui', '#fff', 'center');
  const label = `${info.arrow ? info.arrow + ' ' : ''}◆ ${info.metres} m ${info.bearing}`;
  ctx.font = '900 11.5px system-ui';
  const w = ctx.measureText(label).width + 20;
  const px = Math.max(424, Math.min(996 - w, x + 20));
  ctx.fillStyle = 'rgba(157,44,92,.94)';
  roundRect(ctx, px, y - 11, w, 22, 11); ctx.fill();
  ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, label, px + w / 2, y + 4, '900 11.5px system-ui', '#fff', 'center');
}

// Elite bar data: staged/nearby elite enemy, exported for tests.
export function eliteBarInfo(state) {
  const e = state.elite || (state.enemies || []).find((en) => en.elite && en.alive);
  if (!e || e.hp <= 0) return null;
  return {
    name: e.name, level: e.level || 5, hp: e.hp, maxHp: e.maxHp,
    frac: Math.max(0, Math.min(1, e.hp / e.maxHp)),
    weak: e.weak || 'lantern oil',
    text: `☠ ELITE · ${e.name} Lv${e.level || 5}`,
  };
}

function drawBottomBanner(ctx, state) {
  const r = HUD_RECTS.bottomBanner, elite = eliteBarInfo(state);
  if (elite) {
    panel(ctx, r, 0.94, 12);
    ctx.strokeStyle = 'rgba(255,93,93,.8)'; ctx.lineWidth = 1.8;
    roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 11); ctx.stroke();
    text(ctx, elite.text, r.x + 14, r.y + 16, '900 12.5px system-ui', '#ffb3b3');
    text(ctx, `weak: ${elite.weak}`, r.x + r.w - 14, r.y + 16,
      '900 11px system-ui', '#fff', 'right');
    sleekBar(ctx, r.x + 14, r.y + 21, r.w - 28, 11, 'ELITE HP', elite.hp, elite.maxHp, '#9d2c2c', '#ff5d5d');
    return;
  }
  if (!state.discovery) return;
  panel(ctx, r, 0.94, 12);
  ctx.strokeStyle = 'rgba(255,209,102,.9)'; ctx.lineWidth = 1.8;
  roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 11); ctx.stroke();
  text(ctx, '✦ NEW LANDMARK DISCOVERED', r.x + r.w / 2, r.y + 15,
    '900 10.5px system-ui', '#9be7ff', 'center');
  const line = `${state.discovery.name}  +${state.discovery.xp || DISCOVERY_XP} XP`;
  let size = 15;
  ctx.font = `900 ${size}px system-ui`;
  while (ctx.measureText(line).width > r.w - 32 && size > 11) {
    size -= 0.5; ctx.font = `900 ${size}px system-ui`;
  }
  text(ctx, line, r.x + r.w / 2, r.y + 31, `900 ${size}px system-ui`, '#ffe45e', 'center');
}

// Reputation/faction strip + discovery count under the travel gauge.
// When the memory board is closed this panel also carries the always-on
// NPC-memory label, so memory is named in every frame either way.
function drawReputationPanel(ctx, state) {
  const r = HUD_RECTS.reputation;
  const rep = reputationInfo(state.npcs);
  const disc = discoveryInfo(state.discoveredLandmarks, LANDMARKS.length);
  panel(ctx, r, 0.92, 13);
  text(ctx, '⚑ REPUTATION', r.x + 13, r.y + 18, '900 11px system-ui', GOLD);
  text(ctx, `${rep.tier} · ${rep.total} pts`, r.x + r.w - 13, r.y + 18,
    '900 12px system-ui', '#fff', 'right');
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  roundRect(ctx, r.x + 13, r.y + 24, r.w - 26, 7, 3.5); ctx.fill();
  if (rep.frac > 0.02) {
    const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
    g.addColorStop(0, '#ff8fab'); g.addColorStop(1, GOLD);
    ctx.fillStyle = g;
    roundRect(ctx, r.x + 14, r.y + 25, Math.max(7, (r.w - 28) * rep.frac), 5, 2.5); ctx.fill();
  }
  text(ctx, `✦ DISCOVERED ${disc.count}/${disc.total}`, r.x + 13, r.y + 47, '900 12px system-ui', '#9be7ff');
  text(ctx, `+${DISCOVERY_XP} XP each`, r.x + r.w - 13, r.y + 47,
    '900 10.5px system-ui', '#94a3b8', 'right');
  if (state.showMemoryBoard || state.showQuests) {
    text(ctx, rep.factionText, r.x + 13, r.y + 66, '900 11.5px system-ui', '#cbd5e1');
  } else {
    const best = [...state.npcs].sort((a, b) => relationshipScore(b) - relationshipScore(a))[0];
    const who = best && best.memory.length
      ? `♥ NPC MEMORY ${shortName(best)} ${heartsText(best)} ${best.mood}`
      : '♥ NPC MEMORY — no deeds yet';
    text(ctx, who, r.x + 13, r.y + 66, '900 11.5px system-ui', '#ff8fab');
  }
}

// --- Terrain map painting, shared by minimap and big map ---
// Organic biome regions (jittered polygons, smoothed), a wavy coastline
// over sea, lakes with shores, textured ground, and the lantern road as a
// smooth cased route — never flat ellipse blobs.
const BIOME_SHAPES = {
  harbor: [[180, 1560], [620, 1480], [1040, 1580], [1120, 1980], [880, 2300], [420, 2340], [140, 2100], [110, 1780]],
  pinewood: [[120, 180], [620, 90], [1120, 220], [1220, 760], [980, 1280], [520, 1400], [180, 1180], [80, 620]],
  crown: [[1240, 160], [1760, 90], [2160, 300], [2220, 820], [1860, 1140], [1360, 1060], [1160, 620]],
  dunes: [[2260, 180], [2820, 110], [3280, 340], [3320, 940], [2920, 1280], [2380, 1180], [2180, 640]],
  marsh: [[1760, 1300], [2440, 1220], [3180, 1380], [3340, 1960], [2920, 2320], [2140, 2300], [1680, 1880]],
};
const COAST = [[90, 260], [420, 110], [980, 70], [1620, 60], [2380, 80], [3120, 160], [3340, 520],
  [3300, 1180], [3360, 1820], [3120, 2280], [2380, 2340], [1620, 2300], [1180, 2240],
  [760, 2360], [300, 2320], [90, 1980], [70, 1200], [60, 620]];
const LAKES = [
  { x: 430, y: 760, rx: 260, ry: 170 }, { x: 2720, y: 790, rx: 240, ry: 150 },
  { x: 2380, y: 1900, rx: 380, ry: 190 },
];

function smoothPath(ctx, pts, sx, sy) {
  const n = pts.length;
  const mx = (i) => sx((pts[i][0] + pts[(i + 1) % n][0]) / 2);
  const my = (i) => sy((pts[i][1] + pts[(i + 1) % n][1]) / 2);
  ctx.beginPath();
  ctx.moveTo(mx(n - 1), my(n - 1));
  for (let i = 0; i < n; i++) ctx.quadraticCurveTo(sx(pts[i][0]), sy(pts[i][1]), mx(i), my(i));
  ctx.closePath();
}

function hash(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

export function drawTerrainMap(ctx, state, mx, my, mw, mh, opts = {}) {
  const sx = (wx) => mx + wx / WORLD.width * mw;
  const sy = (wy) => my + wy / WORLD.height * mh;
  const unit = mw / WORLD.width; // px per world unit
  ctx.save();
  if (opts.circle) { ctx.beginPath(); ctx.arc(mx + mw / 2, my + mh / 2, mw / 2, 0, 6.29); ctx.clip(); }
  else { roundRect(ctx, mx, my, mw, mh, 12); ctx.clip(); }
  // sea
  const sea = ctx.createLinearGradient(mx, my, mx, my + mh);
  sea.addColorStop(0, '#1d6f9e'); sea.addColorStop(1, '#123f63');
  ctx.fillStyle = sea; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const wx = hash(i * 3.1) * WORLD.width, wy = 2260 + hash(i * 7.7) * 120;
    ctx.beginPath(); ctx.arc(sx(wx), sy(wy), 9 * unit + 3, 0.15, 2.6); ctx.stroke();
  }
  // landmass with sandy shore
  smoothPath(ctx, COAST, sx, sy);
  ctx.fillStyle = '#e8d9a8'; ctx.fill();
  ctx.save(); ctx.translate(0, -Math.max(2, 26 * unit));
  smoothPath(ctx, COAST, sx, sy); ctx.fillStyle = '#7fae6d'; ctx.fill();
  ctx.restore();
  // biome regions
  for (const b of BIOMES) {
    const g = ctx.createRadialGradient(sx(b.x + b.w / 2), sy(b.y + b.h / 2), 10,
      sx(b.x + b.w / 2), sy(b.y + b.h / 2), b.w * unit * 0.72);
    g.addColorStop(0, b.ground); g.addColorStop(1, b.ground2);
    smoothPath(ctx, BIOME_SHAPES[b.id], sx, sy);
    ctx.fillStyle = g; ctx.globalAlpha = 0.94; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  drawMapTexture(ctx, sx, sy, unit, opts.big);
  // lakes / oasis / marsh pool with pale shores
  for (const l of LAKES) {
    ctx.fillStyle = '#e8d9a8';
    ctx.beginPath(); ctx.ellipse(sx(l.x), sy(l.y), (l.rx + 26) * unit, (l.ry + 26) * unit, 0, 0, 6.29); ctx.fill();
    const g = ctx.createRadialGradient(sx(l.x - l.rx / 3), sy(l.y - l.ry / 3), 4, sx(l.x), sy(l.y), l.rx * unit);
    g.addColorStop(0, '#9be7ff'); g.addColorStop(1, '#1d6f9e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(sx(l.x), sy(l.y), l.rx * unit, l.ry * unit, 0, 0, 6.29); ctx.fill();
  }
  // lantern road: smooth cased route with gold dashes
  const road = () => {
    ctx.beginPath();
    LANTERN_ROAD.forEach(([wx, wy], i) => {
      if (i === 0) ctx.moveTo(sx(wx), sy(wy));
      else {
        const [px, py] = LANTERN_ROAD[i - 1];
        ctx.quadraticCurveTo(sx(px), sy(py), sx((px + wx) / 2), sy((py + wy) / 2));
        if (i === LANTERN_ROAD.length - 1) ctx.lineTo(sx(wx), sy(wy));
      }
    });
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(74,52,30,.9)'; ctx.lineWidth = Math.max(3, 30 * unit); road(); ctx.stroke();
  ctx.strokeStyle = '#e6c98a'; ctx.lineWidth = Math.max(2, 19 * unit); road(); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1.2, 6 * unit);
  ctx.setLineDash([Math.max(3, 26 * unit), Math.max(3, 22 * unit)]); road(); ctx.stroke(); ctx.setLineDash([]);
  // sun shards, people, shrines, landmarks
  for (const s of state.shards) {
    if (s.taken) continue;
    ctx.fillStyle = '#ffe45e';
    star(ctx, sx(s.x), sy(s.y), Math.max(2.6, 17 * unit));
  }
  for (const n of state.npcs) {
    ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(sx(n.x), sy(n.y), Math.max(2.6, 15 * unit), 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(8,14,24,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  for (const sh of state.shrines) {
    const lit = state.shrinesLit.includes(sh.id);
    const r = Math.max(4.5, 30 * unit);
    ctx.fillStyle = lit ? 'rgba(255,209,102,.30)' : 'rgba(148,163,184,.22)';
    ctx.beginPath(); ctx.arc(sx(sh.x), sy(sh.y), r * 1.7, 0, 6.29); ctx.fill();
    ctx.fillStyle = lit ? GOLD : '#94a3b8';
    roundRect(ctx, sx(sh.x) - r * 0.62, sy(sh.y) - r * 0.78, r * 1.24, r * 1.56, r * 0.4); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = lit ? '#ff7b3d' : '#475569';
    ctx.beginPath(); ctx.arc(sx(sh.x), sy(sh.y), r * 0.34, 0, 6.29); ctx.fill();
  }
  for (const l of LANDMARKS) {
    const r = Math.max(6, 44 * unit);
    ctx.fillStyle = 'rgba(8,14,24,.72)';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.font = `${Math.max(9, 52 * unit)}px serif`; ctx.textAlign = 'center';
    ctx.fillText(l.icon, sx(l.x), sy(l.y) + Math.max(3.5, 19 * unit));
  }
  // quest target
  const target = questTarget(state);
  if (target) {
    const pulse = Math.max(7, 52 * unit) + Math.sin(state.time * 4) * 2;
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(sx(target.x), sy(target.y), pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.arc(sx(target.x), sy(target.y), Math.max(6, 34 * unit), 0, 6.29); ctx.fill();
    text(ctx, '!', sx(target.x), sy(target.y) + 4.5, '900 13px system-ui', '#fff', 'center');
  }
  // player arrow with view cone
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.facing > 0 ? Math.PI / 2 : -Math.PI / 2);
  ctx.fillStyle = 'rgba(255,255,255,.20)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, Math.max(20, 190 * unit), -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#173f5f'; ctx.lineWidth = 2;
  const ar = Math.max(7, 52 * unit);
  ctx.beginPath(); ctx.moveTo(0, -ar); ctx.lineTo(ar * 0.68, ar * 0.8); ctx.lineTo(0, ar * 0.34); ctx.lineTo(-ar * 0.68, ar * 0.8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  return { sx, sy };
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

// Deterministic ground texture per biome: pines, dune arcs, marsh reeds,
// crown crags, harbor rooftops — the map reads as terrain, not blobs.
function drawMapTexture(ctx, sx, sy, unit, big) {
  const step = big ? 150 : 210;
  for (let wx = 140; wx < WORLD.width - 80; wx += step) {
    for (let wy = 140; wy < WORLD.height - 80; wy += step) {
      const jx = wx + (hash(wx * 0.37 + wy) - 0.5) * 110;
      const jy = wy + (hash(wx + wy * 0.53) - 0.5) * 110;
      const x = sx(jx), y = sy(jy), s = Math.max(2.2, 46 * unit);
      if (jx < 1250 && jy > 1500) { // harbor rooftops
        if (hash(jx * jy) < 0.45) continue;
        ctx.fillStyle = 'rgba(243,226,194,.85)';
        ctx.fillRect(x - s * 0.5, y - s * 0.34, s, s * 0.68);
        ctx.fillStyle = 'rgba(181,82,60,.9)';
        ctx.beginPath(); ctx.moveTo(x - s * 0.62, y - s * 0.3); ctx.lineTo(x, y - s * 0.78); ctx.lineTo(x + s * 0.62, y - s * 0.3); ctx.closePath(); ctx.fill();
      } else if (jx < 1250 && jy < 1450) { // pinewood pines
        ctx.fillStyle = 'rgba(16,74,44,.9)';
        for (let t = 0; t < 3; t++) {
          const tx = x + (t - 1) * s * 0.85, ty = y + (t % 2) * s * 0.4;
          ctx.beginPath(); ctx.moveTo(tx, ty - s); ctx.lineTo(tx - s * 0.52, ty + s * 0.5); ctx.lineTo(tx + s * 0.52, ty + s * 0.5); ctx.closePath(); ctx.fill();
        }
      } else if (jx >= 1250 && jx < 2250 && jy < 1250) { // crown crags
        ctx.fillStyle = 'rgba(60,44,54,.85)';
        ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.6); ctx.lineTo(x - s * 0.25, y - s * 0.9); ctx.lineTo(x + s * 0.45, y - s * 0.3); ctx.lineTo(x + s, y + s * 0.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,236,220,.8)';
        ctx.beginPath(); ctx.moveTo(x - s * 0.25, y - s * 0.9); ctx.lineTo(x + s * 0.08, y - s * 0.42); ctx.lineTo(x - s * 0.5, y - s * 0.42); ctx.closePath(); ctx.fill();
      } else if (jx >= 2250 && jy < 1300) { // dune arcs
        ctx.strokeStyle = 'rgba(255,240,200,.75)'; ctx.lineWidth = Math.max(1.2, 7 * unit);
        ctx.beginPath(); ctx.arc(x, y + s * 0.7, s * 1.25, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (jy >= 1250) { // marsh reeds
        ctx.strokeStyle = 'rgba(184,241,204,.8)'; ctx.lineWidth = Math.max(1.1, 6 * unit);
        for (let t = -1; t <= 1; t++) {
          ctx.beginPath(); ctx.moveTo(x + t * s * 0.4, y + s * 0.6);
          ctx.quadraticCurveTo(x + t * s * 0.55, y, x + t * s * 0.7, y - s * 0.8); ctx.stroke();
        }
      }
    }
  }
}

// --- Round minimap with compass ring ---
export function drawMinimap(ctx, state) {
  const r = HUD_RECTS.minimap, cx = r.x + r.w / 2, cy = r.y + r.h / 2, rad = r.w / 2;
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.arc(cx, cy + 4, rad + 3, 0, 6.29); ctx.fill();
  drawTerrainMap(ctx, state, r.x, r.y, r.w, r.h, { circle: true });
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, rad - 1.5, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(8,14,24,.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, rad - 5, 0, 6.29); ctx.stroke();
  // compass ticks + letters
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, major = i % 3 === 0;
    ctx.strokeStyle = major ? GOLD : 'rgba(255,255,255,.55)';
    ctx.lineWidth = major ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (rad - 6), cy - Math.cos(a) * (rad - 6));
    ctx.lineTo(cx + Math.sin(a) * (rad - (major ? 15 : 11)), cy - Math.cos(a) * (rad - (major ? 15 : 11)));
    ctx.stroke();
  }
  const letters = [['N', 0, -1, '#ff5d5d'], ['E', 1, 0, '#fff'], ['S', 0, 1, '#fff'], ['W', -1, 0, '#fff']];
  for (const [ch, dx, dy, color] of letters) {
    const lx = cx + dx * (rad - 24), ly = cy + dy * (rad - 24);
    ctx.fillStyle = 'rgba(8,14,24,.78)';
    ctx.beginPath(); ctx.arc(lx, ly, 11.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.7)'; ctx.lineWidth = 1.3; ctx.stroke();
    text(ctx, ch, lx, ly + 5, '900 13.5px system-ui', color, 'center');
  }
  const lr = HUD_RECTS.mapLabel;
  panel(ctx, lr, 0.9, 11);
  text(ctx, '🗺 MAP · Lantern Coast · M', lr.x + lr.w / 2, lr.y + 16.5, '900 12.5px system-ui', GOLD, 'center');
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

// Tracker data, exported for tests: objective, distance, bearing, reward.
export function questTrackerInfo(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return { done: true, title: 'The Coast Is Lit', reward: 'Free roam' };
  const target = questTarget(state);
  return {
    done: false,
    step: `${state.questIndex + 1}/${QUESTS.length}`,
    title: q.title,
    detail: q.detail,
    progress: Math.min(state.questProgress, q.target),
    target: q.target,
    reward: q.reward,
    rewardShort: q.rewardShort,
    coins: q.coins,
    chain: questChainInfo(state),
    metres: target ? routeDistanceMetres(state.player, target) : null,
    bearing: target ? compassBearingLabel(state.player, target) : null,
  };
}

// The whole chain at a glance: done / active / locked, with each reward.
export function questChainInfo(state) {
  return QUESTS.map((q, i) => ({
    n: i + 1,
    id: q.id,
    status: i < state.questIndex ? 'done' : i === state.questIndex ? 'active' : 'locked',
    coins: q.coins,
    rewardShort: q.rewardShort,
    rewardToken: q.rewardToken,
  }));
}

// Distance + reward as one pill line, exported for tests.
export function rewardPillText(info) {
  const dist = info.metres === null || info.metres === undefined ? '' : `◆ ${info.metres} m ${info.bearing} · `;
  return `${dist}🎁 REWARD ${info.rewardShort || info.reward}`;
}

function drawQuestTracker(ctx, state) {
  const r = HUD_RECTS.questTracker, info = questTrackerInfo(state);
  panel(ctx, r, 0.92);
  const short = { lanterns: 'LANTERNS', silverfin: 'FEED', thorns: 'THORNS', tonic: 'TONIC', bell: 'BELL' };
  text(ctx, `📜 QUEST ${info.done ? '' : info.step + ' · '}${info.done ? info.title.toUpperCase() : short[QUESTS[state.questIndex].id]}`,
    r.x + 14, r.y + 22, '900 12.5px system-ui', GOLD);
  // quest-chain pips, big enough to read: 1✓ 2▶ 3○ 4○ 5○
  questChainInfo(state).forEach((step, i) => {
    const cx = r.x + r.w - 76 + i * 16, cy = r.y + 17;
    ctx.fillStyle = step.status === 'done' ? '#57d977' : step.status === 'active' ? GOLD : 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.arc(cx, cy, 7.6, 0, 6.29); ctx.fill();
    if (step.status === 'active') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.stroke(); }
    text(ctx, step.status === 'done' ? '✓' : `${step.n}`, cx, cy + 4,
      '900 10.5px system-ui', step.status === 'locked' ? '#94a3b8' : '#0b1220', 'center');
  });
  if (info.done) {
    text(ctx, 'Free roam: shards, shrines, fishing, trading', r.x + 14, r.y + 46, 'bold 13px system-ui', '#fff');
    ctx.fillStyle = 'rgba(255,209,102,.18)'; roundRect(ctx, r.x + 12, r.y + 58, r.w - 24, 24, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 1.3; ctx.stroke();
    text(ctx, '🎁 REWARD claimed: the coast remembers you', r.x + r.w / 2, r.y + 74, '900 11.5px system-ui', '#ffe9a8', 'center');
    return;
  }
  wrapLines(ctx, info.detail, '600 13px system-ui', r.w - 28, 2)
    .forEach((line, i) => text(ctx, line, r.x + 14, r.y + 41 + i * 15, '600 13px system-ui', '#f1f5f9'));
  // reward pill: distance/bearing and the prize, gold on ink, own row
  ctx.fillStyle = 'rgba(255,209,102,.18)'; roundRect(ctx, r.x + 12, r.y + 64, r.w - 24, 22, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.7)'; ctx.lineWidth = 1.3; ctx.stroke();
  const rewardLine = rewardPillText(info);
  let rewardSize = 11.5;
  ctx.font = `900 ${rewardSize}px system-ui`;
  while (ctx.measureText(rewardLine).width > r.w - 58 && rewardSize > 9) {
    rewardSize -= 0.5; ctx.font = `900 ${rewardSize}px system-ui`;
  }
  text(ctx, rewardLine, r.x + r.w / 2, r.y + 79, `900 ${rewardSize}px system-ui`, '#ffe9a8', 'center');
  // progress segments + count pill
  const segW = (r.w - 72 - (info.target - 1) * 5) / info.target;
  for (let i = 0; i < info.target; i++) {
    ctx.fillStyle = i < info.progress ? '#57d977' : 'rgba(255,255,255,.18)';
    roundRect(ctx, r.x + 14 + i * (segW + 5), r.y + 92, segW, 8, 4); ctx.fill();
  }
  text(ctx, `${info.progress}/${info.target}`, r.x + r.w - 14, r.y + 99.5, '900 13px system-ui', '#8ff0b3', 'right');
}

// --- Inventory hotbar with rarity glows ---
export const HOTBAR = [
  ['fish', 'Silverfin', 'rare', '#38bdf8'], ['herb', 'Herb', 'uncommon', '#57d977'],
  ['ore', 'Ore', 'rare', '#38bdf8'], ['wood', 'Wood', 'common', '#b8c0cc'],
  ['tonic', 'Tonic', 'epic', '#c084fc'], ['lantern-oil', 'Oil', 'legendary', '#ffd166'],
  ['trail-cake', 'Cake', 'uncommon', '#ff8fab'],
];

// Rarity tier 1..5, exported for tests: pips + stripe + text, so rarity
// never depends on colour alone.
export const RARITY_TIER = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };

export const RARITY_COLOR = {
  common: '#b8c0cc', uncommon: '#57d977', rare: '#38bdf8', epic: '#c084fc', legendary: '#ffd166',
};

// Crafting read-out for the hotbar header, exported for tests: the first
// recipe you can make right now, with have/need per ingredient, or what
// is still missing for the tonic.
export function craftLineInfo(inventory) {
  const ready = RECIPES.find((rec) => canCraft(inventory, rec));
  const rec = ready || RECIPES[0];
  const ingredients = Object.entries(rec.needs).map(([key, need]) => ({
    key, need, have: inventory[key] || 0, ok: (inventory[key] || 0) >= need,
  }));
  const cost = ingredients.map((i) => `${i.key} ${i.have}/${i.need}${i.ok ? '✓' : '✗'}`).join(' · ');
  const short = rec.name.replace('Ember ', '').replace('Lantern ', '').replace('Trail ', '');
  return {
    ready: Boolean(ready),
    recipe: rec,
    ingredients,
    missing: ingredients.filter((i) => !i.ok),
    text: ready
      ? `🔨 CRAFT [C] READY: ${short} · ${cost} → ${rec.rarity.toUpperCase()}`
      : `🔨 CRAFT [C] ${short}: ${cost} → ${rec.rarity.toUpperCase()}`,
  };
}

function drawInventoryHotbar(ctx, state) {
  const r = HUD_RECTS.hotbar;
  panel(ctx, r, 0.92, 16);
  text(ctx, '🎒 INVENTORY', r.x + 14, r.y + 18, '900 11.5px system-ui', GOLD);
  const craft = craftLineInfo(state.player.inventory);
  // craft pill: green when ready, grey when an ingredient is missing
  ctx.font = '900 11px system-ui';
  const cw = ctx.measureText(craft.text).width + 20;
  ctx.fillStyle = craft.ready ? 'rgba(87,217,119,.20)' : 'rgba(255,255,255,.08)';
  roundRect(ctx, r.x + r.w - 12 - cw, r.y + 4, cw, 20, 10); ctx.fill();
  ctx.strokeStyle = craft.ready ? '#57d977' : 'rgba(148,163,184,.6)'; ctx.lineWidth = 1.3; ctx.stroke();
  text(ctx, craft.text, r.x + r.w - 12 - cw / 2, r.y + 18, '900 11px system-ui',
    craft.ready ? '#8ff0b3' : '#cbd5e1', 'center');
  const slot = 64, gap = 6, x0 = r.x + (r.w - (HOTBAR.length * slot + (HOTBAR.length - 1) * gap)) / 2, y = r.y + 27;
  HOTBAR.forEach(([key, name, rarity, color], i) => {
    const sx = x0 + i * (slot + gap), count = state.player.inventory[key] || 0;
    ctx.save();
    if (count > 0) { ctx.shadowColor = color; ctx.shadowBlur = rarity === 'legendary' || rarity === 'epic' ? 13 : 7; }
    ctx.fillStyle = count > 0 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.04)';
    roundRect(ctx, sx, y, slot, 53, 10); ctx.fill();
    ctx.strokeStyle = count > 0 ? color : 'rgba(148,163,184,.4)';
    ctx.lineWidth = rarity === 'legendary' ? 2.6 : 2; ctx.stroke();
    ctx.restore();
    // rarity stripe across the slot top + tier pips top-left
    ctx.fillStyle = count > 0 ? color : 'rgba(100,116,139,.7)';
    roundRect(ctx, sx + 8, y + 3, slot - 16, 4, 2); ctx.fill();
    for (let t = 0; t < RARITY_TIER[rarity]; t++) {
      ctx.beginPath(); ctx.arc(sx + 9 + t * 7, y + 14, 2.4, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = count > 0 ? 1 : 0.42;
    drawItemIcon(ctx, key, sx + slot / 2, y + 21);
    ctx.globalAlpha = 1;
    // count badge
    ctx.fillStyle = count > 0 ? color : '#475569';
    ctx.beginPath(); ctx.arc(sx + slot - 10, y + 13, 11, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(8,14,24,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `${count}`, sx + slot - 10, y + 17.5, '900 12.5px system-ui', '#0b1220', 'center');
    text(ctx, name, sx + slot / 2, y + 40, '900 11px system-ui', count > 0 ? '#fff' : '#94a3b8', 'center');
    // rarity named, not just coloured: COMMON..LEGENDARY under every item
    text(ctx, rarity.toUpperCase(), sx + slot / 2, y + 50, '900 8.5px system-ui',
      count > 0 ? color : '#64748b', 'center');
  });
}

// Drawn item icons (no emoji font needed): fish, herb, ore, wood, tonic, cake.
export function drawItemIcon(ctx, key, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(0.82, 0.82);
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

// Mount / skiff travel gauge, always on screen: riding and sailing show
// speed + stamina; on foot it advertises both rides and their keys, so
// the three ways across the coast are never hidden. Speeds mirror
// movePlayer (stag 430, skiff 300 world units/s).
export function vehicleGaugeInfo(state) {
  const p = state.player;
  const skiffUnlocked = Boolean(state.npcs?.[0]?.memory?.includes('gave_fish'));
  const rides = [
    { icon: '🦌', name: 'STAG', key: 'R', speed: '43 km/h', active: Boolean(p.mounted) },
    { icon: '⛵', name: 'SKIFF', key: 'B', speed: skiffUnlocked || p.sailing ? '30 km/h' : 'at pier', active: Boolean(p.sailing) },
  ];
  if (p.mounted) return { mode: 'stag', title: '🦌 EMBER STAG · R', speed: '43 km/h', barLabel: 'STAG · STAMINA', value: p.stamina, max: p.maxStamina, rides };
  if (p.sailing) return { mode: 'skiff', title: '⛵ MIRA’S SKIFF · B', speed: '30 km/h', barLabel: 'SAIL · STAMINA', value: p.stamina, max: p.maxStamina, rides };
  return {
    mode: 'foot',
    title: skiffUnlocked ? '🦌 STAG R 43km/h · ⛵ SKIFF B 30km/h' : '🦌 STAG R 43km/h · ⛵ SKIFF B pier',
    speed: '', barLabel: 'TRAVEL · STAMINA', value: p.stamina, max: p.maxStamina, rides,
  };
}

export function drawVehicleGauge(ctx, state) {
  const r = HUD_RECTS.mountGauge, info = vehicleGaugeInfo(state);
  panel(ctx, r, 0.94);
  if (info.mode === 'foot') {
    // both rides as their own pills: icon, name, key, speed — no cramming
    info.rides.forEach((ride, i) => {
      const px = r.x + 12 + i * ((r.w - 24) / 2 + 4), pw = (r.w - 32) / 2;
      ctx.fillStyle = 'rgba(255,209,102,.14)'; roundRect(ctx, px, r.y + 8, pw, 24, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 1.3; ctx.stroke();
      text(ctx, `${ride.icon} ${ride.name} [${ride.key}] ${ride.speed}`, px + pw / 2, r.y + 24,
        '900 11px system-ui', '#ffe9a8', 'center');
    });
  } else {
    text(ctx, info.title, r.x + 14, r.y + 26, '900 13px system-ui', GOLD);
    text(ctx, info.speed, r.x + r.w - 14, r.y + 28, '900 22px system-ui', '#fff', 'right');
  }
  sleekBar(ctx, r.x + 14, r.y + 38, r.w - 28, 16, info.barLabel, info.value, info.max, '#ff7b3d', '#ffd166');
}

function drawControlsHint(ctx, state) {
  const r = HUD_RECTS.controls;
  panel(ctx, r, 0.72, 12);
  text(ctx, 'WASD move · SHIFT sprint · SPACE sword · E talk/light', r.x + 12, r.y + 19, 'bold 11px system-ui', '#e2e8f0');
  text(ctx, 'F fish · R stag · B skiff · M map · Q quests · N memory', r.x + 12, r.y + 36, 'bold 11px system-ui', '#94a3b8');
}

// THE HERO PANEL (variant B4): NPC memory at reading size. Big mood pill,
// big hearts + progress to the next tier, the person's actual speech in a
// bubble, then deed -> consequence cards stacked large. Trade prices, when
// open, take the footer slot — memory literally sets the price.
export function drawNpcDialogue(ctx, state, npc) {
  const r = HUD_RECTS.dialogue, prog = relationshipProgress(npc);
  panel(ctx, r, 0.96, 18);
  ctx.strokeStyle = 'rgba(255,143,171,.75)'; ctx.lineWidth = 2.4;
  roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 17); ctx.stroke();
  const x = r.x + 20, w = r.w - 40;
  // header band
  text(ctx, '♥ NPC MEMORY', x, r.y + 30, '900 15px system-ui', '#ff8fab');
  text(ctx, `${shortName(npc).toUpperCase()} REMEMBERS YOU`, r.x + r.w - 20, r.y + 30,
    '900 11.5px system-ui', '#ffe9a8', 'right');
  ctx.fillStyle = 'rgba(255,143,171,.4)'; ctx.fillRect(x, r.y + 40, w, 1.6);
  // portrait + name + role
  ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(x + 34, r.y + 82, 34, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '38px serif'; ctx.textAlign = 'center';
  ctx.fillText(npc.id === 'mira' ? '⛵' : npc.id === 'bram' ? '⚒' : npc.id === 'wren' ? '🎣' : npc.id === 'sora' ? '🏮' : '🧭', x + 34, r.y + 96);
  text(ctx, npc.name, x + 82, r.y + 74, '900 21px system-ui', '#fff');
  text(ctx, npc.role, x + 82, r.y + 94, 'bold 12.5px system-ui', '#94a3b8');
  // big mood pill
  const mood = `MOOD: ${npc.mood}`;
  ctx.font = '900 16px system-ui';
  const mw = ctx.measureText(mood).width + 30;
  ctx.fillStyle = /Trusted|Family/.test(npc.mood) ? '#1f7a48' : npc.mood === 'Hurt' ? '#9d2c2c' : '#7a5a12';
  roundRect(ctx, x + 82, r.y + 100, mw, 30, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, mood, x + 82 + mw / 2, r.y + 121, '900 16px system-ui', '#fff', 'center');
  // big hearts + score
  text(ctx, prog.heartsText, x, r.y + 164, '900 34px system-ui', '#ff8fab');
  text(ctx, `${prog.hearts}/5 hearts`, x + 176, r.y + 150, '900 15px system-ui', '#fff');
  text(ctx, `${prog.score} deed-points · ${npc.memory.length} deeds`,
    x + 176, r.y + 168, 'bold 12px system-ui', '#94a3b8');
  // progress to next tier
  const nextLine = prog.nextTier
    ? `Next: ${prog.nextTier} at ${prog.nextAt} pts — ${prog.pointsToNext} to go`
    : 'Family — the coast is home now';
  text(ctx, nextLine, x, r.y + 190, '900 12.5px system-ui', '#ffe9a8');
  ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(ctx, x, r.y + 197, w, 10, 5); ctx.fill();
  if (prog.frac > 0.02) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ff5d8f'); g.addColorStop(1, '#ffd166');
    ctx.fillStyle = g; roundRect(ctx, x + 1, r.y + 198, Math.max(8, (w - 2) * prog.frac), 8, 4); ctx.fill();
  }
  // speech bubble: what they actually say because of what you did
  const speechY = r.y + 216;
  ctx.fillStyle = 'rgba(255,241,214,.97)';
  roundRect(ctx, x, speechY, w, 92, 14); ctx.fill();
  ctx.beginPath(); // bubble tail toward the portrait
  ctx.moveTo(x + 26, speechY + 2); ctx.lineTo(x + 44, speechY - 12); ctx.lineTo(x + 58, speechY + 2);
  ctx.closePath(); ctx.fill();
  text(ctx, `💬 ${shortName(npc).toUpperCase()} SAYS`, x + 16, speechY + 21, '900 11px system-ui', '#9d2c5c');
  const speechLines = wrapLines(ctx, dialogueFor(npc, state.questIndex), 'italic 700 16px system-ui', w - 32, 3);
  speechLines.forEach((line, i) => text(ctx, line, x + 16, speechY + 44 + i * 20, 'italic 700 16px system-ui', '#1c2430'));
  const badge = speechLines.length > 2 ? '' : npc.memory.length
    ? `♥ Remembers: ${(memoryBadge(npc).split('REMEMBERS: ')[1] || '').replace(' from the thorn sprites', '').replace(' when the harbor was hungry', '')}`
    : '♥ No deeds yet — she is watching.';
  let badgeSize = 11.5;
  ctx.font = `900 ${badgeSize}px system-ui`;
  while (ctx.measureText(badge).width > w - 48 && badgeSize > 8.5) {
    badgeSize -= 0.5; ctx.font = `900 ${badgeSize}px system-ui`;
  }
  if (badge) text(ctx, badge, x + 16, speechY + 84, `900 ${badgeSize}px system-ui`, '#9d2c5c');
  // deed -> consequence cards, stacked large
  const deedsY = speechY + 110;
  text(ctx, 'WHAT YOU DID  →  WHAT IT CHANGED', x, deedsY, '900 12.5px system-ui', GOLD);
  const deeds = npc.memory.slice(-3);
  const pitch = state.showTrade ? 44 : 52, cardH = pitch - 8;
  for (let i = 0; i < 3; i++) {
    const cy = deedsY + 10 + i * pitch;
    if (i < deeds.length) {
      const card = deedCard(deeds[i]), pts = DEED_WEIGHTS[deeds[i]] ?? 1;
      ctx.fillStyle = 'rgba(255,209,102,.13)'; roundRect(ctx, x, cy, w, cardH, 11); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.font = '24px serif'; ctx.textAlign = 'center'; ctx.fillText(card.icon, x + 28, cy + cardH / 2 + 8);
      text(ctx, card.label, x + 54, cy + cardH / 2 - 2, '900 15px system-ui', '#f1f5f9');
      text(ctx, `${pts > 0 ? '+' : ''}${pts} deed-points`, x + 54, cy + cardH / 2 + 15, 'bold 11px system-ui', '#94a3b8');
      text(ctx, '→', x + 208, cy + cardH / 2 + 7, '900 20px system-ui', GOLD, 'center');
      text(ctx, card.consequence, x + w - 14, cy + cardH / 2 + 6, '900 16px system-ui', '#8ff0b3', 'right');
    } else {
      ctx.strokeStyle = 'rgba(148,163,184,.45)'; ctx.lineWidth = 1.4; ctx.setLineDash([6, 5]);
      roundRect(ctx, x, cy, w, cardH, 11); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, deeds.length ? '♡  One more kindness lands here…' : '♡  Help them — the first deed lands here…',
        x + w / 2, cy + cardH / 2 + 5, 'italic bold 13px system-ui', '#94a3b8', 'center');
    }
  }
  const footY = deedsY + 10 + 3 * pitch + 6;
  if (state.showTrade) drawTradeSection(ctx, state, npc, x, footY, w);
  else {
    const perks = unlockedPerks(npc);
    ctx.fillStyle = perks.length ? 'rgba(87,217,119,.14)' : 'rgba(255,255,255,.06)';
    roundRect(ctx, x, footY, w, 40, 11); ctx.fill();
    ctx.strokeStyle = perks.length ? 'rgba(87,217,119,.7)' : 'rgba(148,163,184,.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    const footLine = perks.length ? `✓ PERK UNLOCKED: ${perks[0]}` : `💬 Gossip: “${gossipLine(npc)}”`;
    wrapLines(ctx, footLine, '900 13.5px system-ui', w - 28, 2)
      .forEach((line, i) => text(ctx, line, x + 14, footY + 18 + i * 16, '900 13.5px system-ui',
        perks.length ? '#8ff0b3' : '#cbd5e1'));
    text(ctx, 'E talk · T trade prices · N memory board', x, r.y + r.h - 14, '900 12px system-ui', '#94a3b8');
  }
}

// Trade prices inside the hero panel: the price IS the consequence.
function drawTradeSection(ctx, state, npc, x, y, w) {
  text(ctx, `🪙 TRADE PRICES — ${shortName(npc)}`, x, y + 14, '900 15px system-ui', GOLD);
  text(ctx, priceReason(npc, 'fish').replace('their favourite — premium paid', 'favourite · premium')
    .replace('trusted friend — best prices', 'trusted · best prices')
    .replace('hurt — prices suffer', 'hurt · prices suffer'), x + w, y + 14, 'bold 11.5px system-ui', '#ff8fab', 'right');
  const rows = [['fish', 'Silverfin'], ['ore', 'Crown Ore'], ['herb', 'Herb'], ['wood', 'Pinewood']];
  rows.forEach(([key, name], i) => {
    const cw = (w - 18) / 4, cx = x + i * (cw + 6), cy = y + 24;
    ctx.fillStyle = 'rgba(255,255,255,.07)'; roundRect(ctx, cx, cy, cw, 62, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    drawItemIcon(ctx, key, cx + cw / 2, cy + 17);
    text(ctx, name, cx + cw / 2, cy + 38, 'bold 10.5px system-ui', '#fff', 'center');
    text(ctx, `${ITEM_RARITY[key].toUpperCase()} ${'●'.repeat(RARITY_TIER[ITEM_RARITY[key]])}`, cx + cw / 2, cy + 47, '900 7.5px system-ui', RARITY_COLOR[ITEM_RARITY[key]], 'center');
    text(ctx, `${tradePrice(npc, key)} ● ×${state.player.inventory[key] || 0}`,
      cx + cw / 2, cy + 59, '900 12.5px system-ui', '#ffe45e', 'center');
  });
}

function wrapLines(ctx, str, font, maxW, maxLines) {
  ctx.font = font;
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    if (ctx.measureText(line + word).width > maxW && line) {
      lines.push(line.trim()); line = '';
      if (lines.length >= maxLines) return lines;
    }
    line += word + ' ';
  }
  if (line.trim() && lines.length < maxLines) lines.push(line.trim());
  return lines;
}

// The coast remembers you: every named person's hearts, tier and deed
// count at reading size, the person who remembers you most lit up.
export function drawMemoryBoard(ctx, state) {
  const r = HUD_RECTS.memoryBoard;
  panel(ctx, r, 0.95);
  ctx.strokeStyle = 'rgba(255,143,171,.65)'; ctx.lineWidth = 2;
  roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 13); ctx.stroke();
  text(ctx, '♥ NPC MEMORY BOARD', r.x + 14, r.y + 25, '900 14px system-ui', '#ff8fab');
  text(ctx, 'the coast remembers you', r.x + 14, r.y + 42, 'bold 10.5px system-ui', '#94a3b8');
  const best = [...state.npcs].sort((a, b) => relationshipScore(b) - relationshipScore(a))[0];
  state.npcs.forEach((npc, i) => {
    const yy = r.y + 68 + i * 24;
    if (npc === best && npc.memory.length) {
      ctx.fillStyle = 'rgba(255,93,143,.18)';
      roundRect(ctx, r.x + 8, yy - 17, r.w - 16, 23, 8); ctx.fill();
    }
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(r.x + 22, yy - 5, 8, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(8,14,24,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, shortName(npc), r.x + 38, yy, '900 14px system-ui', '#fff');
    text(ctx, heartsText(npc), r.x + 92, yy, '900 15px system-ui', '#ff8fab');
    text(ctx, `${npc.mood} · ${npc.memory.length}`, r.x + r.w - 12, yy, 'bold 11.5px system-ui', '#cbd5e1', 'right');
  });
  text(ctx, 'Big deeds spread as gossip to everyone.', r.x + 14, r.y + r.h - 10, 'italic bold 10.5px system-ui', '#94a3b8');
}

function drawQuestLog(ctx, state) {
  const r = HUD_RECTS.questLog;
  panel(ctx, r, 0.95);
  text(ctx, '📜 QUEST LOG', r.x + 14, r.y + 26, '900 15px system-ui', GOLD);
  QUESTS.forEach((q, i) => {
    const yy = r.y + 52 + i * 25;
    const done = i < state.questIndex, active = i === state.questIndex;
    text(ctx, `${done ? '✓' : active ? '▶' : '○'} ${q.title}`, r.x + 14, yy,
      '900 12px system-ui', done ? '#57d977' : active ? GOLD : '#64748b');
    if (active) text(ctx, `${Math.min(state.questProgress, q.target)}/${q.target}`, r.x + r.w - 12, yy, '900 12px system-ui', '#8ff0b3', 'right');
  });
  const activeQuest = QUESTS[state.questIndex];
  if (activeQuest) {
    ctx.fillStyle = 'rgba(255,209,102,.18)'; roundRect(ctx, r.x + 12, r.y + r.h - 32, r.w - 24, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, `🎁 REWARD ${activeQuest.rewardShort} · +${activeQuest.xp} XP`,
      r.x + r.w / 2, r.y + r.h - 17, '900 11.5px system-ui', '#ffe9a8', 'center');
  }
}

// --- Big map: gorgeous terrain, biome regions, routes, fast-travel
// nodes, legend, collectibles, quest log and NPC memory in one sheet ---
const LANDMARK_LABEL = {
  lighthouse: [6, 36, 'left'], pinegate: [-10, -28, 'right'],
  crown: [0, -30, 'center'], oasis: [0, 36, 'center'], dunearch: [-8, -28, 'right'],
  marshdock: [0, -26, 'center'], 'shrine-east': [0, 36, 'center'],
};
const BIOME_LABEL = {
  harbor: [0.42, 0.30], pinewood: [0.46, 0.34], crown: [0.34, 0.82],
  dunes: [0.14, 0.34], marsh: [0.80, 0.16],
};

function drawBigMap(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,20,.55)'; ctx.fillRect(0, 48, 1280, 672);
  const r = HUD_RECTS.bigMap;
  panel(ctx, r, 0.97, 18);
  text(ctx, '🗺 THE SUNKEN LANTERN COAST — WORLD MAP', r.x + 22, r.y + 34, '900 21px system-ui', GOLD);
  text(ctx, `Lantern road ${totalRouteMetres()} m · Harbor → Pinegate → Sunken Crown → Glass Oasis → Mistmarsh · M close`,
    r.x + 22, r.y + 56, 'bold 12.5px system-ui', '#cbd5e1');
  const skyPill = `${state.clockLabel} · ${state.weatherLabel}${state.weatherEffect ? ' · ' + state.weatherEffect : ''}`;
  ctx.font = '900 12px system-ui';
  const skyW = ctx.measureText(skyPill).width + 24;
  ctx.fillStyle = 'rgba(255,209,102,.16)';
  roundRect(ctx, r.x + r.w - 22 - skyW, r.y + 16, skyW, 26, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, skyPill, r.x + r.w - 22 - skyW / 2, r.y + 33.5, '900 12px system-ui', '#ffe9a8', 'center');
  const rep = reputationInfo(state.npcs);
  const disc = discoveryInfo(state.discoveredLandmarks, LANDMARKS.length);
  const repPill = `⚑ ${rep.tier} ${rep.total}pts · ✦ ${disc.count}/${disc.total} discovered`;
  ctx.font = '900 11.5px system-ui';
  const repW = ctx.measureText(repPill).width + 24;
  ctx.fillStyle = 'rgba(255,143,171,.16)';
  roundRect(ctx, r.x + r.w - 22 - repW, r.y + 46, repW, 22, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(255,143,171,.65)'; ctx.lineWidth = 1.3; ctx.stroke();
  text(ctx, repPill, r.x + r.w - 22 - repW / 2, r.y + 61, '900 11.5px system-ui', '#ffb3c6', 'center');
  const mx = r.x + 22, my = r.y + 68, mw = 852, mh = 336;
  const { sx, sy } = drawTerrainMap(ctx, state, mx, my, mw, mh, { big: true });
  ctx.strokeStyle = 'rgba(255,209,102,.8)'; ctx.lineWidth = 2;
  roundRect(ctx, mx, my, mw, mh, 12); ctx.stroke();
  // compass rose, top-right of the sheet
  drawCompassRose(ctx, mx + mw - 42, my + 42, 30);
  // biome region labels with notes, on soft dark pills
  for (const b of BIOMES) {
    const [fx, fy] = BIOME_LABEL[b.id];
    const lx = sx(b.x + b.w * fx), ly = sy(b.y + b.h * fy);
    ctx.font = '900 16px system-ui';
    const nameW = ctx.measureText(b.name).width;
    ctx.font = 'bold 10.5px system-ui';
    const w = Math.max(nameW, ctx.measureText(BIOME_NOTES[b.id]).width) + 26;
    ctx.fillStyle = 'rgba(8,14,24,.55)'; roundRect(ctx, lx - w / 2, ly - 24, w, 42, 10); ctx.fill();
    text(ctx, b.name, lx, ly - 4, '900 16px system-ui', '#fff', 'center');
    text(ctx, BIOME_NOTES[b.id], lx, ly + 13, 'bold 10.5px system-ui', 'rgba(255,255,255,.85)', 'center');
  }
  // landmark name labels, offset so none collide with icons or each other
  for (const l of LANDMARKS) {
    if (l.id === 'harbor') continue; // biome label already names the town
    const [dx, dy, align] = LANDMARK_LABEL[l.id] || [0, 34, 'center'];
    const lx = sx(l.x) + dx, ly = sy(l.y) + dy;
    ctx.font = '900 12px system-ui';
    const w = ctx.measureText(l.name).width + 16;
    const px = Math.max(mx + 4, Math.min(mx + mw - w - 4, align === 'left' ? lx : align === 'right' ? lx - w : lx - w / 2));
    const py = Math.max(my + 16, Math.min(my + mh - 8, ly));
    ctx.fillStyle = 'rgba(8,14,24,.72)'; roundRect(ctx, px, py - 14, w, 20, 10); ctx.fill();
    text(ctx, l.name, px + w / 2, py + 0.5, '900 12px system-ui', '#ffe9a8', 'center');
  }
  text(ctx, 'YOU', sx(state.player.x), sy(state.player.y) - 24, '900 12px system-ui', '#fff', 'center');
  // the route, named on the road between Crown and Dunes
  const routeLabel = '🏮 LANTERN ROAD — ROUTE';
  ctx.font = '900 10.5px system-ui';
  const routeW = ctx.measureText(routeLabel).width + 18;
  ctx.fillStyle = 'rgba(8,14,24,.72)';
  roundRect(ctx, sx(2050) - routeW / 2, sy(560) + 14, routeW, 20, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, routeLabel, sx(2050), sy(560) + 28, '900 10.5px system-ui', '#ffe9a8', 'center');
  // bottom strip: fast-travel nodes + collectible ledger
  const by = my + mh + 14;
  text(ctx, '🏮 FAST TRAVEL', mx, by + 17, '900 12.5px system-ui', GOLD);
  fastTravelMenuEntries(state.player, state.shrinesLit).forEach((entry, i) => {
    const cx = mx + 118 + i * 148;
    ctx.fillStyle = entry.lit ? 'rgba(255,209,102,.22)' : 'rgba(255,255,255,.06)';
    roundRect(ctx, cx, by, 140, 27, 9); ctx.fill();
    ctx.strokeStyle = entry.lit ? GOLD : '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `${entry.key} ${entry.name} ${entry.bearing} · ${entry.metres} m`, cx + 70, by + 17.5,
      '900 12px system-ui', entry.lit ? '#ffe9a8' : '#94a3b8', 'center');
  });
  const ledger = collectibleLedger(state);
  text(ctx, `★ COLLECTIBLES — Sun shards ${ledger.shards}/12 · 🏮 Shrines ${ledger.shrines}/5 · Harbor lanterns ${ledger.lanterns}/3 · coast ${ledger.coastLit}% lit`,
    mx, by + 53, '900 14px system-ui', '#ffe45e');
  text(ctx, 'Keys 1–5 travel to a lit shrine', mx + mw, by + 53, 'bold 12px system-ui', '#94a3b8', 'right');
  // quest chain with every reward + the two rides, one strip, no clutter
  ctx.fillStyle = 'rgba(255,209,102,.12)';
  roundRect(ctx, mx, by + 62, mw, 27, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  const chainText = '📜 QUEST CHAIN ' + questChainInfo(state)
    .map((step) => `${step.n}${step.status === 'done' ? '✓' : step.status === 'active' ? '▶' : '○'} ${step.rewardToken}`)
    .join(' → ');
  text(ctx, chainText, mx + 14, by + 80, '900 12px system-ui', '#ffe9a8');
  text(ctx, '🦌 STAG 43km/h R · ⛵ SKIFF 30km/h B', mx + mw - 14, by + 80,
    '900 12px system-ui', '#9be7ff', 'right');
  // right column: quest log, legend, and the NPC-memory board — the
  // board gets the biggest type in the column, hero row lit pink.
  const cx0 = mx + mw + 20, cw = r.x + r.w - 22 - cx0;
  let yy = my + 2;
  text(ctx, '📜 QUEST LOG', cx0, yy + 16, '900 16px system-ui', GOLD); yy += 26;
  QUESTS.forEach((q, i) => {
    const done = i < state.questIndex, active = i === state.questIndex;
    text(ctx, `${done ? '✓' : active ? '▶' : '○'} ${q.title}`, cx0, yy + 14, '900 13px system-ui',
      done ? '#57d977' : active ? GOLD : '#64748b');
    ctx.fillStyle = active ? 'rgba(255,209,102,.25)' : 'rgba(255,255,255,.07)';
    roundRect(ctx, cx0 + cw - 62, yy, 62, 19, 9.5); ctx.fill();
    text(ctx, `🎁 +${q.coins}●`, cx0 + cw - 31, yy + 14, '900 11.5px system-ui',
      done ? '#57d977' : active ? '#ffe9a8' : '#94a3b8', 'center');
    if (active) {
      text(ctx, `${q.detail.split(' (')[0]} (${Math.min(state.questProgress, q.target)}/${q.target})`,
        cx0 + 18, yy + 29, '11.5px system-ui', '#cbd5e1');
      yy += 34;
    } else yy += 20;
  });
  const info = questTrackerInfo(state);
  if (!info.done && info.metres !== null) {
    text(ctx, `◆ Objective ${info.metres} m ${info.bearing} · 🎁 ${info.reward}`, cx0, yy + 12, '900 11.5px system-ui', '#9be7ff');
    yy += 20;
  }
  text(ctx, 'LEGEND', cx0, yy + 12, '900 12.5px system-ui', GOLD); yy += 18;
  const legend = [
    ['#e6c98a', 'lantern road (route)'], [GOLD, '🏮 lit shrine = fast travel'],
    ['#94a3b8', 'unlit shrine'], ['#ffe45e', '★ sun shard collectible'],
    ['#ff5d8f', '! quest objective'], ['#fff', '▲ you · ● named person'],
  ];
  legend.forEach(([color, label], i) => {
    const ly = yy + 11 + i * 14;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx0 + 7, ly - 4, 5, 0, 6.29); ctx.fill();
    text(ctx, label, cx0 + 20, ly, 'bold 11.5px system-ui', '#e2e8f0');
  });
  yy += 18 + legend.length * 14 + 6;
  text(ctx, '♥ NPC MEMORY — COAST REMEMBERS', cx0, yy + 15, '900 14.5px system-ui', '#ff8fab'); yy += 23;
  const best = [...state.npcs].sort((a, b) => relationshipScore(b) - relationshipScore(a))[0];
  state.npcs.forEach((npc, i) => {
    const ly = yy + 14 + i * 21;
    if (npc === best && npc.memory.length) {
      ctx.fillStyle = 'rgba(255,93,143,.20)';
      roundRect(ctx, cx0 - 6, ly - 16, cw + 12, 22, 8); ctx.fill();
    }
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(cx0 + 8, ly - 5, 7.5, 0, 6.29); ctx.fill();
    text(ctx, shortName(npc), cx0 + 24, ly, '900 14px system-ui', '#fff');
    text(ctx, heartsText(npc), cx0 + 86, ly, '900 15px system-ui', '#ff8fab');
    text(ctx, `${npc.mood} · ${npc.memory.length} deeds`, cx0 + cw, ly, 'bold 11.5px system-ui', '#cbd5e1', 'right');
  });
  yy += 23 + state.npcs.length * 21;
  if (best && best.memory.length) {
    text(ctx, `💬 ${shortName(best)}: “${gossipLine(best)}”`, cx0, yy + 8, 'italic 700 12.5px system-ui', '#ffb3c6');
  }
}

function drawCompassRose(ctx, cx, cy, rad) {
  ctx.fillStyle = 'rgba(8,14,24,.72)';
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 1.8; ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, major = i % 2 === 0;
    ctx.fillStyle = i === 0 ? '#ff5d5d' : major ? GOLD : 'rgba(255,255,255,.55)';
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -rad + 4); ctx.lineTo(major ? 5 : 3, 0); ctx.lineTo(major ? -5 : -3, 0);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  text(ctx, 'N', cx, cy - rad - 5, '900 13px system-ui', '#ff5d5d', 'center');
}
