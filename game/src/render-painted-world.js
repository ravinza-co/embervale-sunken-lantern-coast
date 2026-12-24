// Painted coast renderer: gradient biomes, lantern road, glowing windows,
// volcano, lighthouse beam, oasis, marsh mist, and characters big enough to
// read at screenshot size. Everything is drawn in code — no image assets.
import { BIOMES, LANDMARKS, LANTERN_ROAD, WORLD, biomeAt } from './world-map-biomes-landmarks.js';
import {
  drawBiomeGroundTexture, drawDuskGodRaysStarsMotes, drawLandmarkSpectacle,
  drawLanternWhale, drawVistaBackdrop, drawWaterSparkleFoamReflections,
} from './spectacle-bunting-palms-godrays.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}

export function drawGround(ctx, state, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#2c5f46'); g.addColorStop(1, '#3f7d5a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  for (const b of BIOMES) {
    const x = b.x - cam.x, y = b.y - cam.y;
    if (x + b.w < -100 || y + b.h < -100 || x > 1380 || y > 820) continue;
    const bg = ctx.createRadialGradient(x + b.w / 2, y + b.h / 2, 80, x + b.w / 2, y + b.h / 2, b.w * 0.75);
    bg.addColorStop(0, b.ground); bg.addColorStop(1, b.ground2);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(x + b.w / 2, y + b.h / 2, b.w / 2, b.h / 2, 0, 0, 6.29); ctx.fill();
  }
  // dune ridges + crown lava cracks, so each biome reads at a glance
  ctx.strokeStyle = 'rgba(255,236,180,.55)'; ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    for (let px = 0; px <= 1100; px += 55) {
      const wx = 2250 + px, wy = 220 + i * 120 + Math.sin(px / 160 + i) * 34;
      const sx = wx - cam.x, sy = wy - cam.y;
      if (px === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,107,74,.8)'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    let wx = 1400 + i * 110, wy = 300 + (i % 3) * 90;
    ctx.moveTo(wx - cam.x, wy - cam.y);
    for (let s = 0; s < 5; s++) { wx += 46; wy += (s % 2 ? 34 : -18); ctx.lineTo(wx - cam.x, wy - cam.y); }
    ctx.stroke();
  }
  drawBiomeGroundTexture(ctx, state, cam);
  drawWater(ctx, state, cam);
  drawLanternRoad(ctx, state, cam);
  // painted horizon over the far edge of the ground: sky, sun, parallax
  // ridges and mist, so every scene opens on a vista instead of flat board
  drawVistaBackdrop(ctx, state, cam);
}

function drawWater(ctx, state, cam) {
  const t = state.time;
  const pools = [
    [430, 760, 260, 170, '#2e8fb8'], [2720, 790, 240, 150, '#35b6c9'],
    [2380, 1900, 380, 190, '#2b7f8c'], [560, 2400, 900, 260, '#1d6f9e'],
  ];
  const dusk = Math.max(0, 1 - Math.abs(state.dayTime - 0.76) * 3.6);
  for (const [x, y, rx, ry, color] of pools) {
    const sx = x - cam.x, sy = y - cam.y;
    if (sx + rx < 0 || sy + ry < 0 || sx - rx > 1280 || sy - ry > 720) continue;
    let g;
    if (y > 2200 && dusk > 0.15) {
      // harbor sea at sunset: molten orange at the shore, indigo offshore
      g = ctx.createLinearGradient(0, sy - ry, 0, sy + ry);
      g.addColorStop(0, '#e8795a'); g.addColorStop(0.32, '#b5506e');
      g.addColorStop(0.62, '#4a4a8c'); g.addColorStop(1, '#1d2c5e');
    } else {
      g = ctx.createRadialGradient(sx - rx / 3, sy - ry / 3, 20, sx, sy, rx);
      g.addColorStop(0, '#9be7ff'); g.addColorStop(0.45, color); g.addColorStop(1, '#14506e');
    }
    ellipse(ctx, sx, sy, rx, ry, g);
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const wy = sy - ry / 2 + i * (ry / 3.4);
      ctx.beginPath();
      for (let px = -rx * 0.75; px <= rx * 0.75; px += 34) {
        const yy = wy + Math.sin(px / 46 + t * 2.2 + i) * 4;
        if (px === -rx * 0.75) ctx.moveTo(sx + px, yy); else ctx.lineTo(sx + px, yy);
      }
      ctx.stroke();
    }
  }
  drawWaterSparkleFoamReflections(ctx, state, cam, pools);
}

function drawLanternRoad(ctx, state, cam) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(90,64,40,.85)'; ctx.lineWidth = 34;
  ctx.beginPath();
  LANTERN_ROAD.forEach(([x, y], i) => { const sx = x - cam.x, sy = y - cam.y; i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
  ctx.stroke();
  ctx.strokeStyle = '#c9a166'; ctx.lineWidth = 24; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,209,102,.95)'; ctx.lineWidth = 4; ctx.setLineDash([4, 26]); ctx.stroke(); ctx.setLineDash([]);
  // roadside lanterns, lit ones glow
  LANTERN_ROAD.forEach(([x, y], i) => {
    const sx = x - cam.x + 26, sy = y - cam.y - 18;
    if (sx < -40 || sy < -40 || sx > 1320 || sy > 760) return;
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx, sy + 26); ctx.lineTo(sx, sy - 14); ctx.stroke();
    const glow = ctx.createRadialGradient(sx, sy - 18, 2, sx, sy - 18, 34);
    glow.addColorStop(0, 'rgba(255,209,102,.95)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ellipse(ctx, sx, sy - 18, 34, 34, glow);
    ctx.fillStyle = '#ffd166'; roundRect(ctx, sx - 7, sy - 27, 14, 18, 4); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2; ctx.stroke();
  });
}

export function drawScenery(ctx, state, cam) {
  const items = [];
  for (const t of state.scatter.trees) items.push({ y: t.y, draw: () => drawPine(ctx, t.x - cam.x, t.y - cam.y, t.s, t.hue) });
  for (const r of state.scatter.rocks) items.push({ y: r.y, draw: () => drawRock(ctx, r.x - cam.x, r.y - cam.y, r.s, biomeAt(r.x, r.y).id) });
  for (const c of state.scatter.cacti) items.push({ y: c.y, draw: () => drawCactus(ctx, c.x - cam.x, c.y - cam.y, c.s) });
  for (const r of state.scatter.reeds) items.push({ y: r.y, draw: () => drawReeds(ctx, r.x - cam.x, r.y - cam.y, r.s, state.time) });
  for (const h of state.scatter.houses) items.push({ y: h.y + 40, draw: () => drawHouse(ctx, h.x - cam.x, h.y - cam.y, h) });
  for (const f of state.scatter.flowers) {
    const sx = f.x - cam.x, sy = f.y - cam.y;
    if (sx > -10 && sy > -10 && sx < 1290 && sy < 730) { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, 6.29); ctx.fill(); }
  }
  drawVolcanoAndLighthouse(ctx, state, cam);
  // scatter near the horizon line shrinks and fades into the vista ridges
  // (depthFade in each painter); houses stay full-size as a town skyline
  items.filter((i) => i.y - cam.y > 96 && i.y - cam.y < 900).sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  // the lantern whale crosses low over the rooftops: in front of ridges,
  // town and houses, behind the cast, their name pills and every label
  drawLanternWhale(ctx, state, cam);
  drawLandmarkSpectacle(ctx, state, cam);
  drawNodesShardsShrines(ctx, state, cam); // labels over bunting, never under it
  drawLandmarkSigns(ctx, state, cam);
}

// Depth cue: scenery near the horizon (screen y ~110-200) is far away, so
// it renders smaller and hazier; foreground scenery is full-size and rich.
function depthFade(y) {
  const f = Math.max(0, Math.min(1, (y - 104) / 110));
  return { scale: 0.52 + 0.48 * f, alpha: 0.45 + 0.55 * f };
}

