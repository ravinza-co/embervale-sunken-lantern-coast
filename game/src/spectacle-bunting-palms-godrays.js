// Spectacle layer: a painted VISTA horizon (sky gradient, sun, two parallax
// mountain ridges, mist) behind every outdoor scene, sunset harbor water
// with a sun-glitter path and lantern reflections, festival bunting and pier
// boats, oasis palms and glass crystals, volcano smoke, glow mushrooms,
// ground texture, dusk god-rays, early stars, drifting cloud shadows, birds
// and fireflies. Deterministic hash keeps texture stable between frames and
// screenshots.
import { biomeAt } from './world-map-biomes-landmarks.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function hash(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r, 0, 0, 6.29); ctx.fill();
}

// --- Vista backdrop -------------------------------------------------------
// The world is a coast under a horizon, not a flat top-down board: a sky
// gradient and low sun, a far ridge and a near ridge scrolling at different
// parallax rates, and a mist band where the ridges meet the playable ground.
// Ridge character follows the biome under the player (pine ridge at the
// harbor/pinewood, mesas in the dunes, the Crown cone, misty marsh hills),
// and the palette follows the day cycle, so dusk at the harbor is a sunset.
function ridgeLine(ctx, offset, baseY, peakMin, peakMax, seed, flatTop) {
  ctx.beginPath();
  ctx.moveTo(-40, baseY + 30);
  const step = 150;
  for (let x = -40; x <= 1340; x += step) {
    const i = Math.floor((x + offset) / step);
    const peak = peakMin + hash(i * 1.37 + seed) * (peakMax - peakMin);
    const px = x - (offset % step);
    if (flatTop) {
      ctx.lineTo(px, baseY - peak);
      ctx.lineTo(px + step * 0.62, baseY - peak);
      ctx.lineTo(px + step, baseY - peak * 0.45);
    } else {
      ctx.lineTo(px + step * 0.5, baseY - peak);
      ctx.lineTo(px + step, baseY - peak * 0.38);
    }
  }
  ctx.lineTo(1340, baseY + 30);
  ctx.closePath();
}

