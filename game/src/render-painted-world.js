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
  const spots = [[state.player.x - cam.x, state.player.y - cam.y - 128]];
  if (state.nearNpc) spots.push([state.nearNpc.x - cam.x, state.nearNpc.y - cam.y - 112]);
  if (!state.player.mounted) spots.push([state.stag.x - cam.x, state.stag.y - cam.y - 156]);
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
      if (y < 150 || (x > 1010 && y < 200)) continue;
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

export function drawCharacter(ctx, x, y, opts) {
  const { color, hat, facing = 1, walkPhase = 0, moving = false, scale = 1, lantern = false, sword = false, hurt = false } = opts;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(walkPhase * 0.4) * 1.6;
  const swing = moving ? Math.sin(walkPhase) * 13 : 0;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(facing * scale, scale);
  ellipse(ctx, 0, 34 + bob, 24, 7, 'rgba(0,0,0,.32)');
  // legs + boots
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-6 + swing, 32); ctx.moveTo(7, 12); ctx.lineTo(7 - swing, 32); ctx.stroke();
  ctx.fillStyle = '#5a3a22';
  ellipse(ctx, -6 + swing + 3, 34, 8, 4.5, '#5a3a22'); ellipse(ctx, 7 - swing + 3, 34, 8, 4.5, '#5a3a22');
  // cloak body
  const g = ctx.createLinearGradient(0, -34, 0, 22);
  g.addColorStop(0, color); g.addColorStop(1, shade(color, -42));
  ctx.fillStyle = hurt ? '#ff6b6b' : g;
  ctx.beginPath(); ctx.moveTo(-17, 20); ctx.quadraticCurveTo(-20, -18, -9, -30); ctx.lineTo(11, -30); ctx.quadraticCurveTo(20, -14, 17, 20); ctx.quadraticCurveTo(0, 27, -17, 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2.4; ctx.stroke();
  // sunset rim light down the sun side of the cloak
  ctx.strokeStyle = 'rgba(255,190,110,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -28); ctx.quadraticCurveTo(20, -12, 16.5, 17); ctx.stroke();
  // belt + satchel
  ctx.fillStyle = '#6b4423'; ctx.fillRect(-15, 4, 31, 7);
  ctx.fillStyle = '#f4c542'; ctx.fillRect(-3, 4, 8, 7);
  ctx.fillStyle = '#8a5a2b'; roundRect(ctx, -24, -2, 15, 17, 4); ctx.fill();
  // arms
  ctx.strokeStyle = shade(color, -24); ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-13, -20); ctx.lineTo(-21 - swing * 0.5, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -20); ctx.lineTo(23 + swing * 0.5, 0); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(-21 - swing * 0.5, 4, 5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(23 + swing * 0.5, 2, 5, 0, 6.29); ctx.fill();
  if (sword) {
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(48, -26); ctx.stroke();
    ctx.strokeStyle = '#f4c542'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 4); ctx.lineTo(28, -5); ctx.stroke();
  }
  if (lantern) {
    const glow = ctx.createRadialGradient(-27, 14, 2, -27, 14, 46);
    glow.addColorStop(0, 'rgba(255,209,102,.95)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ellipse(ctx, -27, 14, 46, 46, glow);
    ctx.font = '24px serif'; ctx.textAlign = 'center'; ctx.fillText('🏮', -27, 22);
  }
  // head + hat + scarf
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(1, -42, 14.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath(); ctx.arc(6, -44, 2.2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(5, -37, 4.5, 0.25, 1.9); ctx.stroke();
  ctx.fillStyle = '#ff8fab'; roundRect(ctx, -11, -31, 25, 8, 4); ctx.fill();
  ctx.fillStyle = hat;
  ellipse(ctx, 1, -54, 21, 6.5, hat);
  ctx.beginPath(); ctx.moveTo(-13, -54); ctx.quadraticCurveTo(0, -78, 15, -54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(14, -58, 4, 0, 6.29); ctx.fill();
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawEmberStag(ctx, x, y, facing, phase, moving, rider, scale = 1.16) {
  const bob = moving ? Math.abs(Math.sin(phase)) * 7 : Math.sin(phase * 0.35) * 2;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(facing * scale, scale);
  ellipse(ctx, 0, 52 + bob, 62, 12, 'rgba(0,0,0,.34)');
  const legSwing = moving ? Math.sin(phase) * 26 : 0;
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-38, 22); ctx.lineTo(-44 + legSwing, 52);
  ctx.moveTo(-22, 24); ctx.lineTo(-16 - legSwing, 52);
  ctx.moveTo(34, 22); ctx.lineTo(42 - legSwing, 52);
  ctx.moveTo(48, 20); ctx.lineTo(54 + legSwing, 52);
  ctx.stroke();
  const body = ctx.createLinearGradient(0, -34, 0, 30);
  body.addColorStop(0, '#a9713f'); body.addColorStop(1, '#7a4f28');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(2, 2, 62, 31, -0.04, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2.6; ctx.stroke();
  // ember spots + glowing mane
  ctx.fillStyle = 'rgba(255,158,87,.9)';
  for (const [sx, sy, r] of [[-30, -8, 6], [-8, 10, 5], [18, -12, 6], [36, 8, 4.5]]) { ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.29); ctx.fill(); }
  ctx.strokeStyle = '#ff7b3d'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(38, -22); ctx.quadraticCurveTo(62, -44, 74, -70); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
  // neck + head + antlers
  ctx.fillStyle = '#96633a';
  ctx.beginPath(); ctx.moveTo(38, -14); ctx.lineTo(66, -58); ctx.lineTo(88, -50); ctx.lineTo(58, 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(84, -58, 24, 15, 0.35, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.arc(88, -64, 3.4, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(104, -50, 4.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#e8dcc3'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(72 + s * 7, -72);
    ctx.quadraticCurveTo(62 + s * 16, -104, 44 + s * 22, -118);
    ctx.moveTo(64 + s * 12, -94); ctx.lineTo(48 + s * 18, -104);
    ctx.moveTo(56 + s * 17, -108); ctx.lineTo(58 + s * 28, -124);
    ctx.stroke();
  }
  // saddle + lantern + tail
  ctx.fillStyle = '#7c2d4e'; roundRect(ctx, -26, -36, 52, 20, 8); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '24px serif'; ctx.textAlign = 'center'; ctx.fillText('🏮', -52, -16);
  ctx.strokeStyle = '#ff9e57'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-58, -8); ctx.quadraticCurveTo(-82, 8, -76, 34); ctx.stroke();
  ctx.restore();
  if (rider) {
    drawCharacter(ctx, x - facing * 2, y - 80 - bob, {
      color: '#2e8fb8', hat: '#173f5f', facing, walkPhase: phase, moving: false, scale: 1.2, lantern: true, sword: true,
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