function drawPine(ctx, x, y, s0, hue) {
  if (x < -90 || y < -60 || x > 1370 || y > 820) return;
  const { scale, alpha } = depthFade(y);
  const s = s0 * scale;
  ctx.save(); ctx.globalAlpha = alpha;
  ellipse(ctx, x, y + 6, 32 * s, 9 * s, 'rgba(0,0,0,.30)');
  // tapered trunk with a warm rim where the low sun catches it
  ctx.fillStyle = '#4a2f1c';
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y + 4); ctx.lineTo(x - 3.4 * s, y - 34 * s);
  ctx.lineTo(x + 3.4 * s, y - 34 * s); ctx.lineTo(x + 6 * s, y + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,100,.55)'; ctx.fillRect(x + 2.4 * s, y - 32 * s, 2.2 * s, 34 * s);
  // four scalloped branch tiers, dark at the base to sunlit at the crown,
  // each tier rim-lit on the sun side — a tree, not a flat triangle
  const tiers = [
    ['#123f27', 46, 26], ['#175e3a', 40, 48], ['#1f7a48', 32, 70], ['#2a9d5c', 22, 92],
  ];
  tiers.forEach(([color, halfW, top], i) => {
    const baseY = y - (18 + i * 19) * s, topY = y - top * s, w = halfW * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.quadraticCurveTo(x - w * 0.55, topY + (baseY - topY) * 0.55, x - w, baseY);
    for (let k = 0; k < 4; k++) { // scalloped skirt
      const sx0 = x - w + (k * 2 * w) / 4;
      ctx.quadraticCurveTo(sx0 + w / 4, baseY + 9 * s, sx0 + w / 2, baseY);
    }
    ctx.quadraticCurveTo(x + w * 0.55, topY + (baseY - topY) * 0.55, x, topY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,105,.5)'; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 2 * s, topY + 3 * s);
    ctx.quadraticCurveTo(x + w * 0.6, topY + (baseY - topY) * 0.6, x + w * 0.94, baseY - 2 * s);
    ctx.stroke();
  });
  // ember-gold crown tip, like the lanterns it stands among
  const tipGlow = ctx.createRadialGradient(x, y - 98 * s, 1, x, y - 98 * s, 15 * s);
  tipGlow.addColorStop(0, 'rgba(255,209,102,.95)'); tipGlow.addColorStop(1, 'rgba(255,209,102,0)');
  ellipse(ctx, x, y - 98 * s, 15 * s, 15 * s, tipGlow);
  ctx.fillStyle = hue > 0.6 ? '#ff9e57' : '#ffd166';
  ctx.beginPath(); ctx.arc(x, y - 98 * s, 4.2 * s, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawRock(ctx, x, y, s0, biome = '') {
  if (x < -60 || y < -60 || x > 1340 || y > 780) return;
  const s = s0 * depthFade(y).scale;
  const [dark, light] = biome === 'dunes' ? ['#b98a5a', '#e3c493']
    : biome === 'crown' ? ['#6e5560', '#9a7d8a'] : ['#8d8fa3', '#b9bdd1'];
  ellipse(ctx, x, y + 8 * s, 30 * s, 9 * s, 'rgba(0,0,0,.25)');
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.moveTo(x - 30 * s, y + 8 * s); ctx.lineTo(x - 14 * s, y - 26 * s); ctx.lineTo(x + 12 * s, y - 34 * s); ctx.lineTo(x + 30 * s, y + 8 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 26 * s); ctx.lineTo(x + 12 * s, y - 34 * s); ctx.lineTo(x + 8 * s, y); ctx.lineTo(x - 8 * s, y); ctx.closePath(); ctx.fill();
}

function drawCactus(ctx, x, y, s0) {
  if (x < -50 || y < -90 || x > 1330 || y > 800) return;
  const s = s0 * depthFade(y).scale;
  ellipse(ctx, x, y + 5, 20 * s, 7 * s, 'rgba(0,0,0,.22)');
  ctx.fillStyle = '#2a9d6e'; roundRect(ctx, x - 9 * s, y - 62 * s, 18 * s, 66 * s, 9 * s); ctx.fill();
  roundRect(ctx, x - 26 * s, y - 44 * s, 12 * s, 30 * s, 6 * s); ctx.fill();
  roundRect(ctx, x + 14 * s, y - 52 * s, 12 * s, 36 * s, 6 * s); ctx.fill();
  ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(x, y - 66 * s, 6 * s, 0, 6.29); ctx.fill();
}

function drawReeds(ctx, x, y, s0, t) {
  if (x < -40 || y < -80 || x > 1320 || y > 800) return;
  const s = s0 * depthFade(y).scale;
  ctx.strokeStyle = '#57b98a'; ctx.lineWidth = 3.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * 7, y);
    ctx.quadraticCurveTo(x + i * 9 + Math.sin(t * 1.6 + i) * 5, y - 30 * s, x + i * 11, y - 54 * s); ctx.stroke();
  }
  ctx.fillStyle = '#b8f1cc'; ctx.beginPath(); ctx.arc(x, y - 56 * s, 4, 0, 6.29); ctx.fill();
}