export function drawVistaBackdrop(ctx, state, cam) {
  const day = state.dayTime, t = state.time;
  const dusk = Math.max(0, 1 - Math.abs(day - 0.76) * 3.6);
  const dawn = Math.max(0, 1 - Math.abs(day - 0.1) * 5);
  const warm = Math.max(dusk, dawn * 0.85);
  const night = Math.min(1, Math.max(0, (day - 0.84) * 5) + Math.max(0, (0.05 - day) * 8));
  const biome = biomeAt(state.player.x, state.player.y).id;
  const horizon = 218;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  if (night > 0.5) {
    sky.addColorStop(0, '#141a3d'); sky.addColorStop(0.7, '#2c2a5e'); sky.addColorStop(1, '#5e3a6e');
  } else if (warm > 0.25) {
    sky.addColorStop(0, '#3a2a6e'); sky.addColorStop(0.45, '#a03a6e');
    sky.addColorStop(0.78, '#ff7b4a'); sky.addColorStop(1, '#ffd166');
  } else {
    sky.addColorStop(0, '#5fb2e8'); sky.addColorStop(0.65, '#a8dcf5'); sky.addColorStop(1, '#eaf7ff');
  }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, horizon);
  // sun low on the horizon (moon at night), drifting slowly with parallax
  const sunX = 1005 - (cam.x * 0.02) % 60, sunY = horizon - 52 - (1 - warm) * 46 + night * 30;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 210);
  sunGlow.addColorStop(0, night > 0.5 ? 'rgba(230,238,255,.8)' : `rgba(255,226,150,${0.55 + warm * 0.45})`);
  sunGlow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = sunGlow; ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = night > 0.5 ? '#eef2ff' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, night > 0.5 ? 21 : 30, 0, 6.29); ctx.fill();
  if (night > 0.5) { ctx.fillStyle = '#2c2a5e'; ctx.beginPath(); ctx.arc(sunX + 12, sunY - 6, 18, 0, 6.29); ctx.fill(); }
  // warm-lit cloud bands
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i * 6.1) * 1500 - cam.x * 0.06 - t * 4) % 1560 + 1560) % 1560 - 140;
    const cy = 34 + hash(i * 2.7) * 96, cw = 130 + hash(i * 4.3) * 170;
    ctx.fillStyle = warm > 0.25 ? 'rgba(255,170,140,.5)' : night > 0.5 ? 'rgba(90,100,160,.35)' : 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(cx, cy, cw, 13 + hash(i) * 8, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + cw * 0.4, cy + 9, cw * 0.62, 10, 0, 0, 6.29); ctx.fill();
  }
  // far ridge (slow parallax), then near ridge (faster, darker)
  const far = warm > 0.25 ? 'rgba(94,58,110,.78)' : night > 0.5 ? 'rgba(38,42,84,.9)' : 'rgba(110,150,190,.75)';
  const near = biome === 'dunes'
    ? (warm > 0.25 ? '#8a4a3a' : '#b98a5a')
    : warm > 0.25 ? '#3d2c50' : night > 0.5 ? '#1c2447' : '#3a6b57';
  ctx.fillStyle = far;
  ridgeLine(ctx, cam.x * 0.12, horizon - 6, 62, 128, 11, biome === 'dunes'); ctx.fill();
  // the Sunken Crown cone looms over its own biome
  if (biome === 'crown') {
    const vx = 760 - (cam.x * 0.16) % 300;
    ctx.fillStyle = far;
    ctx.beginPath(); ctx.moveTo(vx - 300, horizon); ctx.lineTo(vx - 52, horizon - 168);
    ctx.lineTo(vx + 58, horizon - 168); ctx.lineTo(vx + 310, horizon); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,107,74,.9)';
    ctx.beginPath(); ctx.ellipse(vx + 3, horizon - 168, 54, 13, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = near;
  ridgeLine(ctx, cam.x * 0.26, horizon + 16, 34, 92, 47, biome === 'dunes'); ctx.fill();
  // pine silhouettes along the near ridge (harbor / pinewood / marsh)
  if (biome !== 'dunes' && biome !== 'crown') {
    ctx.fillStyle = warm > 0.25 ? '#2a1e3e' : night > 0.5 ? '#121a38' : '#2c5545';
    for (let x = -20; x < 1320; x += 46) {
      const i = Math.floor((x + cam.x * 0.26) / 46);
      const hgt = 22 + hash(i * 3.3) * 26;
      const px = x - (cam.x * 0.26) % 46;
      const py = horizon + 8 - hash(i * 1.9) * 26;
      ctx.beginPath(); ctx.moveTo(px, py - hgt); ctx.lineTo(px - 10, py); ctx.lineTo(px + 10, py); ctx.closePath(); ctx.fill();
    }
  }
  // mist where horizon meets ground, so the seam reads as distance
  const mist = ctx.createLinearGradient(0, horizon - 26, 0, horizon + 74);
  mist.addColorStop(0, 'rgba(255,214,170,0)');
  mist.addColorStop(0.45, warm > 0.25 ? 'rgba(255,190,150,.34)' : 'rgba(235,248,255,.4)');
  mist.addColorStop(1, 'rgba(255,214,170,0)');
  ctx.fillStyle = mist; ctx.fillRect(0, horizon - 26, 1280, 100);
}

export function drawBiomeGroundTexture(ctx, state, cam) {
  const step = 92;
  const x0 = Math.floor(cam.x / step) * step, y0 = Math.floor(cam.y / step) * step;
  for (let wx = x0; wx < cam.x + 1400; wx += step) {
    for (let wy = y0; wy < cam.y + 840; wy += step) {
      const h1 = hash(wx * 0.37 + wy * 1.13), h2 = hash(wx * 1.71 - wy * 0.53);
      const x = wx + h1 * 70 - cam.x, y = wy + h2 * 70 - cam.y;
      const biome = biomeAt(wx, wy).id;
      if (biome === 'dunes') {
        ctx.fillStyle = h1 > 0.72 ? 'rgba(127,231,220,.9)' : 'rgba(255,244,200,.75)';
        ctx.save(); ctx.translate(x, y); ctx.rotate(h2 * 3.1); ctx.fillRect(-7, -1.6, 14, 3.2); ctx.restore();
      } else if (biome === 'crown') {
        ctx.fillStyle = h1 > 0.6 ? 'rgba(255,107,74,.75)' : 'rgba(20,14,18,.5)';
        ctx.beginPath(); ctx.arc(x, y, h1 > 0.6 ? 3.4 : 6, 0, 6.29); ctx.fill();
      } else if (biome === 'marsh') {
        glow(ctx, x, y, 20, 'rgba(184,241,204,.45)');
      } else {
        ctx.strokeStyle = h1 > 0.5 ? 'rgba(140,230,160,.8)' : 'rgba(24,80,48,.85)';
        ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath(); ctx.moveTo(x + b * 6, y + 8);
          ctx.quadraticCurveTo(x + b * 9, y - 8, x + b * 13, y - 17 - h2 * 8); ctx.stroke();
        }
        if (h2 > 0.78) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(x + 14, y - 4, 4, 0, 6.29); ctx.fill(); }
      }
    }
  }
}

