// Merged v2 HUD: variant A's sunset vista world, this slim HUD (variant
// C), and variant B's deed→consequence cards as one compact strip inside
// the dialogue panel — readable at thumbnail size, world stays the hero.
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
  BIOME_NOTES, LANDMARKS, LANTERN_ROAD, WORLD, BIOMES,
  collectibleLedger, compassBearingLabel, fastTravelMenuEntries,
  routeDistanceMetres, totalRouteMetres,
} from './world-map-biomes-landmarks.js';
import {
  ITEM_RARITY, QUESTS, RECIPES, canCraft, craftNeedsText, deedCard, dialogueFor,
  gossipLine, heartsText, memoryBadge, priceReason, relationshipScore,
  tradePrice, unlockedPerks,
} from './npc-memory-quest-chain.js';
import { roundRect } from './render-painted-world.js';

// Fixed panel geometry (1280x720). Centre band x 300..980, y 110..460 is
// deliberately panel-free in world shots.
export const HUD_RECTS = {
  topBar: { x: 0, y: 0, w: 1280, h: 48 },
  toast: { x: 340, y: 56, w: 600, h: 34 },
  minimap: { x: 1072, y: 58, w: 184, h: 184 },
  mapLabel: { x: 1072, y: 246, w: 184, h: 22 },
  questTracker: { x: 1004, y: 276, w: 260, h: 108 },
  memoryBoard: { x: 1004, y: 392, w: 260, h: 176 },
  questLog: { x: 1004, y: 392, w: 260, h: 176 },
  trade: { x: 16, y: 64, w: 268, h: 262 },
  dialogue: { x: 16, y: 432, w: 566, h: 196 },
  controls: { x: 16, y: 664, w: 356, h: 44 },
  hotbar: { x: 404, y: 628, w: 472, h: 80 },
  mountGauge: { x: 1004, y: 576, w: 260, h: 50 },
  memoryChip: { x: 1004, y: 630, w: 260, h: 40 },
  bigMap: { x: 20, y: 100, w: 1240, h: 522 },
};

const INK = 'rgba(8,14,24,.88)';
const GOLD = '#ffd166';

function panel(ctx, r, alpha = 0.88, radius = 14) {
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

// Sleek labelled bar: name inside left, value inside right, glossy fill.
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
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.font = '900 10.5px system-ui'; ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(5,10,18,.75)'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
  ctx.strokeText(label, x + 8, y + h / 2 + 3.5);
  ctx.fillStyle = '#fff'; ctx.fillText(label, x + 8, y + h / 2 + 3.5);
  ctx.textAlign = 'right'; ctx.font = '900 11px system-ui';
  ctx.strokeText(`${Math.round(value)}/${max}`, x + w - 8, y + h / 2 + 4);
  ctx.fillText(`${Math.round(value)}/${max}`, x + w - 8, y + h / 2 + 4);
}

export function drawHud(ctx, state) {
  if (state.showMap) drawBigMap(ctx, state);
  drawTopBar(ctx, state);
  if (state.toast && state.toastTimer > 0) drawToast(ctx, state);
  drawInventoryHotbar(ctx, state);
  if (state.showMap) return; // big map carries quest log + memory + legend
  drawMinimap(ctx, state);
  drawQuestTracker(ctx, state);
  if (state.showMemoryBoard) drawMemoryBoard(ctx, state);
  else if (state.showQuests) drawQuestLog(ctx, state);
  else drawMemoryChip(ctx, state);
  drawVehicleGauge(ctx, state); // stag + skiff travel is always labelled
  if (state.showTrade && state.nearNpc) drawTradePanel(ctx, state, state.nearNpc);
  if (state.nearNpc) drawNpcDialogue(ctx, state, state.nearNpc);
  else if (!state.showTrade) drawControlsHint(ctx, state);
}