function drawHouse(ctx, x, y, h) {
  if (x < -180 || y < -180 || x > 1460 || y > 900) return;
  ellipse(ctx, x, y + h.h / 2 + 8, h.w * 0.62, 14, 'rgba(0,0,0,.3)');
  ctx.fillStyle = '#f3e2c2'; roundRect(ctx, x - h.w / 2, y - h.h / 2, h.w, h.h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,34,.6)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = h.roof;
  ctx.beginPath(); ctx.moveTo(x - h.w / 2 - 14, y - h.h / 2 + 4); ctx.lineTo(x, y - h.h / 2 - 46); ctx.lineTo(x + h.w / 2 + 14, y - h.h / 2 + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.beginPath(); ctx.moveTo(x, y - h.h / 2 - 46); ctx.lineTo(x + h.w / 2 + 14, y - h.h / 2 + 4); ctx.lineTo(x + 10, y - h.h / 2 + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4423'; roundRect(ctx, x - 13, y + 2, 26, h.h / 2 - 2, 5); ctx.fill();
  for (const dx of [-h.w / 3.2, h.w / 3.2]) {
    const glow = ctx.createRadialGradient(x + dx, y - 8, 2, x + dx, y - 8, 30);
    glow.addColorStop(0, 'rgba(255,209,102,.9)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ellipse(ctx, x + dx, y - 8, 30, 30, glow);
    ctx.fillStyle = '#ffd166'; roundRect(ctx, x + dx - 11, y - 20, 22, 24, 3); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y - 20); ctx.lineTo(x + dx, y + 4); ctx.stroke();
  }
}

function drawVolcanoAndLighthouse(ctx, state, cam) {
  // Sunken Crown volcano
  let x = 1720 - cam.x, y = 500 - cam.y;
  if (x > -420 && x < 1700 && y > -420 && y < 1100) {
    const g = ctx.createLinearGradient(x, y - 300, x, y + 90);
    g.addColorStop(0, '#7a5a68'); g.addColorStop(1, '#453540');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - 330, y + 100); ctx.lineTo(x - 70, y - 285); ctx.lineTo(x + 80, y - 285); ctx.lineTo(x + 340, y + 100); ctx.closePath(); ctx.fill();
    ellipse(ctx, x + 5, y - 285, 78, 24, '#ff6b4a');
    ellipse(ctx, x + 5, y - 288, 46, 14, '#ffd166');
    ctx.strokeStyle = '#ff8c42'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 10, y - 275); ctx.quadraticCurveTo(x + 70, y - 120, x + 34, y + 70); ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    // the bell on its arch
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x - 52, y - 190); ctx.lineTo(x - 52, y - 96); ctx.moveTo(x + 62, y - 190); ctx.lineTo(x + 62, y - 96); ctx.moveTo(x - 66, y - 192); ctx.lineTo(x + 76, y - 192); ctx.stroke();
    const swing = state.bellRung ? Math.sin(state.time * 3) * 0.3 : 0.06;
    ctx.save(); ctx.translate(x + 5, y - 190); ctx.rotate(swing);
    ctx.fillStyle = '#f4c542';
    ctx.beginPath(); ctx.moveTo(-30, 58); ctx.quadraticCurveTo(-26, 8, 0, 0); ctx.quadraticCurveTo(26, 8, 30, 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98f1b'; ctx.fillRect(-34, 56, 68, 10);
    ctx.restore();
  }
  // Widow Lighthouse on its rocks, beam sweeping the harbor water
  x = 300 - cam.x; y = 2180 - cam.y;
  if (x > -260 && x < 1540 && y > -420 && y < 1000) {
    const sweep = Math.sin(state.time * 0.7) * 56;
    const beam = ctx.createLinearGradient(x, y - 235, x + 560, y - 235 + sweep);
    beam.addColorStop(0, 'rgba(255,240,190,.88)');
    beam.addColorStop(0.55, 'rgba(255,226,150,.42)');
    beam.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(x, y - 235);
    ctx.lineTo(x + 570, y - 322 + sweep); ctx.lineTo(x + 570, y - 148 + sweep);
    ctx.closePath(); ctx.fill();
    // bright core of the beam + pool of light where it lands
    ctx.fillStyle = 'rgba(255,248,215,.68)';
    ctx.beginPath(); ctx.moveTo(x, y - 235);
    ctx.lineTo(x + 570, y - 262 + sweep); ctx.lineTo(x + 570, y - 208 + sweep);
    ctx.closePath(); ctx.fill();
    ellipse(ctx, x + 540, y - 205 + sweep, 90, 26, 'rgba(255,236,170,.20)');
    // rocky islet the tower stands on, foam at its feet
    ctx.fillStyle = '#4a4258';
    ctx.beginPath(); ctx.moveTo(x - 86, y + 26); ctx.lineTo(x - 44, y - 12);
    ctx.lineTo(x + 40, y - 14); ctx.lineTo(x + 88, y + 24);
    ctx.quadraticCurveTo(x, y + 44, x - 86, y + 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#665c7a';
    ctx.beginPath(); ctx.moveTo(x - 44, y - 12); ctx.lineTo(x + 40, y - 14);
    ctx.lineTo(x + 22, y + 12); ctx.lineTo(x - 26, y + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 30, 96, 15, 0, 0.25, 2.9); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f6f1e7' : '#d94f3d';
      const wTop = 34 - i * 2.4, wBot = 38 - i * 2.4, yy = y - i * 44;
      ctx.beginPath(); ctx.moveTo(x - wBot, yy); ctx.lineTo(x - wTop, yy - 44); ctx.lineTo(x + wTop, yy - 44); ctx.lineTo(x + wBot, yy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2b2118'; roundRect(ctx, x - 26, y - 252, 52, 34, 5); ctx.fill();
    const lampGlow = ctx.createRadialGradient(x, y - 235, 2, x, y - 235, 74);
    lampGlow.addColorStop(0, 'rgba(255,240,190,1)'); lampGlow.addColorStop(1, 'rgba(255,209,102,0)');
    ellipse(ctx, x, y - 235, 74, 74, lampGlow);
    ellipse(ctx, x, y - 235, 20, 15, '#fff3c4');
    ctx.fillStyle = '#7c2d4e';
    ctx.beginPath(); ctx.moveTo(x - 34, y - 252); ctx.lineTo(x, y - 292); ctx.lineTo(x + 34, y - 252); ctx.closePath(); ctx.fill();
  }
  // Dune Arch
  x = 3020 - cam.x; y = 340 - cam.y;
  if (x > -320 && x < 1600 && y > -320 && y < 1000) {
    ctx.strokeStyle = '#b98a4a'; ctx.lineWidth = 52; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y + 70, 150, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#d9b26a'; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.arc(x, y + 70, 150, Math.PI, 0); ctx.stroke();
  }
}

// In staged scenes a world label that would land on the cast's own name
// pills is dropped — declutter by collision, not by hiding systems.
function stagedLabelClear(state, cam, x, y) {
  if (!state.staged) return true;
  const spots = [[state.player.x - cam.x, state.player.y - cam.y - 196]];
  if (state.nearNpc) spots.push([state.nearNpc.x - cam.x, state.nearNpc.y - cam.y - 190]);
  if (!state.player.mounted) spots.push([state.stag.x - cam.x, state.stag.y - cam.y - 212]);
  return spots.every(([sx, sy]) => Math.hypot(sx - x, sy - y) > 118);
}

function drawNodesShardsShrines(ctx, state, cam) {
  for (const n of state.nodes) {
    if (n.taken) continue;
    const x = n.x - cam.x, y = n.y - cam.y;
    if (x < -40 || y < -40 || x > 1320 || y > 760) continue;
    const bob = Math.sin(state.time * 2.4 + n.x) * 3;
    ellipse(ctx, x, y + 12, 20, 6, 'rgba(0,0,0,.25)');
    ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.fillText(n.icon, x, y + bob);
    // staged scenes: the glowing node reads on its own — no herb/ore pill
    // cluttering the vista (the inventory hotbar still names every item)
    if (!state.staged) {
      ctx.font = 'bold 11px system-ui'; ctx.fillStyle = 'rgba(10,18,28,.75)';
      const w = ctx.measureText(n.name).width + 12;
      roundRect(ctx, x - w / 2, y + 14, w, 17, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(n.name, x, y + 27);
    }
  }
  for (const s of state.shards) {
    if (s.taken) continue;
    const x = s.x - cam.x, y = s.y - cam.y + Math.sin(state.time * 2 + s.x) * 6;
    if (x < -50 || y < -50 || x > 1330 || y > 770) continue;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 42);
    glow.addColorStop(0, 'rgba(255,209,102,.95)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ellipse(ctx, x, y, 42, 42, glow);
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 23;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c98f1b'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  for (const sh of state.shrines) {
    const x = sh.x - cam.x, y = sh.y - cam.y;
    if (x < -90 || y < -140 || x > 1370 || y > 860) continue;
    const lit = state.shrinesLit.includes(sh.id);
    ellipse(ctx, x, y + 16, 44, 12, 'rgba(0,0,0,.3)');
    ctx.fillStyle = '#6b5a4a'; roundRect(ctx, x - 30, y - 8, 60, 26, 5); ctx.fill();
    ctx.fillStyle = '#8a7460'; roundRect(ctx, x - 22, y - 44, 44, 38, 5); ctx.fill();
    ctx.fillStyle = '#4a3a2c';
    ctx.beginPath(); ctx.moveTo(x - 38, y - 44); ctx.lineTo(x, y - 84); ctx.lineTo(x + 38, y - 44); ctx.closePath(); ctx.fill();
    if (lit) {
      const glow = ctx.createRadialGradient(x, y - 26, 2, x, y - 26, 56);
      glow.addColorStop(0, 'rgba(255,209,102,.95)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
      ellipse(ctx, x, y - 26, 56, 56, glow);
    }
    ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.fillText('🏮', x, y - 12);
    // staged: shrines glow unlabelled (maps + fast-travel chips name them)
    if (!state.staged) {
      labelPill(ctx, x, y + 34, lit ? `${sh.name} · fast travel` : `${sh.name} · unlit`, lit ? '#ffd166' : '#cbd5e1');
    }
  }
  for (const l of state.lanterns) {
    const x = l.x - cam.x, y = l.y - cam.y;
    if (x < -60 || y < -110 || x > 1340 || y > 830) continue;
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x, y - 52); ctx.stroke();
    if (l.lit) {
      const glow = ctx.createRadialGradient(x, y - 62, 2, x, y - 62, 62);
      glow.addColorStop(0, 'rgba(255,209,102,1)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
      ellipse(ctx, x, y - 62, 62, 62, glow);
    }
    ctx.font = '38px serif'; ctx.textAlign = 'center'; ctx.fillText(l.lit ? '🏮' : '🕯', x, y - 44);
    // staged: only the nearest lantern keeps its label, and only when it
    // clears the cast's name pills; the rest just glow
    const nearest = state.lanterns.reduce((a, b) =>
      Math.hypot(a.x - state.player.x, a.y - state.player.y)
        < Math.hypot(b.x - state.player.x, b.y - state.player.y) ? a : b);
    if ((!state.staged || l === nearest) && stagedLabelClear(state, cam, x, y + 40)) {
      labelPill(ctx, x, y + 40, l.lit ? `${l.name} ✓ lit` : `${l.name} — press E`, l.lit ? '#ffd166' : '#fff');
    }
  }
}

export function labelPill(ctx, x, y, text, color = '#fff') {
  ctx.font = 'bold 13px system-ui';
  const w = ctx.measureText(text).width + 20;
  ctx.fillStyle = 'rgba(9,16,28,.9)';
  roundRect(ctx, x - w / 2, y - 14, w, 24, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 3);
}

function drawLandmarkSigns(ctx, state, cam) {
  for (const l of LANDMARKS) {
    const x = l.x - cam.x, y = l.y - cam.y;
    if (x < -160 || y < -160 || x > 1440 || y > 880) continue;
    if (state.staged) {
      // staged vista: only hero landmarks keep a sign, tucked below the
      // landmark itself and never under the HUD — the big map names the rest
      if (!['lighthouse', 'oasis', 'crown'].includes(l.id)) continue;
      if (y < 150 || (x > 1010 && y < 200) || x < 370) continue; // v7 clear of slim dialogue
      const lx = l.id === 'oasis' ? x + 86 : x; // clear of the oasis shrine
      if (stagedLabelClear(state, cam, lx, y + 52)) labelPill(ctx, lx, y + 52, l.name, '#ffe9a8');
      continue;
    }
    ctx.font = '30px serif'; ctx.textAlign = 'center';
    ctx.fillText(l.icon, x, y - 96);
    labelPill(ctx, x, y - 76, l.name, '#ffe9a8');
  }
  const biome = biomeAt(state.player.x, state.player.y);
  state.currentBiome = biome.name;
}

// ---- Hero cast (variant B5): detailed shaded figures, vector lanterns ----
// A little hanging lantern prop: cap, warm glass, flame, frame, glow.
// (x, y) is the centre of the glass; s scales the whole prop.
function drawLanternProp(ctx, x, y, s = 1, sway = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway); ctx.scale(s, s);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 52);
  glow.addColorStop(0, 'rgba(255,214,120,.95)');
  glow.addColorStop(0.45, 'rgba(255,170,80,.42)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ellipse(ctx, 0, 0, 52, 52, glow);
  // hanging ring + cap
  ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, -21, 5, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#7c2d4e';
  ctx.beginPath(); ctx.moveTo(-13, -8); ctx.quadraticCurveTo(0, -20, 13, -8);
  ctx.quadraticCurveTo(0, -4, -13, -8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,18,10,.55)'; ctx.lineWidth = 1.8; ctx.stroke();
  // glass body with a living flame
  const glass = ctx.createLinearGradient(0, -9, 0, 16);
  glass.addColorStop(0, '#fff3c4'); glass.addColorStop(0.55, '#ffd166'); glass.addColorStop(1, '#ff9e57');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.moveTo(-10, -8); ctx.quadraticCurveTo(-13, 4, -9, 15);
  ctx.lineTo(9, 15); ctx.quadraticCurveTo(13, 4, 10, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(4.5, 3, 2.6, 9);
  ctx.quadraticCurveTo(0, 12, -2.6, 9); ctx.quadraticCurveTo(-4.5, 3, 0, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7b3d';
  ctx.beginPath(); ctx.arc(0, 8.5, 2.6, 0, 6.29); ctx.fill();
  // frame bars + base + tassel
  ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-10, -8); ctx.quadraticCurveTo(-13, 4, -9, 15);
  ctx.moveTo(10, -8); ctx.quadraticCurveTo(13, 4, 9, 15);
  ctx.moveTo(0, -8); ctx.lineTo(0, 15); ctx.stroke();
  ctx.fillStyle = '#7c2d4e'; roundRect(ctx, -10, 15, 20, 5, 2.4); ctx.fill();
  ctx.strokeStyle = '#e05260'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 27); ctx.stroke();
  ctx.fillStyle = '#e05260'; ctx.beginPath(); ctx.arc(0, 29, 2.8, 0, 6.29); ctx.fill();
  ctx.restore();
}

// Ember, the little harbour cat who follows the Lantern-Bearer.
export function drawCompanionCat(ctx, x, y, facing, t) {
  const breathe = Math.sin(t * 2.6) * 0.8;
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  ellipse(ctx, 0, 3, 30, 7.5, 'rgba(0,0,0,.34)');
  ellipse(ctx, 0, 2, 40, 10, 'rgba(255,180,90,.16)'); // lantern light pool
  // tail curled round the paws, tip flicking
  const flick = Math.sin(t * 3.1) * 4;
  ctx.strokeStyle = '#3c3550'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, -6);
  ctx.quadraticCurveTo(-34, 2, -20, 4 + breathe * 0.4);
  ctx.quadraticCurveTo(-4, 7, 12, 3); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(8, 3.4); ctx.quadraticCurveTo(14, 2.6, 17 + flick * 0.4, -1 + flick * 0.3); ctx.stroke();
  // sitting body: haunch, chest, front legs
  const fur = ctx.createLinearGradient(0, -46, 0, 4);
  fur.addColorStop(0, '#574e73'); fur.addColorStop(1, '#332c47');
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.moveTo(-19, 3);
  ctx.quadraticCurveTo(-24, -24, -8, -38 + breathe);
  ctx.quadraticCurveTo(6, -46 + breathe, 13, -34);
  ctx.quadraticCurveTo(19, -18, 16, 3);
  ctx.quadraticCurveTo(0, 7, -19, 3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(12,8,24,.55)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#efe6ff'; // cream chest blaze
  ctx.beginPath(); ctx.moveTo(2, -36 + breathe);
  ctx.quadraticCurveTo(12, -26, 11, -8); ctx.quadraticCurveTo(6, 2, 1, 3);
  ctx.quadraticCurveTo(-2, -16, 2, -36 + breathe); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#332c47'; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(6, 2); ctx.moveTo(13, -13); ctx.lineTo(13, 2); ctx.stroke();
  ellipse(ctx, 7, 3.4, 5.4, 3, '#efe6ff'); ellipse(ctx, 14, 3.4, 5.4, 3, '#efe6ff');
  // sunset rim down the back
  ctx.strokeStyle = 'rgba(255,190,110,.9)'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(-9, -37 + breathe);
  ctx.quadraticCurveTo(-22, -24, -18, 0); ctx.stroke();
  // head: ears, face, whiskers
  const hy = -48 + breathe;
  ctx.fillStyle = '#4a4266';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 12 - 3, hy - 8);
    ctx.lineTo(s * 13, hy - 22); ctx.lineTo(s * 3, hy - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff9eb5';
    ctx.beginPath(); ctx.moveTo(s * 10.5 - 2, hy - 11);
    ctx.lineTo(s * 11.4, hy - 18.4); ctx.lineTo(s * 5.4, hy - 13.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4266';
  }
  const headG = ctx.createRadialGradient(4, hy - 6, 3, 0, hy, 19);
  headG.addColorStop(0, '#6a5f8c'); headG.addColorStop(1, '#403857');
  ctx.fillStyle = headG;
  ctx.beginPath(); ctx.ellipse(1, hy, 16.5, 14.5, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(12,8,24,.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#efe6ff'; // muzzle
  ctx.beginPath(); ctx.ellipse(7, hy + 6, 8.5, 6, 0, 0, 6.29); ctx.fill();
  for (const ex of [-3, 9]) { // amber eyes with highlights, slow blink
    const blink = (t % 3.7) > 3.55 ? 0.18 : 1;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(ex, hy - 2, 3.4, 4.2 * blink, 0, 0, 6.29); ctx.fill();
    if (blink > 0.5) {
      ctx.fillStyle = '#241a10';
      ctx.beginPath(); ctx.ellipse(ex + 0.6, hy - 2, 1.5, 3.2, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 0.8, hy - 4, 1.1, 0, 6.29); ctx.fill();
    }
  }
  ctx.fillStyle = '#e0527a'; // nose + mouth
  ctx.beginPath(); ctx.moveTo(9.4, hy + 3.4); ctx.lineTo(13.4, hy + 3.4); ctx.lineTo(11.4, hy + 6.2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a4a63'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.arc(9.2, hy + 6.4, 2.6, 0.2, 2.2); ctx.arc(13.8, hy + 6.4, 2.6, 0.9, 2.9); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (const dy of [-1, 2.4]) { ctx.moveTo(13, hy + 4 + dy); ctx.lineTo(24, hy + 2 + dy * 1.7); }
  ctx.stroke();
  // glowing ember collar bell
  ctx.strokeStyle = '#c93b54'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(2, hy + 12, 10.5, 0.35, 2.75); ctx.stroke();
  const bellGlow = ctx.createRadialGradient(11, hy + 19, 1, 11, hy + 19, 15);
  bellGlow.addColorStop(0, 'rgba(255,209,102,.95)'); bellGlow.addColorStop(1, 'rgba(255,209,102,0)');
  ellipse(ctx, 11, hy + 19, 15, 15, bellGlow);
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(11, hy + 19, 4.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a86e12'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}

export function drawCharacter(ctx, x, y, opts) {
  const {
    color, hat, facing = 1, walkPhase = 0, moving = false, scale = 1,
    lantern = false, sword = false, hurt = false, kind = 'npc',
  } = opts;
  const isMira = kind === 'mira';
  const isPlayer = kind === 'player';
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(walkPhase * 0.4) * 1.6;
  const swing = moving ? Math.sin(walkPhase) * 13 : Math.sin(walkPhase * 0.4) * 2.4;
  const sway = Math.sin(walkPhase * 0.9) * 0.07;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(facing * scale, scale);
  // ground shadow + warm pool where their lantern light lands
  ellipse(ctx, 2, 36 + bob, 33, 8.5, 'rgba(0,0,0,.36)');
  ellipse(ctx, 2, 35 + bob, 24, 6, 'rgba(0,0,0,.30)');
  if (lantern || isPlayer) ellipse(ctx, 14, 35 + bob, 46, 11, 'rgba(255,180,90,.20)');

  // flowing cloak behind the player, scarf tail streaming with it
  if (isPlayer) {
    const cape = ctx.createLinearGradient(0, -36, 0, 30);
    cape.addColorStop(0, shade(color, -58)); cape.addColorStop(1, shade(color, -96));
    ctx.fillStyle = cape;
    const flutter = Math.sin(walkPhase * 1.3) * 3.4;
    ctx.beginPath(); ctx.moveTo(-6, -34);
    ctx.quadraticCurveTo(-30, -22, -33 + flutter, 6);
    ctx.quadraticCurveTo(-35 + flutter, 22, -26, 30);
    ctx.quadraticCurveTo(-19, 23, -14, 30);
    ctx.quadraticCurveTo(-8, 22, -4, 27);
    ctx.quadraticCurveTo(-2, 2, -4, -30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,110,.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-29 + flutter * 0.7, -12);
    ctx.quadraticCurveTo(-34 + flutter, 8, -26, 28); ctx.stroke();
    ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-8, -30);
    ctx.quadraticCurveTo(-24, -26 + flutter, -31, -14 + flutter); ctx.stroke();
  }
  // Mira's long hair falls behind her dress before anything else
  if (isMira) {
    const hair = ctx.createLinearGradient(0, -62, 0, 6);
    hair.addColorStop(0, '#6e3a5c'); hair.addColorStop(1, '#46233c');
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.moveTo(-13, -56);
    ctx.quadraticCurveTo(-24, -34, -21, -8);
    ctx.quadraticCurveTo(-22, 4, -15, 8);
    ctx.quadraticCurveTo(-12, -2, -10, 6);
    ctx.quadraticCurveTo(-6, -18, -7, -44);
    ctx.quadraticCurveTo(-8, -56, -13, -56); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,190,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -40); ctx.quadraticCurveTo(-21, -18, -17, 2); ctx.stroke();
  }

  // legs, boots (shoes peek from under Mira's hem)
  ctx.lineCap = 'round';
  if (!isMira) {
    ctx.strokeStyle = '#2c3a52'; ctx.lineWidth = 10.5;
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(-6 + swing, 31); ctx.stroke();
    ctx.strokeStyle = '#3a4c6c';
    ctx.beginPath(); ctx.moveTo(7, 10); ctx.lineTo(7 - swing, 31); ctx.stroke();
    for (const bx of [-6 + swing, 7 - swing]) {
      ctx.fillStyle = '#4a2e18'; roundRect(ctx, bx - 5.5, 24, 11.5, 8, 3); ctx.fill(); // cuff
      ctx.fillStyle = '#6b4423';
      ctx.beginPath(); ctx.moveTo(bx - 5, 36); ctx.lineTo(bx - 5, 30);
      ctx.quadraticCurveTo(bx + 4, 29, bx + 10, 33); ctx.quadraticCurveTo(bx + 11, 36, bx + 6, 36);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,110,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx + 3, 30.4); ctx.quadraticCurveTo(bx + 9, 32.6, bx + 9.6, 34.6); ctx.stroke();
    }
  } else {
    for (const bx of [-11, 10]) {
      ctx.fillStyle = '#7c2d4e';
      ctx.beginPath(); ctx.moveTo(bx - 5, 36); ctx.lineTo(bx - 4, 29);
      ctx.quadraticCurveTo(bx + 5, 28, bx + 10, 33); ctx.quadraticCurveTo(bx + 10, 36, bx + 5, 36);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(bx + 6, 30.5, 2.2, 0, 6.29); ctx.fill();
    }
  }

  // body: Mira's flared ferrymaster dress, or a shaded tunic/cloak
  const g = ctx.createLinearGradient(-18, -34, 20, 24);
  g.addColorStop(0, shade(color, 26)); g.addColorStop(0.55, hurt ? '#ff6b6b' : color);
  g.addColorStop(1, shade(color, -46));
  ctx.fillStyle = g;
  if (isMira) {
    ctx.beginPath(); ctx.moveTo(-11, -31);
    ctx.quadraticCurveTo(-15, -12, -17, 2);
    ctx.quadraticCurveTo(-26, 20, -28, 31);
    ctx.quadraticCurveTo(-14, 26, 0, 30);
    ctx.quadraticCurveTo(15, 26, 28, 31);
    ctx.quadraticCurveTo(25, 16, 17, 0);
    ctx.quadraticCurveTo(14, -16, 11, -31);
    ctx.quadraticCurveTo(0, -35, -11, -31); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,20,45,.55)'; ctx.lineWidth = 2.6; ctx.stroke();
    // cream apron with a stitched pocket, hem trim with gold dots
    ctx.fillStyle = '#fff1dc';
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(10, -6);
    ctx.quadraticCurveTo(15, 12, 17, 26); ctx.quadraticCurveTo(0, 22, -16, 26);
    ctx.quadraticCurveTo(-13, 10, -9, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(160,90,70,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffe3c2'; roundRect(ctx, -6, 8, 13, 11, 3); ctx.fill();
    ctx.strokeStyle = '#e0527a'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(7, 12); ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26.5, 28.6);
    ctx.quadraticCurveTo(-13, 23.6, 0, 27.6); ctx.quadraticCurveTo(14, 23.6, 26.5, 28.6); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    for (const dx of [-19, -7, 6, 18]) { ctx.beginPath(); ctx.arc(dx, 25.6 - Math.abs(dx) * 0.06, 1.9, 0, 6.29); ctx.fill(); }
    // collar + brooch
    ctx.fillStyle = '#fff1dc';
    ctx.beginPath(); ctx.moveTo(-9, -32); ctx.quadraticCurveTo(0, -24, 10, -32);
    ctx.quadraticCurveTo(0, -28.5, -9, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(1, -27.5, 3.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e0527a'; ctx.beginPath(); ctx.arc(1, -27.5, 1.8, 0, 6.29); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(-18, 21);
    ctx.quadraticCurveTo(-21, -16, -10, -31); ctx.lineTo(12, -31);
    ctx.quadraticCurveTo(21, -14, 18, 21);
    ctx.quadraticCurveTo(0, 28, -18, 21); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,16,30,.5)'; ctx.lineWidth = 2.6; ctx.stroke();
    // shaded side panel + chest strap with a brass ring
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.moveTo(-18, 21); ctx.quadraticCurveTo(-21, -16, -10, -31);
    ctx.lineTo(-3, -31); ctx.quadraticCurveTo(-9, 0, -7, 24);
    ctx.quadraticCurveTo(-13, 24, -18, 21); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-11, -27); ctx.lineTo(13, 2); ctx.stroke();
    ctx.strokeStyle = '#f4c542'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(2, -13, 3.1, 0, 6.29); ctx.stroke();
    // tunic hem stitching
    ctx.strokeStyle = 'rgba(255,233,168,.75)'; ctx.lineWidth = 2; ctx.setLineDash([4, 3.4]);
    ctx.beginPath(); ctx.moveTo(-16.5, 17.5); ctx.quadraticCurveTo(0, 23.5, 16.5, 17.5); ctx.stroke();
    ctx.setLineDash([]);
  }
  // sunset rim light down the sun side
  ctx.strokeStyle = 'rgba(255,196,116,.95)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath();
  if (isMira) { ctx.moveTo(11.5, -29); ctx.quadraticCurveTo(16, -8, 24, 22); }
  else { ctx.moveTo(13, -29); ctx.quadraticCurveTo(20.5, -12, 17.5, 18); }
  ctx.stroke();
  // belt, buckle, satchel with flap + scroll (player/NPC) or sash (Mira)
  if (isMira) {
    ctx.fillStyle = '#7c2d4e'; ctx.fillRect(-14.5, -9, 29, 7.5);
    ctx.fillStyle = '#ffd166'; roundRect(ctx, -3.5, -9.6, 9, 8.6, 2); ctx.fill();
    ctx.fillStyle = '#7c2d4e'; roundRect(ctx, -1.4, -7.6, 4.8, 4.6, 1.4); ctx.fill();
  } else {
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-16, 3, 33, 8);
    ctx.fillStyle = '#f4c542'; roundRect(ctx, -3.5, 2.4, 9.5, 9.2, 2); ctx.fill();
    ctx.fillStyle = '#5a3a1e'; roundRect(ctx, -1.2, 4.6, 4.9, 4.8, 1.4); ctx.fill();
    ctx.fillStyle = '#8a5a2b'; roundRect(ctx, -26, -4, 16, 19, 4.5); ctx.fill();
    ctx.strokeStyle = 'rgba(40,22,8,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#a9713f'; roundRect(ctx, -26, -4, 16, 8, 4); ctx.fill();
    ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.arc(-18, 5.5, 2.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff1dc'; roundRect(ctx, -24.5, -11, 5, 9, 2.4); ctx.fill(); // scroll
    ctx.strokeStyle = '#c9a166'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = '#57b98a'; ctx.lineWidth = 2.6; // herb sprig
    ctx.beginPath(); ctx.moveTo(-14, -3); ctx.quadraticCurveTo(-12, -10, -8.5, -12); ctx.stroke();
    ctx.fillStyle = '#7fe7a8'; ctx.beginPath(); ctx.arc(-8.5, -12.4, 2.6, 0, 6.29); ctx.fill();
  }

  // arms: back arm swings low; front arm lifts to carry light
  const sleeve = shade(color, -18);
  ctx.lineCap = 'round';
  ctx.strokeStyle = sleeve; ctx.lineWidth = 9.5;
  ctx.beginPath(); ctx.moveTo(-12, -21); ctx.quadraticCurveTo(-20, -10, -21 - swing * 0.45, 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,220,.9)'; ctx.lineWidth = 4; // cuff
  ctx.beginPath(); ctx.moveTo(-20.6 - swing * 0.42, -2.4); ctx.lineTo(-21 - swing * 0.45, 1); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(-21.4 - swing * 0.45, 4.6, 5.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,.45)'; ctx.lineWidth = 1.6; ctx.stroke();

  const carrying = lantern || isPlayer;
  const handX = carrying ? 30 : 23 + swing * 0.45;
  const handY = carrying ? -16 : 1;
  ctx.strokeStyle = sleeve; ctx.lineWidth = 9.5;
  ctx.beginPath(); ctx.moveTo(13, -21);
  ctx.quadraticCurveTo(23, -20, handX, handY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,220,.9)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(handX - 3.4, handY + 0.6); ctx.lineTo(handX - 0.6, handY); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(handX + 1, handY, 5.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,.45)'; ctx.lineWidth = 1.6; ctx.stroke();

  if (isPlayer) {
    // lantern staff planted ahead, curved hook, ribbon, hanging lantern
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(35, 35); ctx.lineTo(31.5, -52);
    ctx.quadraticCurveTo(31, -66, 42, -66); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,196,116,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(33.4, 30); ctx.lineTo(31, -48); ctx.stroke();
    ctx.strokeStyle = '#e0527a'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(32, -44);
    ctx.quadraticCurveTo(22, -38 + sway * 40, 17, -28 + sway * 60); ctx.stroke();
    ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(42, -66); ctx.lineTo(42 + sway * 30, -63); ctx.stroke();
    drawLanternProp(ctx, 42 + sway * 34, -47, 0.98, sway);
  } else if (lantern) {
    // held high by its ring, light spilling over the dress
    ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(handX + 1, handY - 2); ctx.lineTo(handX + 7 + sway * 26, handY + 4); ctx.stroke();
    drawLanternProp(ctx, handX + 8 + sway * 30, handY + 21, 0.9, sway);
  } else if (sword) {
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(handX + 1, handY); ctx.lineTo(handX + 25, handY - 26); ctx.stroke();
    ctx.strokeStyle = '#f4c542'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(handX - 3, handY + 4); ctx.lineTo(handX + 5, handY - 5); ctx.stroke();
  }

  // head: shaded skin, ear, expressive 3/4 face, blush
  const skin = ctx.createRadialGradient(6, -50, 3, 1, -43, 17);
  skin.addColorStop(0, '#ffd9b0'); skin.addColorStop(1, '#eda97a');
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(1, -43, 15, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f2b98c'; ctx.beginPath(); ctx.arc(-12.6, -42, 3.8, 0, 6.29); ctx.fill();
  ellipse(ctx, 10.5, -37.5, 4.6, 2.9, 'rgba(255,130,150,.55)'); // blush
  ellipse(ctx, -6.5, -37.5, 3.8, 2.5, 'rgba(255,130,150,.4)');
  const blink = (walkPhase % 4.3) > 4.14 ? 0.16 : 1;
  for (const ex of [-3.5, 7.5]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(ex, -44.5, 3.1, 3.9 * blink, 0, 0, 6.29); ctx.fill();
    if (blink > 0.5) {
      ctx.fillStyle = isMira ? '#5c2a4a' : '#26324a';
      ctx.beginPath(); ctx.ellipse(ex + 0.9, -44.3, 1.95, 2.9, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.2, -45.8, 0.95, 0, 6.29); ctx.fill();
    }
  }
  ctx.strokeStyle = '#4a2e1c'; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; // brows
  ctx.beginPath(); ctx.moveTo(-6.6, -50.6); ctx.quadraticCurveTo(-3.4, -52.4, -0.4, -50.8);
  ctx.moveTo(4.4, -50.8); ctx.quadraticCurveTo(7.6, -52.6, 10.8, -50.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,95,55,.8)'; ctx.lineWidth = 1.8; // nose
  ctx.beginPath(); ctx.moveTo(4.6, -42); ctx.quadraticCurveTo(6.4, -39.6, 4.4, -38.6); ctx.stroke();
  ctx.strokeStyle = '#8a4632'; ctx.lineWidth = 2.3; // smile
  ctx.beginPath(); ctx.arc(3.6, -37.8, 4.6, 0.35, 2.25); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.beginPath(); ctx.arc(3.6, -36.4, 2.7, 0.5, 2.6); ctx.fill();

  if (isMira) {
    // swept hair, side lock, bun with a harbour flower, gold band
    ctx.fillStyle = '#5c2f4e';
    ctx.beginPath(); ctx.moveTo(-14, -46);
    ctx.quadraticCurveTo(-15, -62, 0, -63);
    ctx.quadraticCurveTo(15, -62, 15.5, -47);
    ctx.quadraticCurveTo(9, -55, 0, -54.5);
    ctx.quadraticCurveTo(-9, -55, -14, -46); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(13.5, -52); // front side lock
    ctx.quadraticCurveTo(18, -38, 15.5, -24);
    ctx.quadraticCurveTo(12.5, -30, 12, -42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-11, -60, 7.6, 0, 6.29); ctx.fill(); // bun
    ctx.strokeStyle = 'rgba(255,170,190,.6)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(-11, -60, 5.2, 2.6, 5.4); ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; // headband
    ctx.beginPath(); ctx.arc(1, -47, 14.6, 3.55, 5.95); ctx.stroke();
    for (let i = 0; i < 5; i++) { // flower pin
      const a = i / 5 * 6.29;
      ellipse(ctx, -16.5 + Math.cos(a) * 3.6, -64 + Math.sin(a) * 3.6, 3.1, 3.1, '#ff8fab');
    }
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-16.5, -64, 2.5, 0, 6.29); ctx.fill();
  } else {
    // hair tuft under a wide-brim hat with band + feather
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath(); ctx.moveTo(-13, -48);
    ctx.quadraticCurveTo(-6, -56, 3, -54.5);
    ctx.quadraticCurveTo(13, -54, 15, -47);
    ctx.quadraticCurveTo(8, -51, 1, -50.4);
    ctx.quadraticCurveTo(-8, -51, -13, -48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hat;
    ellipse(ctx, 1, -55, 23, 7, hat);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(1, -55, 23, 7, 0, 0.15, 3.0); ctx.stroke();
    const crown = ctx.createLinearGradient(-13, -80, 16, -54);
    crown.addColorStop(0, shade(hat, 34)); crown.addColorStop(1, shade(hat, -26));
    ctx.fillStyle = crown;
    ctx.beginPath(); ctx.moveTo(-13.5, -55);
    ctx.quadraticCurveTo(-11, -79, 1, -80);
    ctx.quadraticCurveTo(14, -79, 15.5, -55);
    ctx.quadraticCurveTo(1, -50.5, -13.5, -55); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = isPlayer ? '#e0527a' : '#ffd166'; // hat band
    ctx.beginPath(); ctx.moveTo(-13.2, -58.5);
    ctx.quadraticCurveTo(1, -53.8, 15.2, -58.5); ctx.lineTo(15.4, -54.6);
    ctx.quadraticCurveTo(1, -50, -13.4, -54.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(12.5, -56.5, 3.4, 0, 6.29); ctx.fill();
    if (isPlayer) { // teal feather
      ctx.fillStyle = '#2ec4b6';
      ctx.beginPath(); ctx.moveTo(13, -62);
      ctx.quadraticCurveTo(26, -82, 31, -88);
      ctx.quadraticCurveTo(30, -72, 18, -58); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#177e74'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(14.5, -61); ctx.quadraticCurveTo(24, -76, 29.5, -86); ctx.stroke();
    }
    // scarf wrap at the neck
    ctx.fillStyle = '#ff8fab'; roundRect(ctx, -11.5, -32.5, 26, 8.5, 4.2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.16)'; roundRect(ctx, -11.5, -27.5, 26, 3.4, 1.7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,230,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -31); ctx.lineTo(12, -31); ctx.stroke();
  }
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawEmberStag(ctx, x, y, facing, phase, moving, rider, scale = 1.62) { // v7 bigger stag
  const bob = moving ? Math.abs(Math.sin(phase)) * 7 : Math.sin(phase * 0.35) * 2;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(facing * scale, scale);
  ellipse(ctx, 0, 54 + bob, 74, 13, 'rgba(0,0,0,.36)');
  ellipse(ctx, 6, 53 + bob, 88, 15, 'rgba(255,180,90,.16)'); // lantern pool
  const legSwing = moving ? Math.sin(phase) * 26 : 0;
  // far legs darker, near legs lit — joints, fetlocks, hooves
  const legs = [
    [-30, 20, -36 + legSwing * 0.8, '#5c3d22'], [42, 18, 50 - legSwing * 0.8, '#5c3d22'],
    [-44, 22, -50 - legSwing, '#7a5230'], [30, 22, 38 + legSwing, '#7a5230'],
  ];
  ctx.lineCap = 'round';
  for (const [hx, hy, fx, col] of legs) {
    const kneeX = (hx + fx) / 2 + (hx < 0 ? -5 : 6);
    ctx.strokeStyle = col; ctx.lineWidth = 11.5;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kneeX, 38); ctx.stroke();
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(kneeX, 38); ctx.lineTo(fx, 52); ctx.stroke();
    ctx.fillStyle = '#33241a'; // hoof
    ctx.beginPath(); ctx.moveTo(fx - 6, 56); ctx.lineTo(fx - 5, 49);
    ctx.lineTo(fx + 7, 49); ctx.lineTo(fx + 8, 56); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,116,.75)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(kneeX + 4, 40); ctx.lineTo(fx + 4.5, 50); ctx.stroke();
  }
  // flame tail, layered
  const tailWave = Math.sin(phase * 1.4) * 5;
  for (const [col, w, dy] of [['#e85d2a', 13, 0], ['#ff9e57', 9, -3], ['#ffd166', 5, -6]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(-58, -10 + dy * 0.4);
    ctx.quadraticCurveTo(-84 + tailWave, 6 + dy, -74 + tailWave * 1.4, 34 + dy); ctx.stroke();
  }
  // body with belly light, haunch + shoulder shading
  const body = ctx.createLinearGradient(0, -36, 0, 32);
  body.addColorStop(0, '#c0834c'); body.addColorStop(0.55, '#a9713f'); body.addColorStop(1, '#7a4f28');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(2, 2, 63, 32, -0.04, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(46,26,12,.55)'; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.fillStyle = 'rgba(255,226,180,.5)'; // pale belly
  ctx.beginPath(); ctx.ellipse(4, 17, 46, 15, 0, 0.25, 2.9); ctx.fill();
  ctx.strokeStyle = 'rgba(90,52,24,.45)'; ctx.lineWidth = 3; // haunch curve
  ctx.beginPath(); ctx.arc(-36, 2, 24, -1.15, 1.25); ctx.stroke();
  ctx.beginPath(); ctx.arc(38, 0, 22, 1.9, 4.4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,140,.95)'; ctx.lineWidth = 3.4; // top rim
  ctx.beginPath(); ctx.ellipse(2, 2, 61, 30.5, -0.04, 3.6, 5.9); ctx.stroke();
  // glowing ember spots with halos
  for (const [sx, sy, r] of [[-38, -14, 5.5], [-16, 8, 4.6], [16, -16, 5.2], [38, 6, 4.2], [-2, -6, 3.6]]) {
    const halo = ctx.createRadialGradient(sx, sy, 1, sx, sy, r * 2.6);
    halo.addColorStop(0, 'rgba(255,190,100,.95)'); halo.addColorStop(1, 'rgba(255,140,60,0)');
    ellipse(ctx, sx, sy, r * 2.6, r * 2.6, halo);
    ctx.fillStyle = '#ffe1a8'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.62, 0, 6.29); ctx.fill();
  }
  // patterned saddle blanket with diamond trim + tassels, under the saddle
  ctx.fillStyle = '#8e2f56';
  ctx.beginPath(); ctx.moveTo(-34, -27); ctx.lineTo(30, -29);
  ctx.quadraticCurveTo(36, -6, 33, 12);
  ctx.quadraticCurveTo(0, 20, -31, 12);
  ctx.quadraticCurveTo(-37, -8, -34, -27); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#ffd166';
  for (const dx of [-22, -8, 6, 20]) { // diamonds
    ctx.beginPath(); ctx.moveTo(dx, -2); ctx.lineTo(dx + 5.5, 4.5);
    ctx.lineTo(dx, 11); ctx.lineTo(dx - 5.5, 4.5); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) { // tassels
    const tx = -27 + i * 9.6;
    ctx.beginPath(); ctx.moveTo(tx, 14.5); ctx.lineTo(tx + Math.sin(phase * 2 + i) * 1.6, 22); ctx.stroke();
    ctx.fillStyle = '#e0527a'; ctx.beginPath(); ctx.arc(tx, 23.4, 2.3, 0, 6.29); ctx.fill();
  }
  // leather saddle, pommel, girth strap
  ctx.fillStyle = '#5a3a1e'; roundRect(ctx, -25, -38, 52, 17, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,6,.6)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#7a5230'; roundRect(ctx, -25, -38, 52, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.arc(24, -39, 5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a86e12'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = '#4a2e18'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(14, -24); ctx.quadraticCurveTo(20, 2, 15, 26); ctx.stroke();
  // rolled bedroll behind the saddle
  ctx.fillStyle = '#2e7d74'; roundRect(ctx, -44, -34, 17, 24, 7); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-44, -26); ctx.lineTo(-27, -26); ctx.moveTo(-44, -17); ctx.lineTo(-27, -17); ctx.stroke();

  // neck + flame mane tufts
  ctx.fillStyle = '#96633a';
  ctx.beginPath(); ctx.moveTo(36, -16); ctx.lineTo(64, -60); ctx.lineTo(88, -52);
  ctx.lineTo(58, 10); ctx.quadraticCurveTo(44, 2, 36, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,26,12,.45)'; ctx.lineWidth = 2.4; ctx.stroke();
  const maneCols = ['#e85d2a', '#ff7b3d', '#ffb703'];
  for (let i = 0; i < 6; i++) {
    const t = i / 5, mx = 44 + t * 26, my = -24 - t * 40;
    const flick = Math.sin(phase * 2.2 + i * 1.7) * 3;
    ctx.fillStyle = maneCols[i % 3];
    ctx.beginPath(); ctx.moveTo(mx, my + 8);
    ctx.quadraticCurveTo(mx - 13, my - 4 + flick, mx - 16, my - 18 + flick);
    ctx.quadraticCurveTo(mx - 4, my - 10, mx + 5, my - 4);
    ctx.quadraticCurveTo(mx + 6, my + 4, mx, my + 8); ctx.closePath(); ctx.fill();
  }
  // head: shaped skull, muzzle, ear, eye, nostril, bridle + bell
  ctx.fillStyle = '#a9713f';
  ctx.beginPath(); ctx.moveTo(62, -66);
  ctx.quadraticCurveTo(84, -76, 98, -64);
  ctx.quadraticCurveTo(112, -56, 110, -46);
  ctx.quadraticCurveTo(102, -38, 88, -40);
  ctx.quadraticCurveTo(70, -42, 62, -54); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,26,12,.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#d9a86c'; // muzzle
  ctx.beginPath(); ctx.ellipse(101, -47, 12, 8.5, 0.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.ellipse(108, -49, 3.2, 2.4, 0.4, 0, 6.29); ctx.fill(); // nostril
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.2; // gentle mouth
  ctx.beginPath(); ctx.arc(102, -41.5, 5, 0.5, 2.2); ctx.stroke();
  ellipse(ctx, 92, -53, 5.4, 3.4, 'rgba(255,150,130,.5)'); // cheek warmth
  ctx.fillStyle = '#8a5a30'; // ear
  ctx.beginPath(); ctx.moveTo(64, -64); ctx.quadraticCurveTo(50, -72, 46, -60);
  ctx.quadraticCurveTo(54, -52, 64, -54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a2a2';
  ctx.beginPath(); ctx.moveTo(61, -62); ctx.quadraticCurveTo(53, -67, 50.5, -60);
  ctx.quadraticCurveTo(55, -55.5, 61, -56.5); ctx.closePath(); ctx.fill();
  const blink = (phase % 4.6) > 4.45 ? 0.16 : 1;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(84, -60, 4.6, 5.4 * blink, 0, 0, 6.29); ctx.fill();
  if (blink > 0.5) {
    ctx.fillStyle = '#3a2110';
    ctx.beginPath(); ctx.ellipse(85.4, -59.8, 2.9, 4.2, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(85.4, -59.8, 1.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(84.2, -62, 1.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#3a2110'; ctx.lineWidth = 2; ctx.lineCap = 'round'; // lashes
    ctx.beginPath(); ctx.moveTo(88.6, -64); ctx.lineTo(92, -66.4);
    ctx.moveTo(87.4, -65.4); ctx.lineTo(90, -68.6); ctx.stroke();
  }
  ctx.strokeStyle = '#7c2d4e'; ctx.lineWidth = 4.4; // bridle strap
  ctx.beginPath(); ctx.moveTo(72, -70); ctx.quadraticCurveTo(88, -52, 98, -42); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(82, -49, 4.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a86e12'; ctx.lineWidth = 1.8; ctx.stroke();

  // great branching antlers, lanterns swinging from the tines
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const bx = 70 + s * 8;
    ctx.strokeStyle = s < 0 ? '#c9b48f' : '#efe3c8';
    ctx.lineWidth = s < 0 ? 5 : 6.4;
    ctx.beginPath();
    ctx.moveTo(bx, -72);
    ctx.quadraticCurveTo(bx - 12 + s * 4, -102, bx - 34 + s * 6, -120);
    ctx.moveTo(bx - 6 + s * 2, -90); ctx.quadraticCurveTo(bx - 20, -100, bx - 30, -112);
    ctx.moveTo(bx - 14 + s * 3, -104); ctx.quadraticCurveTo(bx - 12, -118, bx - 6 + s * 4, -130);
    ctx.moveTo(bx - 24 + s * 5, -114); ctx.quadraticCurveTo(bx - 36, -120, bx - 44 + s * 4, -132);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,196,116,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx + 2, -74);
    ctx.quadraticCurveTo(bx - 9 + s * 4, -100, bx - 30 + s * 6, -117); ctx.stroke();
  }
  // three little lanterns on strings from the near antler
  const hangs = [[40, -118, 0.62], [56, -106, 0.52], [28, -96, 0.46]];
  hangs.forEach(([hx, hy, hs], i) => {
    const swingA = Math.sin(phase * 1.8 + i * 2.1) * 0.13;
    const lx = hx + Math.sin(swingA) * 20, ly = hy + 21;
    ctx.strokeStyle = 'rgba(58,38,20,.85)'; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(lx, ly - 15 * hs); ctx.stroke();
    drawLanternProp(ctx, lx, ly, hs, swingA);
  });
  ctx.restore();
  if (rider) {
    drawCharacter(ctx, x - facing * 4, y - 108 - bob, {
      color: '#2e8fb8', hat: '#173f5f', facing, walkPhase: phase, moving: false,
      scale: 1.62, lantern: true, sword: false, kind: 'player',
    });
  }
}

export function drawSkiff(ctx, x, y, facing, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.8) * 4); ctx.scale(facing, 1);
  // reflection first: sail and hull echoed, wobbling, on the sunset water
  ctx.fillStyle = 'rgba(255,240,210,.22)';
  ctx.beginPath(); ctx.moveTo(4, 40);
  ctx.quadraticCurveTo(66 + Math.sin(t * 2.2) * 7, 88, 6, 128);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(60,38,24,.32)';
  ctx.beginPath(); ctx.ellipse(0, 46, 80, 12, 0, 0, 6.29); ctx.fill();
  ellipse(ctx, 0, 30, 86, 13, 'rgba(255,255,255,.35)');
  ctx.fillStyle = '#7a4f28';
  ctx.beginPath(); ctx.moveTo(-84, 8); ctx.lineTo(84, 8); ctx.lineTo(56, 34); ctx.lineTo(-52, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9713f'; ctx.fillRect(-84, 0, 168, 12);
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -112); ctx.stroke();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.moveTo(4, -110); ctx.quadraticCurveTo(74, -64, 6, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(122,79,40,.6)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ff8fab';
  ctx.beginPath(); ctx.moveTo(0, -112); ctx.lineTo(38, -102); ctx.lineTo(0, -92); ctx.closePath(); ctx.fill();
  ctx.font = '28px serif'; ctx.textAlign = 'center'; ctx.fillText('🏮', -70, -6); ctx.fillText('🏮', 70, -6);
  ctx.restore();
}

export function drawEnemy(ctx, e, cam, t) {
  if (!e.alive) return;
  const x = e.x - cam.x, y = e.y - cam.y + Math.sin(t * 3 + e.x) * 5;
  if (x < -80 || y < -100 || x > 1360 || y > 820) return;
  ellipse(ctx, x, y + 30, 28, 8, 'rgba(0,0,0,.3)');
  const flash = e.hitFlash > 0;
  if (e.kind === 'thorn') {
    ctx.fillStyle = flash ? '#fff' : '#2f6b2f';
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.28;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 34); ctx.lineTo(x + Math.cos(a + 0.5) * 18, y + Math.sin(a + 0.5) * 16); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = flash ? '#ffe45e' : '#57b93c'; ctx.beginPath(); ctx.arc(x, y, 21, 0, 6.29); ctx.fill();
  } else if (e.kind === 'husk') {
    ctx.fillStyle = flash ? '#fff' : '#c9a166';
    roundRect(ctx, x - 24, y - 30, 48, 58, 16); ctx.fill();
    ctx.fillStyle = '#8a6a3a'; roundRect(ctx, x - 24, y - 6, 48, 10, 5); ctx.fill(); roundRect(ctx, x - 24, y + 12, 48, 10, 5); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 48);
    glow.addColorStop(0, 'rgba(184,241,204,.95)'); glow.addColorStop(1, 'rgba(184,241,204,0)');
    ellipse(ctx, x, y, 48, 48, glow);
    ctx.fillStyle = flash ? '#fff' : '#d8ffe9'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#1c2430';
  ctx.beginPath(); ctx.arc(x - 7, y - 4, 3.4, 0, 6.29); ctx.arc(x + 8, y - 4, 3.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#1c2430'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y + 9, 6, 3.4, 6.0); ctx.stroke();
  // enemy health bar + name, labelled like everything else
  ctx.fillStyle = 'rgba(9,16,28,.82)'; roundRect(ctx, x - 42, y - 62, 84, 26, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(e.name, x, y - 50);
  ctx.fillStyle = '#3a4356'; roundRect(ctx, x - 34, y - 46, 68, 6, 3); ctx.fill();
  ctx.fillStyle = '#ff5d5d'; roundRect(ctx, x - 34, y - 46, 68 * Math.max(0, e.hp / e.maxHp), 6, 3); ctx.fill();
}

export function drawDayWeather(ctx, state) {
  drawDuskGodRaysStarsMotes(ctx, state);
  const day = state.dayTime; // 0 dawn, .5 noon, 1 midnight-ish
  const dusk = Math.max(0, 1 - Math.abs(day - 0.78) * 4);
  const night = Math.max(0, (day - 0.82) * 4) + Math.max(0, (0.08 - day) * 6);
  if (dusk > 0) { ctx.fillStyle = `rgba(255,122,61,${0.13 * dusk})`; ctx.fillRect(0, 0, 1280, 720); }
  if (night > 0) { ctx.fillStyle = `rgba(10,18,48,${Math.min(0.42, night * 0.4)})`; ctx.fillRect(0, 0, 1280, 720); }
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,225,255,.65)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 97 + state.time * 420) % 1340 - 30;
      const y = (i * 61 + state.time * 640) % 760 - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 20);
    }
    ctx.stroke();
  }
  if (state.weather === 'mist') {
    for (let i = 0; i < 6; i++) {
      const y = 90 + i * 110 + Math.sin(state.time * 0.4 + i) * 18;
      const g = ctx.createLinearGradient(0, y - 42, 0, y + 42);
      g.addColorStop(0, 'rgba(230,245,240,0)'); g.addColorStop(0.5, 'rgba(230,245,240,.30)'); g.addColorStop(1, 'rgba(230,245,240,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 42, 1280, 84);
    }
  }
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(5,10,20,.38)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, 1280, 720);
}