export function drawWaterSparkleFoamReflections(ctx, state, cam, pools) {
  const t = state.time;
  const dusk = Math.max(0, 1 - Math.abs(state.dayTime - 0.76) * 3.6);
  for (const [x, y, rx, ry] of pools) {
    const sx = x - cam.x, sy = y - cam.y;
    if (sx + rx < 0 || sy + ry < 0 || sx - rx > 1280 || sy - ry > 720) continue;
    const isSea = y > 2200; // the harbor sea: sunset water, not a pond
    if (isSea && dusk > 0.15) {
      // sunset wash: orange at the shore fading to deep indigo
      ctx.save();
      ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0, 0, 6.29); ctx.clip();
      const wash = ctx.createLinearGradient(0, sy - ry, 0, sy + ry);
      wash.addColorStop(0, `rgba(255,160,70,${0.34 * dusk})`);
      wash.addColorStop(0.4, `rgba(255,110,90,${0.18 * dusk})`);
      wash.addColorStop(1, `rgba(20,30,80,${0.3 * dusk})`);
      ctx.fillStyle = wash; ctx.fillRect(sx - rx, sy - ry, rx * 2, ry * 2);
      // sun-glitter path: broken gold dashes widening toward the viewer
      for (let i = 0; i < 150; i++) {
        const u = hash(i * 2.39 + 7);
        const gy = sy - ry * 0.82 + u * ry * 1.72;
        const spread = 30 + u * 190;
        const gx = sx - rx * 0.05 + (hash(i * 5.71) - 0.5) * 2 * spread
          + Math.sin(t * 1.8 + i * 2.1) * 7;
        const len = 16 + hash(i * 8.3) * (26 + u * 56);
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i * 1.93));
        ctx.strokeStyle = i % 4 === 0 ? `rgba(255,252,230,${tw})` : `rgba(255,190,90,${0.85 * tw})`;
        ctx.lineWidth = 2.6 + u * 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(gx - len / 2, gy); ctx.lineTo(gx + len / 2, gy); ctx.stroke();
      }
      ctx.restore();
    }
    // foam shoreline: scalloped white edge where water meets land
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(sx, sy, rx * 0.985, ry * 0.985, 0, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2.2;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.28 + Math.sin(t * 1.4 + i) * 0.02;
      const fx = sx + Math.cos(a) * rx * 0.94, fy = sy + Math.sin(a) * ry * 0.94;
      ctx.beginPath(); ctx.arc(fx, fy, 13 + hash(i * 3.1) * 9, a + 2.2, a + 4.1); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 3.7 + x) * 6.28, r = Math.sqrt(hash(i * 9.1 + y)) * 0.82;
      const gx = sx + Math.cos(a) * rx * r, gy = sy + Math.sin(a) * ry * r;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 1.7));
      ctx.strokeStyle = `rgba(255,246,200,${tw})`; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(gx - 9, gy); ctx.lineTo(gx + 9, gy);
      ctx.moveTo(gx, gy - 5); ctx.lineTo(gx, gy + 5); ctx.stroke();
    }
    if (!isSea) {
      for (let i = 0; i < 6; i++) { // lily pads on lake / oasis / marsh
        const a = hash(i * 5.3 + x * 0.01) * 6.28;
        const gx = sx + Math.cos(a) * rx * 0.62, gy = sy + Math.sin(a) * ry * 0.6;
        ctx.fillStyle = '#2a9d6e'; ctx.beginPath(); ctx.ellipse(gx, gy, 17, 10, 0, 0, 6.29); ctx.fill();
        if (i === 0) { ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(gx, gy - 4, 6, 0, 6.29); ctx.fill(); }
      }
    }
  }
  // lantern + lighthouse reflections: wobbling gold streaks on the sea
  const streak = (wx, wy, len, wdt) => {
    const x = wx - cam.x, y0 = wy - cam.y;
    if (x < -40 || x > 1320 || y0 > 760) return;
    for (let i = 0; i < 9; i++) {
      const u = i / 9, yy = y0 + u * len;
      const wob = Math.sin(t * 2.6 + i * 1.7 + wx) * (3 + u * 9);
      const half = wdt * (0.5 + u * 0.9) * (0.6 + hash(i * 4.7 + wx) * 0.7);
      ctx.strokeStyle = `rgba(255,205,100,${0.75 * (1 - u * 0.75)})`;
      ctx.lineWidth = 3.4 - u * 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + wob - half, yy); ctx.lineTo(x + wob + half, yy); ctx.stroke();
    }
  };
  for (const l of state.lanterns || []) if (l.lit) streak(l.x, Math.max(l.y + 70, 2190), 150, 15);
  streak(300, 2210, 190, 20); // Widow Lighthouse lamp on the water
}