// --- Slim top bar: identity, vitals, day/night + weather, purse, mode ---
function drawTopBar(ctx, state) {
  const p = state.player;
  const g = ctx.createLinearGradient(0, 0, 0, 48);
  g.addColorStop(0, 'rgba(10,18,30,.94)'); g.addColorStop(1, 'rgba(10,18,30,.78)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 48);
  ctx.fillStyle = 'rgba(255,209,102,.75)'; ctx.fillRect(0, 47, 1280, 1.6);
  text(ctx, '🏮 EMBERVALE', 16, 31, '900 19px system-ui', GOLD);
  // level medallion + XP
  ctx.fillStyle = '#173f5f'; ctx.beginPath(); ctx.arc(196, 24, 17, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${p.level}`, 196, 30, '900 16px system-ui', '#fff', 'center');
  text(ctx, 'Lv', 196, 14, '900 8.5px system-ui', '#9be7ff', 'center');
  text(ctx, `XP ${p.xp}/100`, 218, 20, '900 10px system-ui', '#cdb4ff');
  ctx.fillStyle = 'rgba(255,255,255,.16)'; roundRect(ctx, 218, 26, 52, 6, 3); ctx.fill();
  ctx.fillStyle = '#cdb4ff'; roundRect(ctx, 218, 26, 52 * Math.min(1, p.xp / 100), 6, 3); ctx.fill();
  // health + stamina, sleek and always labelled
  sleekBar(ctx, 284, 8, 196, 15, '❤ HEALTH', p.hp, p.maxHp, '#e63946', '#ff8fab');
  sleekBar(ctx, 284, 27, 168, 13, '⚡ STAMINA', p.stamina, p.maxStamina, '#2a9d5c', '#8ff0b3');
  // place + day/night dial + weather
  text(ctx, state.currentBiome || 'Lantern Harbor', 496, 21, '900 14px system-ui', '#fff');
  drawDayDial(ctx, 512, 38, state.dayTime);
  // day-night phase + weather + what it does, shrunk to fit before the purse
  const skyLine = `${state.clockLabel} · ${state.weatherLabel}${state.weatherEffect ? ' · ' + state.weatherEffect : ''}`;
  let skySize = 12;
  ctx.font = `900 ${skySize}px system-ui`;
  while (ctx.measureText(skyLine).width > 262 && skySize > 9.5) {
    skySize -= 0.5; ctx.font = `900 ${skySize}px system-ui`;
  }
  text(ctx, skyLine, 532, 42, `900 ${skySize}px system-ui`, '#ffe9a8');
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
  ctx.font = '900 15px system-ui';
  const w = Math.min(760, ctx.measureText(state.toast).width + 44);
  const r = { x: 640 - w / 2, y: 56, w, h: 34 };
  panel(ctx, r, 0.92, 17);
  text(ctx, state.toast, 640, 78, '900 15px system-ui', '#ffe45e', 'center');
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
    ctx.beginPath(); ctx.arc(lx, ly, 10, 0, 6.29); ctx.fill();
    text(ctx, ch, lx, ly + 4.5, '900 12px system-ui', color, 'center');
  }
  const lr = HUD_RECTS.mapLabel;
  panel(ctx, lr, 0.9, 11);
  text(ctx, '🗺 MAP · Lantern Coast · M', lr.x + lr.w / 2, lr.y + 15.5, '900 11.5px system-ui', GOLD, 'center');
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

function drawQuestTracker(ctx, state) {
  const r = HUD_RECTS.questTracker, info = questTrackerInfo(state);
  panel(ctx, r, 0.9);
  const short = { lanterns: 'LANTERNS', silverfin: 'FEED HARBOR', thorns: 'THORNS', tonic: 'EMBER TONIC', bell: 'CROWN BELL' };
  text(ctx, `📜 QUEST ${info.done ? '' : info.step + ' · '}${info.done ? info.title.toUpperCase() : short[QUESTS[state.questIndex].id]}`,
    r.x + 14, r.y + 23, '900 12px system-ui', GOLD);
  // quest-chain pips: 1✓ 2▶ 3○ 4○ 5○ — where you are in the five
  questChainInfo(state).forEach((step, i) => {
    const cx = r.x + r.w - 62 + i * 13, cy = r.y + 18;
    ctx.fillStyle = step.status === 'done' ? '#57d977' : step.status === 'active' ? GOLD : 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.arc(cx, cy, 6.2, 0, 6.29); ctx.fill();
    text(ctx, step.status === 'done' ? '✓' : `${step.n}`, cx, cy + 3.5,
      '900 9px system-ui', step.status === 'locked' ? '#94a3b8' : '#0b1220', 'center');
  });
  if (info.done) {
    text(ctx, 'Free roam: shards, shrines, fishing, trading', r.x + 14, r.y + 48, 'bold 12.5px system-ui', '#fff');
    text(ctx, '🎁 REWARD claimed: the coast remembers you', r.x + 14, r.y + 72, '900 11.5px system-ui', '#9be7ff');
    return;
  }
  wrapLines(ctx, info.detail, '600 12.5px system-ui', r.w - 28, 2)
    .forEach((line, i) => text(ctx, line, r.x + 14, r.y + 43 + i * 15, '600 12.5px system-ui', '#f1f5f9'));
  const dist = info.metres === null ? '' : `◆ ${info.metres} m ${info.bearing}  `;
  const rewardLine = `${dist}🎁 REWARD ${info.reward}`;
  let rewardSize = 11.5;
  ctx.font = `900 ${rewardSize}px system-ui`;
  while (ctx.measureText(rewardLine).width > r.w - 28 && rewardSize > 8.5) {
    rewardSize -= 0.5; ctx.font = `900 ${rewardSize}px system-ui`;
  }
  text(ctx, rewardLine, r.x + 14, r.y + 82, `900 ${rewardSize}px system-ui`, '#9be7ff');
  // progress segments + count
  const segW = (r.w - 66 - (info.target - 1) * 5) / info.target;
  for (let i = 0; i < info.target; i++) {
    ctx.fillStyle = i < info.progress ? '#57d977' : 'rgba(255,255,255,.18)';
    roundRect(ctx, r.x + 14 + i * (segW + 5), r.y + 90, segW, 7, 3.5); ctx.fill();
  }
  text(ctx, `${info.progress}/${info.target}`, r.x + r.w - 14, r.y + 97, '900 12px system-ui', '#8ff0b3', 'right');
}

// --- Inventory hotbar with rarity glows ---
export const HOTBAR = [
  ['fish', 'Silverfin', 'rare', '#38bdf8'], ['herb', 'Herb', 'uncommon', '#57d977'],
  ['ore', 'Ore', 'rare', '#38bdf8'], ['wood', 'Wood', 'common', '#b8c0cc'],
  ['tonic', 'Tonic', 'epic', '#c084fc'], ['lantern-oil', 'Oil', 'legendary', '#ffd166'],
  ['trail-cake', 'Cake', 'uncommon', '#ff8fab'],
];

// Crafting read-out for the hotbar header, exported for tests: the first
// recipe you can make right now (cost -> rarity), or what the tonic needs.
export function craftLineInfo(inventory) {
  const ready = RECIPES.find((rec) => canCraft(inventory, rec));
  const rec = ready || RECIPES[0];
  return {
    ready: Boolean(ready),
    recipe: rec,
    text: ready
      ? `🔨 CRAFT C ready: ${rec.name} (${craftNeedsText(rec)}) → ${rec.rarity.toUpperCase()}`
      : `🔨 CRAFT C: ${rec.name} needs ${craftNeedsText(rec)} → ${rec.rarity.toUpperCase()}`,
  };
}

function drawInventoryHotbar(ctx, state) {
  const r = HUD_RECTS.hotbar;
  panel(ctx, r, 0.9, 16);
  text(ctx, '🎒 INVENTORY', r.x + 14, r.y + 17, '900 10.5px system-ui', GOLD);
  const craft = craftLineInfo(state.player.inventory);
  text(ctx, craft.text, r.x + r.w - 14, r.y + 17, '900 10.5px system-ui',
    craft.ready ? '#8ff0b3' : '#94a3b8', 'right');
  const slot = 60, gap = 6, x0 = r.x + (r.w - (HOTBAR.length * slot + (HOTBAR.length - 1) * gap)) / 2, y = r.y + 22;
  HOTBAR.forEach(([key, name, rarity, color], i) => {
    const sx = x0 + i * (slot + gap), count = state.player.inventory[key] || 0;
    ctx.save();
    if (count > 0) { ctx.shadowColor = color; ctx.shadowBlur = rarity === 'legendary' || rarity === 'epic' ? 13 : 7; }
    ctx.fillStyle = count > 0 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.04)';
    roundRect(ctx, sx, y, slot, 52, 10); ctx.fill();
    ctx.strokeStyle = count > 0 ? color : 'rgba(148,163,184,.4)';
    ctx.lineWidth = rarity === 'legendary' ? 2.4 : 1.8; ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = count > 0 ? 1 : 0.42;
    drawItemIcon(ctx, key, sx + slot / 2, y + 19);
    ctx.globalAlpha = 1;
    // count badge
    ctx.fillStyle = count > 0 ? color : '#475569';
    ctx.beginPath(); ctx.arc(sx + slot - 9, y + 9, 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(8,14,24,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `${count}`, sx + slot - 9, y + 13, '900 11.5px system-ui', '#0b1220', 'center');
    text(ctx, name, sx + slot / 2, y + 40, '900 10px system-ui', count > 0 ? '#fff' : '#94a3b8', 'center');
    // rarity named, not just coloured: COMMON..LEGENDARY under every item
    text(ctx, rarity.toUpperCase(), sx + slot / 2, y + 50, '900 7.5px system-ui',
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
  if (p.mounted) return { mode: 'stag', title: '🦌 EMBER STAG · R', speed: '43 km/h', barLabel: 'STAG STAMINA', value: p.stamina, max: p.maxStamina };
  if (p.sailing) return { mode: 'skiff', title: '⛵ MIRA’S SKIFF · B', speed: '30 km/h', barLabel: 'SAIL STAMINA', value: p.stamina, max: p.maxStamina };
  return {
    mode: 'foot',
    title: skiffUnlocked ? '🦌 STAG R 43km/h · ⛵ SKIFF B 30km/h' : '🦌 STAG R 43km/h · ⛵ SKIFF B pier',
    speed: '', barLabel: 'TRAVEL STAMINA', value: p.stamina, max: p.maxStamina,
  };
}

export function drawVehicleGauge(ctx, state) {
  const r = HUD_RECTS.mountGauge, info = vehicleGaugeInfo(state);
  panel(ctx, r, 0.92);
  text(ctx, info.title, r.x + 14, r.y + 20, `900 ${info.mode === 'foot' ? 11.5 : 12}px system-ui`, GOLD);
  text(ctx, info.speed, r.x + r.w - 14, r.y + 22, `900 ${info.mode === 'foot' ? 14 : 20}px system-ui`, '#fff', 'right');
  sleekBar(ctx, r.x + 14, r.y + 30, r.w - 28, 12, info.barLabel, info.value, info.max, '#ff7b3d', '#ffd166');
}

function drawControlsHint(ctx, state) {
  const r = HUD_RECTS.controls;
  panel(ctx, r, 0.72, 12);
  text(ctx, 'WASD move · SHIFT sprint · SPACE sword · E talk/light', r.x + 12, r.y + 19, 'bold 11px system-ui', '#e2e8f0');
  text(ctx, 'F fish · R stag · B skiff · M map · Q quests · N memory', r.x + 12, r.y + 36, 'bold 11px system-ui', '#94a3b8');
}

// Always-on NPC memory label: who remembers you most, right now.
function drawMemoryChip(ctx, state) {
  const r = HUD_RECTS.memoryChip;
  panel(ctx, r, 0.9, 13);
  const best = [...state.npcs].sort((a, b) => relationshipScore(b) - relationshipScore(a))[0];
  const who = best && best.memory.length
    ? `${best.name.split(' ')[0]} ${heartsText(best)} ${best.mood}`
    : 'no deeds yet — help someone';
  text(ctx, '♥ NPC MEMORY', r.x + 13, r.y + 17, '900 10.5px system-ui', '#ff8fab');
  text(ctx, `${who} · N board`, r.x + 13, r.y + 34, 'bold 11.5px system-ui', '#fff');
}

export function drawNpcDialogue(ctx, state, npc) {
  const r = HUD_RECTS.dialogue;
  panel(ctx, r, 0.95, 16);
  ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(r.x + 44, r.y + 46, 32, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '34px serif'; ctx.textAlign = 'center';
  ctx.fillText(npc.id === 'mira' ? '⛵' : npc.id === 'bram' ? '⚒' : npc.id === 'wren' ? '🎣' : npc.id === 'sora' ? '🏮' : '🧭', r.x + 44, r.y + 58);
  text(ctx, npc.name, r.x + 88, r.y + 32, '900 18px system-ui', '#fff');
  text(ctx, npc.role, r.x + 88, r.y + 50, 'bold 11.5px system-ui', '#94a3b8');
  ctx.font = '900 11.5px system-ui';
  const mood = `MOOD: ${npc.mood}`;
  const mw = ctx.measureText(mood).width + 20;
  ctx.fillStyle = npc.mood.includes('Trusted') ? '#1f7a48' : npc.mood === 'Hurt' ? '#9d2c2c' : '#7a5a12';
  roundRect(ctx, r.x + r.w - mw - 12, r.y + 14, mw, 24, 12); ctx.fill();
  text(ctx, mood, r.x + r.w - mw / 2 - 12, r.y + 30, '900 11.5px system-ui', '#fff', 'center');
  // memory badge — the hero system, labelled NPC MEMORY, two lines max
  const badgeLines = wrapLines(ctx, `♥ NPC MEMORY — ${memoryBadge(npc)}`, '900 12px system-ui', r.w - 116, 2);
  const bh = badgeLines.length > 1 ? 36 : 24;
  ctx.fillStyle = 'rgba(255,209,102,.16)'; roundRect(ctx, r.x + 88, r.y + 54, r.w - 100, bh, 9); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
  badgeLines.forEach((line, i) => text(ctx, line, r.x + 98, r.y + 70 + i * 15, '900 12px system-ui', '#ffe9a8'));
  text(ctx, heartsText(npc), r.x + 44, r.y + 96, '900 14px system-ui', '#ff8fab', 'center');
  text(ctx, `${relationshipScore(npc)} deed-points`, r.x + 44, r.y + 112, 'bold 10px system-ui', '#94a3b8', 'center');
  wrapLines(ctx, dialogueFor(npc, state.questIndex), 'italic 600 14.5px system-ui', r.w - 116, 2)
    .forEach((line, i) => text(ctx, line, r.x + 88, r.y + 54 + bh + 19 + i * 18, 'italic 600 14.5px system-ui', '#f1f5f9'));
  // Compact deed→consequence strip (variant B idea, shrunk to one row):
  // the last three things this person remembers, and what each changed.
  const deeds = npc.memory.slice(-3);
  if (deeds.length) {
    const stripY = r.y + r.h - 58, cardW = (r.w - 100 - (deeds.length - 1) * 8) / deeds.length;
    deeds.forEach((deed, i) => {
      const card = deedCard(deed), cx = r.x + 88 + i * (cardW + 8);
      ctx.fillStyle = 'rgba(255,209,102,.13)';
      roundRect(ctx, cx, stripY, cardW, 36, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 1.3; ctx.stroke();
      text(ctx, `${card.icon} ${card.label}`, cx + cardW / 2, stripY + 15,
        '900 11px system-ui', '#f1f5f9', 'center');
      text(ctx, card.consequence, cx + cardW / 2, stripY + 30,
        '900 12px system-ui', '#8ff0b3', 'center');
      if (i < deeds.length - 1) {
        text(ctx, '›', cx + cardW + 4, stripY + 23, '900 14px system-ui', GOLD, 'center');
      }
    });
  }
  const perks = unlockedPerks(npc);
  const footer = perks.length
    ? `✓ PERK: ${perks[0]} · E talk · T trade · N board`
    : `💬 “${gossipLine(npc)}” · E talk · T trade · N board`;
  text(ctx, footer, r.x + 88, r.y + r.h - 9, '900 11px system-ui', perks.length ? '#8ff0b3' : '#94a3b8');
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

// The coast remembers you: every named person's hearts, tier and deed count.
export function drawMemoryBoard(ctx, state) {
  const r = HUD_RECTS.memoryBoard;
  panel(ctx, r, 0.95);
  text(ctx, '♥ NPC MEMORY — COAST REMEMBERS', r.x + 14, r.y + 24, '900 12px system-ui', '#ff8fab');
  text(ctx, 'deeds → hearts → mood → prices & perks', r.x + 14, r.y + 41, 'bold 10.5px system-ui', '#94a3b8');
  state.npcs.forEach((npc, i) => {
    const yy = r.y + 66 + i * 21;
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(r.x + 20, yy - 4, 7.5, 0, 6.29); ctx.fill();
    text(ctx, npc.name.split(' ')[0], r.x + 34, yy, '900 12.5px system-ui', '#fff');
    text(ctx, heartsText(npc), r.x + 88, yy, '12px system-ui', '#ff8fab');
    text(ctx, `${npc.mood} · ${npc.memory.length} deeds`, r.x + r.w - 12, yy, 'bold 11px system-ui', '#cbd5e1', 'right');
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
    text(ctx, `🎁 REWARD ${activeQuest.rewardShort} · +${activeQuest.xp} XP`,
      r.x + 14, r.y + r.h - 12, '900 11.5px system-ui', '#9be7ff');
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
  const mx = r.x + 22, my = r.y + 68, mw = 852, mh = 356;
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
  const by = my + mh + 16;
  text(ctx, '🏮 FAST TRAVEL', mx, by + 17, '900 12.5px system-ui', GOLD);
  fastTravelMenuEntries(state.player, state.shrinesLit).forEach((entry, i) => {
    const cx = mx + 118 + i * 148;
    ctx.fillStyle = entry.lit ? 'rgba(255,209,102,.22)' : 'rgba(255,255,255,.06)';
    roundRect(ctx, cx, by, 140, 26, 9); ctx.fill();
    ctx.strokeStyle = entry.lit ? GOLD : '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `${entry.key} ${entry.name} ${entry.bearing} · ${entry.metres} m`, cx + 70, by + 17.5,
      '900 11.5px system-ui', entry.lit ? '#ffe9a8' : '#94a3b8', 'center');
  });
  const ledger = collectibleLedger(state);
  text(ctx, `★ COLLECTIBLES — Sun shards ${ledger.shards}/12 · 🏮 Shrines ${ledger.shrines}/5 · Harbor lanterns ${ledger.lanterns}/3 · coast ${ledger.coastLit}% lit`,
    mx, by + 52, '900 13.5px system-ui', '#ffe45e');
  text(ctx, 'Keys 1–5 travel to a lit shrine', mx + mw, by + 52, 'bold 11.5px system-ui', '#94a3b8', 'right');
  // quest chain with every reward + the two rides, one strip, no clutter
  ctx.fillStyle = 'rgba(255,209,102,.12)';
  roundRect(ctx, mx, by + 60, mw, 24, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  const chainText = '📜 QUEST CHAIN ' + questChainInfo(state)
    .map((step) => `${step.n}${step.status === 'done' ? '✓' : step.status === 'active' ? '▶' : '○'} ${step.rewardToken}`)
    .join(' → ');
  text(ctx, chainText, mx + 14, by + 76, '900 11px system-ui', '#ffe9a8');
  text(ctx, '🦌 STAG 43km/h R · ⛵ SKIFF 30km/h B', mx + mw - 14, by + 76,
    '900 11px system-ui', '#9be7ff', 'right');
  // right column: quest log, legend, NPC memory
  const cx0 = mx + mw + 20, cw = r.x + r.w - 22 - cx0;
  let yy = my + 6;
  text(ctx, '📜 QUEST LOG', cx0, yy + 16, '900 16px system-ui', GOLD); yy += 30;
  QUESTS.forEach((q, i) => {
    const done = i < state.questIndex, active = i === state.questIndex;
    text(ctx, `${done ? '✓' : active ? '▶' : '○'} ${q.title}`, cx0, yy + 14, '900 13px system-ui',
      done ? '#57d977' : active ? GOLD : '#64748b');
    text(ctx, `🎁+${q.coins}●`, cx0 + cw, yy + 14, '900 11px system-ui',
      done ? '#57d977' : active ? '#9be7ff' : '#64748b', 'right');
    if (active) {
      text(ctx, `${q.detail.split(' (')[0]} (${Math.min(state.questProgress, q.target)}/${q.target})`,
        cx0 + 18, yy + 31, '11.5px system-ui', '#cbd5e1');
      yy += 40;
    } else yy += 23;
  });
  const info = questTrackerInfo(state);
  if (!info.done && info.metres !== null) {
    text(ctx, `◆ Objective ${info.metres} m ${info.bearing} · 🎁 ${info.reward}`, cx0, yy + 12, '900 11.5px system-ui', '#9be7ff');
    yy += 24;
  }
  yy += 6;
  text(ctx, 'LEGEND', cx0, yy + 14, '900 13px system-ui', GOLD); yy += 22;
  const legend = [
    ['#e6c98a', 'lantern road (route)'], [GOLD, '🏮 lit shrine = fast travel'],
    ['#94a3b8', 'unlit shrine'], ['#ffe45e', '★ sun shard collectible'],
    ['#ff5d8f', '! quest objective'], ['#fff', '▲ you · ● named person'],
  ];
  legend.forEach(([color, label], i) => {
    const ly = yy + 13 + i * 17;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx0 + 7, ly - 4, 5, 0, 6.29); ctx.fill();
    text(ctx, label, cx0 + 20, ly, 'bold 11.5px system-ui', '#e2e8f0');
  });
  yy += 22 + legend.length * 17 + 8;
  text(ctx, '♥ NPC MEMORY', cx0, yy + 14, '900 13px system-ui', '#ff8fab'); yy += 22;
  state.npcs.forEach((npc, i) => {
    const ly = yy + 13 + i * 17;
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(cx0 + 7, ly - 4, 6, 0, 6.29); ctx.fill();
    text(ctx, npc.name.split(' ')[0], cx0 + 20, ly, '900 11.5px system-ui', '#fff');
    text(ctx, `${heartsText(npc)} ${npc.mood}`, cx0 + cw, ly, 'bold 11px system-ui', '#ff8fab', 'right');
  });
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

function drawTradePanel(ctx, state, npc) {
  const r = HUD_RECTS.trade;
  panel(ctx, r, 0.95);
  text(ctx, `🪙 TRADE — ${npc.name.split(' ')[0]} ${heartsText(npc)}`, r.x + 16, r.y + 30, '900 16px system-ui', GOLD);
  text(ctx, `♥ NPC MEMORY · Mood ${npc.mood}`, r.x + 16, r.y + 50, 'bold 11.5px system-ui', '#ff8fab');
  text(ctx, priceReason(npc, 'fish'), r.x + 16, r.y + 66, 'bold 11.5px system-ui', '#cbd5e1');
  const rows = [['fish', 'Silverfin'], ['ore', 'Crown Ore'], ['herb', 'Ember Herb'], ['wood', 'Pinewood']];
  rows.forEach(([key, name], i) => {
    const yy = r.y + 82 + i * 38;
    ctx.fillStyle = 'rgba(255,255,255,.07)'; roundRect(ctx, r.x + 12, yy, r.w - 24, 32, 9); ctx.fill();
    drawItemIcon(ctx, key, r.x + 34, yy + 16);
    text(ctx, name, r.x + 56, yy + 16, 'bold 13.5px system-ui', '#fff');
    const rarity = ITEM_RARITY[key];
    text(ctx, rarity.toUpperCase(), r.x + 56, yy + 28, '900 8px system-ui',
      rarity === 'rare' ? '#38bdf8' : rarity === 'uncommon' ? '#57d977' : '#b8c0cc');
    text(ctx, `sell ${tradePrice(npc, key)} ● · ×${state.player.inventory[key] || 0}`,
      r.x + r.w - 22, yy + 21, '900 13px system-ui', '#ffe45e', 'right');
  });
  const craft = craftLineInfo(state.player.inventory);
  const shortName = craft.recipe.name.replace('Ember ', '').replace('Lantern ', '').replace('Trail ', '');
  text(ctx, craft.ready
    ? `🔨 CRAFT C ready: ${shortName} → ${craft.recipe.rarity.toUpperCase()}`
    : `🔨 CRAFT C: ${shortName} needs ${craftNeedsText(craft.recipe)}`,
    r.x + 16, r.y + r.h - 26, '900 11px system-ui', GOLD);
  text(ctx, 'Press T again to sell 1 of your best item', r.x + 16, r.y + r.h - 10, 'bold 11px system-ui', '#94a3b8');
}
