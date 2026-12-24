// Spectacle layer merged from the competing look variant: harbor festival
// bunting and pier boats, oasis palms and glass crystals, volcano smoke,
// glow mushrooms, ground texture, water sparkle, dusk god-rays, early stars,
// drifting cloud shadows, birds and biome-tinted motes. Deterministic hash
// keeps texture stable between frames and screenshots.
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
  for (const [x, y, rx, ry] of pools) {
    const sx = x - cam.x, sy = y - cam.y;
    if (sx + rx < 0 || sy + ry < 0 || sx - rx > 1280 || sy - ry > 720) continue;
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(sx, sy, rx * 0.985, ry * 0.985, 0, 0, 6.29); ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 3.7 + x) * 6.28, r = Math.sqrt(hash(i * 9.1 + y)) * 0.82;
      const gx = sx + Math.cos(a) * rx * r, gy = sy + Math.sin(a) * ry * r;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 1.7));
      ctx.strokeStyle = `rgba(255,246,200,${tw})`; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(gx - 9, gy); ctx.lineTo(gx + 9, gy);
      ctx.moveTo(gx, gy - 5); ctx.lineTo(gx, gy + 5); ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const gx = sx - rx * 0.55 + i * rx * 0.27, gy = sy - ry * 0.25;
      const g = ctx.createLinearGradient(gx, gy, gx, gy + ry * 0.75);
      g.addColorStop(0, 'rgba(255,209,102,.55)'); g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g; ctx.fillRect(gx - 4, gy, 8, ry * 0.75);
    }
    for (let i = 0; i < 6; i++) {
      const a = hash(i * 5.3 + x * 0.01) * 6.28;
      const gx = sx + Math.cos(a) * rx * 0.62, gy = sy + Math.sin(a) * ry * 0.6;
      ctx.fillStyle = '#2a9d6e'; ctx.beginPath(); ctx.ellipse(gx, gy, 17, 10, 0, 0, 6.29); ctx.fill();
      if (i === 0) { ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(gx, gy - 4, 6, 0, 6.29); ctx.fill(); }
    }
  }
}

export function drawLandmarkSpectacle(ctx, state, cam) {
  const t = state.time;
  // Harbor festival bunting between the houses — the cover signature.
  const strings = [[[470, 1862], [610, 1822]], [[610, 1822], [700, 1952]], [[470, 1862], [520, 1992]]];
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
  // Biome-tinted motes: ember, glass dust, or fireflies.
  const biome = state.currentBiome || '';
  const color = biome.includes('Dunes') ? '127,231,220'
    : biome.includes('Marsh') || biome.includes('Harbor') ? '184,241,204' : '255,190,100';
  for (let i = 0; i < 64; i++) {
    const seedX = hash(i * 1.93) * 1340, seedY = hash(i * 3.47) * 760;
    const x = (seedX + Math.sin(t * 0.35 + i * 1.7) * 34 + t * 9) % 1340 - 30;
    const y = seedY + Math.cos(t * 0.5 + i * 2.3) * 22 - 20;
    const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + i * 2.9));
    const r = 7 + (i % 4) * 3.5;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, `rgba(${color},${0.95 * pulse})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(255,252,235,${pulse})`;
    ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 6.29); ctx.fill();
  }
}