export function drawLandmarkSpectacle(ctx, state, cam) {
  const t = state.time;
  // Harbor festival bunting between the houses and across the pier plaza —
  // the cover signature, strung high so it frames the cast instead of
  // crossing their faces.
  const strings = [
    [[470, 1862], [610, 1822]], [[610, 1822], [700, 1952]], [[470, 1862], [520, 1992]],
    [[392, 1940], [560, 1866]], [[560, 1866], [770, 1926]], [[392, 1940], [470, 1830]],
  ];
  const flagColors = ['#ff8fab', '#ffd166', '#7fe7dc', '#cdb4ff', '#ff9e57'];
  for (const [[ax, ay], [bx, by]] of strings) {
    const x1 = ax - cam.x, y1 = ay - cam.y, x2 = bx - cam.x, y2 = by - cam.y;
    if (Math.max(x1, x2) < -60 || Math.min(x1, x2) > 1340 || Math.max(y1, y2) < -60 || Math.min(y1, y2) > 780) continue;
    const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 44;
    ctx.strokeStyle = 'rgba(43,33,24,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      const qx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
      const qy = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2;
      ctx.fillStyle = flagColors[i % 5];
      ctx.beginPath(); ctx.moveTo(qx - 10, qy); ctx.lineTo(qx + 10, qy); ctx.lineTo(qx, qy + 24); ctx.closePath(); ctx.fill();
      glow(ctx, qx, qy + 30, 17, 'rgba(255,209,102,.95)');
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(qx, qy + 30, 4.4, 0, 6.29); ctx.fill();
    }
  }
  // Glass crystal clusters give the dunes their identity.
  for (const [wx, wy, s] of [[2380, 430, 1.2], [2860, 980, 1], [2520, 1120, 0.8], [3120, 620, 1.1], [3050, 520, 0.9], [2320, 760, 0.7]]) {
    const x = wx - cam.x, y = wy - cam.y;
    if (x < -120 || y < -160 || x > 1400 || y > 880) continue;
    for (const [dx, h, w, c] of [[-30, 74, 20, '#57c8dc'], [0, 118, 26, '#7fe7dc'], [32, 88, 20, '#b8f6ff'], [14, 58, 15, '#3aa8c4']]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x + (dx - w) * s, y + 6);
      ctx.lineTo(x + dx * s, y - h * s); ctx.lineTo(x + (dx + w) * s, y + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.moveTo(x + dx * s, y - h * s);
      ctx.lineTo(x + (dx + w * 0.45) * s, y + 6); ctx.lineTo(x + dx * s, y + 6); ctx.closePath(); ctx.fill();
    }
    glow(ctx, x, y - 50 * s, 95 * s, 'rgba(127,231,220,.38)');
  }
  // Oasis palms frame the mount shot.
  for (const [wx, wy, lean] of [[2505, 700, -1], [2945, 700, 1], [2580, 905, -1], [2890, 900, 1], [2720, 585, 1]]) {
    const x = wx - cam.x, y = wy - cam.y;
    if (x < -160 || y < -220 || x > 1440 || y > 940) continue;
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 26, y - 80, x + lean * 58, y - 148); ctx.stroke();
    const tx = x + lean * 58, ty = y - 148;
    ctx.strokeStyle = '#1f9d5c'; ctx.lineWidth = 9;
    for (let i = 0; i < 7; i++) {
      const a = -2.9 + i * 0.52 + Math.sin(t * 1.3 + i) * 0.04;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * 62, ty + Math.sin(a) * 52 - 22,
        tx + Math.cos(a) * 108, ty + Math.sin(a) * 78 + 26); ctx.stroke();
    }
    ctx.fillStyle = '#6b4423';
    for (const dx of [-11, 9]) { ctx.beginPath(); ctx.arc(tx + dx, ty + 12, 8, 0, 6.29); ctx.fill(); }
  }
  // Pier planks and moored lantern boats on the sea edge.
  const px = 360 - cam.x, py = 2130 - cam.y;
  if (px > -220 && px < 1500 && py > -120 && py < 900) {
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(px - 34, py - 6, 68, 190);
    ctx.strokeStyle = 'rgba(58,38,20,.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(px - 34, py + i * 22); ctx.lineTo(px + 34, py + i * 22); ctx.stroke(); }
    for (const [bx, by, s] of [[150, 2310, 1], [880, 2330, 0.85], [1080, 2260, 0.65]]) {
      const x = bx - cam.x, y = by - cam.y + Math.sin(t * 1.6 + bx) * 4;
      ctx.fillStyle = '#3a2a3c';
      ctx.beginPath(); ctx.moveTo(x - 74 * s, y); ctx.lineTo(x + 74 * s, y);
      ctx.lineTo(x + 46 * s, y + 30 * s); ctx.lineTo(x - 46 * s, y + 30 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#241a28'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 104 * s); ctx.stroke();
      ctx.fillStyle = 'rgba(255,247,224,.92)';
      ctx.beginPath(); ctx.moveTo(x + 4, y - 100 * s);
      ctx.quadraticCurveTo(x + 62 * s, y - 56 * s, x + 5, y - 14 * s); ctx.closePath(); ctx.fill();
      // reflection: a wobbling, fading echo of hull and sail on the water
      ctx.fillStyle = 'rgba(255,240,210,.20)';
      ctx.beginPath(); ctx.moveTo(x + 4, y + 34 * s);
      ctx.quadraticCurveTo(x + 54 * s + Math.sin(t * 2 + bx) * 6, y + 74 * s, x + 5, y + 104 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(40,30,50,.30)';
      ctx.beginPath(); ctx.ellipse(x, y + 42 * s, 66 * s, 10 * s, 0, 0, 6.29); ctx.fill();
      glow(ctx, x - 58 * s, y - 18 * s, 34, 'rgba(255,209,102,.95)');
    }
  }
  // Volcano smoke plume and rising embers.
  const vx = 1720 - cam.x, vy = 215 - cam.y;
  if (vx > -320 && vx < 1600 && vy > -420 && vy < 900) {
    for (let i = 0; i < 7; i++) {
      const u = i / 7 + (t * 0.03) % (1 / 7);
      const sx = vx + Math.sin(u * 9 + t * 0.5) * 34 + u * 120, sy = vy - u * 240;
      const r = 30 + u * 74;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
      g.addColorStop(0, `rgba(70,58,72,${0.5 - u * 0.34})`); g.addColorStop(1, 'rgba(70,58,72,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.72, 0, 0, 6.29); ctx.fill();
    }
    for (let i = 0; i < 16; i++) {
      const u = hash(i * 7.3 + Math.floor(t * 0.6));
      ctx.fillStyle = i % 2 ? '#ffd166' : '#ff7b3d';
      ctx.beginPath(); ctx.arc(vx + (hash(i * 3.1) - 0.5) * 130, vy - u * 190, 3.6 - u * 1.8, 0, 6.29); ctx.fill();
    }
  }
  // Giant glow mushrooms: Mistmarsh identity.
  for (const [wx, wy, s] of [[2050, 1500, 1], [2780, 1600, 1.25], [2280, 2050, 0.85], [3050, 1900, 1]]) {
    const x = wx - cam.x, y = wy - cam.y;
    if (x < -140 || y < -180 || x > 1420 || y > 900) continue;
    glow(ctx, x, y - 60 * s, 105 * s, 'rgba(127,231,200,.4)');
    ctx.fillStyle = '#e8f6ee'; roundRect(ctx, x - 13 * s, y - 62 * s, 26 * s, 66 * s, 11 * s); ctx.fill();
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath(); ctx.ellipse(x, y - 62 * s, 62 * s, 34 * s, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8f1cc';
    for (const [dx, dy, r] of [[-30, -84, 8], [4, -98, 10], [34, -80, 7]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 6.29); ctx.fill();
    }
  }
}

export function drawDuskGodRaysStarsMotes(ctx, state) {
  const day = state.dayTime, t = state.time;
  const dusk = Math.max(0, 1 - Math.abs(day - 0.74) * 3.4);
  const dawn = Math.max(0, 1 - Math.abs(day - 0.1) * 5);
  const warm = Math.max(dusk, dawn * 0.8);
  if (warm > 0.03) {
    const g = ctx.createLinearGradient(1280, 0, 0, 720);
    g.addColorStop(0, `rgba(255,140,66,${0.34 * warm})`);
    g.addColorStop(0.45, `rgba(255,90,120,${0.16 * warm})`);
    g.addColorStop(1, 'rgba(70,40,120,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    ctx.save(); ctx.translate(1310, -30);
    for (let i = 0; i < 7; i++) {
      const a = 2.25 + i * 0.17 + Math.sin(t * 0.22 + i) * 0.015;
      ctx.fillStyle = `rgba(255,214,140,${0.10 * warm})`;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 1500, Math.sin(a) * 1500);
      ctx.lineTo(Math.cos(a + 0.055) * 1500, Math.sin(a + 0.055) * 1500);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    const sun = ctx.createRadialGradient(1245, 42, 6, 1245, 42, 300);
    sun.addColorStop(0, `rgba(255,236,170,${0.85 * warm})`); sun.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = sun; ctx.fillRect(900, 0, 380, 360);
  }
  if (dusk > 0.25 || day > 0.84 || day < 0.06) {
    for (let i = 0; i < 70; i++) {
      const x = hash(i * 1.37) * 1280, y = hash(i * 2.91) * 430;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 2.3));
      ctx.fillStyle = `rgba(255,250,220,${0.75 * tw})`;
      ctx.beginPath(); ctx.arc(x, y, i % 9 === 0 ? 2.6 : 1.6, 0, 6.29); ctx.fill();
    }
  }
  for (let i = 0; i < 5; i++) { // drifting cloud shadows
    const cx = ((hash(i * 4.7) * 1700 + t * (13 + i * 4)) % 1800) - 260;
    const cy = 70 + hash(i * 8.3) * 580;
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 300);
    g.addColorStop(0, 'rgba(18,28,52,.12)'); g.addColorStop(1, 'rgba(18,28,52,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1.5, 0.62); ctx.translate(-cx, -cy);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 300, 0, 6.29); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = 'rgba(24,28,44,.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { // birds crossing the light
    const bx = ((i * 230 + t * 36) % 1500) - 110;
    const by = 120 + (i % 3) * 44 + Math.sin(t * 2 + i) * 7;
    const flap = Math.sin(t * 9 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // Biome-tinted motes: ember, glass dust, or harbor fireflies that swell
  // and glow as dusk falls.
  const biome = state.currentBiome || '';
  const color = biome.includes('Dunes') ? '127,231,220'
    : biome.includes('Marsh') || biome.includes('Harbor') ? '255,224,130' : '255,190,100';
  const firefly = biome.includes('Harbor') || biome.includes('Marsh') ? 1 + dusk * 0.9 : 1;
  for (let i = 0; i < 64; i++) {
    const seedX = hash(i * 1.93) * 1340, seedY = hash(i * 3.47) * 760;
    const x = (seedX + Math.sin(t * 0.35 + i * 1.7) * 34 + t * 9) % 1340 - 30;
    const y = seedY + Math.cos(t * 0.5 + i * 2.3) * 22 - 20;
    const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + i * 2.9));
    const r = (7 + (i % 4) * 3.5) * firefly;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, `rgba(${color},${0.95 * pulse})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(255,252,235,${pulse})`;
    ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 6.29); ctx.fill();
  }
}
