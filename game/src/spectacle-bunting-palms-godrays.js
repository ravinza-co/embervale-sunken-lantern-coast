// Spectacle layer: a painted VISTA horizon (sky gradient, sun, two parallax
// mountain ridges, mist) behind every outdoor scene, sunset harbor water
// with a sun-glitter path and lantern reflections, festival bunting and pier
// boats, oasis palms and glass crystals, volcano smoke, glow mushrooms,
// ground texture, dusk god-rays, early stars, drifting cloud shadows, birds
// and fireflies. Deterministic hash keeps texture stable between frames and
// screenshots.
//
// v3 world-depth pass (variant A): three readable depth planes in every
// frame — BACKGROUND: the lantern-whale migration crosses the sky between
// the far and near ridges (so the near ridge occludes its belly), a dense
// harbour-town skyline of lit rooftops behind the playable houses, and a
// bird flock heading for the sun. MIDGROUND: festival sky-lanterns rising
// over the harbour, their light streaked on the sunset water. FOREGROUND
// (drawForegroundDepth, after the cast, before the HUD): a pine-branch
// frame with a hanging lantern top-left, and the sea leviathan's tail
// breaching in the harbour foreground with splash rings and reflections —
// the empty sunset water now carries the biggest shape in the shot.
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

// --- The lantern whale ----------------------------------------------------
// A sky-whale on its dusk migration, lanterns strung along its belly: the
// coast's signature creature and the cover's hero shape. It crosses low
// over the rooftops (drawn in drawScenery): in front of the ridges, town
// skyline and houses, behind the cast and their name pills — one shape,
// three depth planes. Slow parallax + a gentle bob
// keep the composition predictable in every staged shot; the palette
// follows the day cycle (slate by day, indigo/plum with a sunset rim at
// dusk, near-black with a moon rim at night).
//
// v5 spectacle pass: the whale now arcs through the FREE centre window
// between the HUD panels (tail clear of the left panel, head clear of the
// minimap/quest stack, back below the toast) instead of sliding under
// them, and it carries the frame with it — a glowing orb trail sweeping
// in behind its tail, festival fireworks bursting in the two sky gaps
// beside it, soft light beams raining from its belly lanterns onto the
// harbour, and its lantern-light shimmering in a reflection column on
// the sunset water. All of it is drawn in the scenery pass, so the cast,
// name pills and every HUD panel still land on top.
// v6: the v5 whale (L=545) read as a dark blimp cropped by both HUD
// columns — tail and head hidden, no whale silhouette at thumbnail size.
// Layout is now exported + tested: the WHOLE whale (tail fluke to nose,
// dorsal fin to belly lanterns) fits the free centre window x 420..990,
// below the toast, so it reads as a whale in one glance.
// v7 BOLD composition: HUD columns slimmed (dialogue 86%, right 93%), so
// the free centre window widens to x ~360..1010 and the whale grows from
// L=368 to L=500 — the hero shape finally owns the frame at thumbnail size,
// whole silhouette still clear of every panel and below the toast.
export function whaleLayout(state, cam) {
  const cx = 700 - (cam.x % 900) * 0.02 + Math.sin(state.time * 0.16) * 6;
  const cy = 196 + Math.sin(state.time * 0.45) * 4;
  const L = 484; // nose-to-tail, fully inside the widened centre window
  return {
    cx, cy, L,
    left: cx - L * 0.58, right: cx + L * 0.54,
    top: cy - 96, bottom: cy + 96,
  };
}

// v7 aurora: three translucent ribbons (teal, violet, pink) sweeping the
// dusk/night sky behind the whale — colour the sunset palette never had,
// so the cover separates from every orange harbour shot in the field.
export function auroraLayout(state) {
  const day = state.dayTime;
  const strength = Math.max(
    Math.max(0, 1 - Math.abs(day - 0.76) * 3.2),
    Math.min(1, Math.max(0, (day - 0.84) * 5) + Math.max(0, (0.05 - day) * 8)));
  return { strength, bands: 3, top: 58, bottom: 196 };
}

function drawAurora(ctx, state, cam) {
  const { strength } = auroraLayout(state);
  if (strength < 0.08) return;
  const t = state.time;
  const bands = [
    ['rgba(64,224,208,', 104, 34, 0],
    ['rgba(150,110,255,', 138, 42, 2.1],
    ['rgba(255,110,180,', 172, 30, 4.2],
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [color, baseY, amp, phase] of bands) {
    for (const [width, alpha] of [[54, 0.17], [30, 0.26], [13, 0.36]]) {
      ctx.strokeStyle = `${color}${alpha * strength})`;
      ctx.lineWidth = width; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 330; x <= 1080; x += 30) {
        const u = (x - 330) / 750;
        const y = baseY + Math.sin(u * 5.2 + phase + t * 0.22) * amp * 0.42
          - Math.sin(u * Math.PI) * 26 - (cam.x % 900) * 0.008;
        x === 330 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // curtain rays hanging from the ribbon
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      const x = 350 + u * 710;
      const y = baseY + Math.sin(u * 5.2 + phase + t * 0.22) * amp * 0.42 - Math.sin(u * Math.PI) * 26;
      const len = 26 + hash(i * 3.9 + phase) * 44;
      const ray = ctx.createLinearGradient(0, y, 0, y + len);
      ray.addColorStop(0, `${color}${0.20 * strength})`);
      ray.addColorStop(1, `${color}0)`);
      ctx.fillStyle = ray;
      ctx.fillRect(x - 3, y, 6, len);
    }
  }
  ctx.restore();
}

export function drawLanternWhale(ctx, state, cam) {
  const t = state.time;
  const day = state.dayTime;
  const warm = Math.max(Math.max(0, 1 - Math.abs(day - 0.76) * 3.6),
    Math.max(0, 1 - Math.abs(day - 0.1) * 5) * 0.85);
  const night = Math.min(1, Math.max(0, (day - 0.84) * 5) + Math.max(0, (0.05 - day) * 8));
  const { cx, cy, L } = whaleLayout(state, cam);
  const festive = Math.max(warm, night);
  const orbColors = ['#ffd166', '#ff8fab', '#7fe7dc', '#fff3c4'];
  if (festive > 0.2) {
    // light beams: the belly lanterns pour soft gold cones onto the town
    // and water below — drawn first, so houses and cast stand in the light
    for (let i = 0; i < 5; i++) {
      const bx = cx - L * 0.24 + i * L * 0.13;
      const sway = Math.sin(t * 0.6 + i * 1.4) * 12;
      const beam = ctx.createLinearGradient(0, cy + 52, 0, cy + 372);
      beam.addColorStop(0, `rgba(255,205,110,${0.20 * festive})`);
      beam.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - 13, cy + 52); ctx.lineTo(bx + 13, cy + 52);
      ctx.lineTo(bx + 74 + sway, cy + 372); ctx.lineTo(bx - 74 + sway, cy + 372);
      ctx.closePath(); ctx.fill();
    }
    // orb trail arcing in behind the tail: the whale's wake in the sky
    const trailPt = (u) => {
      const x0 = cx - 268, y0 = cy + 118, x1 = cx - 262, y1 = cy - 84;
      const x2 = cx - L * 0.52, y2 = cy - 16;
      return [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * x1 + u * u * x2,
        (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * y1 + u * u * y2];
    };
    for (const [wdt, alpha] of [[15, 0.10], [6, 0.22]]) {
      ctx.strokeStyle = `rgba(255,196,110,${alpha * festive})`;
      ctx.lineWidth = wdt; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const [px, py] = trailPt(i / 24); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      const [px, py] = trailPt(u);
      const r = 2.6 + u * 8.5 + Math.sin(t * 2.2 + i * 1.7) * 1.1;
      ctx.globalAlpha = (0.25 + u * 0.75) * festive;
      glow(ctx, px, py, r * 3.1, 'rgba(255,196,96,.9)');
      ctx.fillStyle = orbColors[i % 4];
      ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath(); ctx.arc(px, py, r * 0.42, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // festival fireworks in the two sky gaps flanking the whale: full
    // bursts with drooping spark trails, twinkling rather than fading out
    for (const [fx, fy, fr, seed] of [[cx - 238, cy - 70, 44, 0], [cx + 236, cy - 62, 46, 3.1]]) {
      glow(ctx, fx, fy, fr * 1.25, 'rgba(255,209,102,.55)');
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.283 + seed;
        const reach = fr * (0.62 + hash(i * 3.7 + seed) * 0.45);
        const ex = fx + Math.cos(a) * reach, ey = fy + Math.sin(a) * reach * 0.92 + reach * 0.16;
        const tw = 0.55 + 0.45 * Math.sin(t * 3.1 + i * 2.3 + seed);
        ctx.strokeStyle = orbColors[i % 4];
        ctx.globalAlpha = 0.85 * tw * festive; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(a) * reach * 0.34, fy + Math.sin(a) * reach * 0.3);
        ctx.quadraticCurveTo(fx + Math.cos(a) * reach * 0.78, fy + Math.sin(a) * reach * 0.72, ex, ey);
        ctx.stroke();
        ctx.globalAlpha = tw * festive;
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath(); ctx.arc(ex, ey, 3.4, 0, 6.29); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(fx, fy, 5, 0, 6.29); ctx.fill();
    }
    // lantern-light reflection column on the harbour water under the whale
    if (biomeAt(state.player.x, state.player.y).id === 'harbor') {
      for (let i = 0; i < 30; i++) {
        const u = i / 29;
        const ry = 492 + u * 152;
        const spread = 46 + u * 168;
        const rx = cx + 26 + (hash(i * 5.71 + 2) - 0.5) * 2 * spread
          + Math.sin(t * 2 + i * 2.1) * 8;
        const len = 20 + hash(i * 8.3 + 4) * (30 + u * 64);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.6 + i * 1.93));
        ctx.strokeStyle = i % 5 === 3 ? `rgba(255,143,171,${0.8 * tw})`
          : i % 5 === 4 ? `rgba(127,231,220,${0.75 * tw})` : `rgba(255,198,92,${0.92 * tw})`;
        ctx.lineWidth = 3 + u * 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(rx - len / 2, ry); ctx.lineTo(rx + len / 2, ry); ctx.stroke();
      }
    }
  }
  // near-black indigo: the ridges behind it are mid-purple and the dusk
  // washes lift everything, so the whale must start almost black to stay
  // the darkest shape in the sky at thumbnail size
  // v6: indigo-violet, not near-black — the body must separate from the
  // dark rooftops below and still read against the sunset sky above
  const body = night > 0.5 ? '#241d5e' : warm > 0.25 ? '#3b2a7a' : '#2a5a7e'; // v7 brighter violet
  const belly = night > 0.5 ? '#5e4a8a' : warm > 0.25 ? '#e88ca0' : '#cfe8f2';
  const rim = night > 0.5 ? 'rgba(220,232,255,.85)' : warm > 0.25 ? 'rgba(255,170,90,.95)' : 'rgba(255,255,255,.8)';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.74); // v6 slimmer: whale, not balloon
  ctx.rotate(-0.085 + Math.sin(t * 0.45 + 0.6) * 0.018); // arcing up toward the sun
  // tail stock + fluke, swept up behind (left), slow beat
  const beat = Math.sin(t * 0.9) * 9;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, -8);
  ctx.quadraticCurveTo(-L * 0.44, -30 + beat, -L * 0.51, -46 + beat);
  ctx.quadraticCurveTo(-L * 0.62, -104 + beat, -L * 0.54, -38 + beat);
  ctx.quadraticCurveTo(-L * 0.48, -10 + beat, -L * 0.45, 0 + beat);
  ctx.quadraticCurveTo(-L * 0.56, 40 + beat, -L * 0.58, 86 + beat);
  ctx.quadraticCurveTo(-L * 0.46, 36 + beat, -L * 0.39, 18);
  ctx.quadraticCurveTo(-L * 0.34, 10, -L * 0.30, 12);
  ctx.closePath(); ctx.fill();
  // dorsal fin on the back, so the silhouette reads whale, not disc
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -64);
  ctx.quadraticCurveTo(-L * 0.05, -122, L * 0.03, -124);
  ctx.quadraticCurveTo(L * 0.02, -80, L * 0.07, -62);
  ctx.quadraticCurveTo(-L * 0.02, -58, -L * 0.10, -66);
  ctx.closePath(); ctx.fill();
  // body: blunt rounded head (right, toward the sun), tapering to the tail.
  // A warm halo silhouette behind it separates the dark body from the
  // mid-purple ridges at thumbnail size.
  const bodyPath = (s) => {
    ctx.beginPath();
    ctx.moveTo(-L * 0.36 * s, -6 * s);
    ctx.quadraticCurveTo(-L * 0.18 * s, -68 * s, L * 0.10 * s, -72 * s);
    ctx.quadraticCurveTo(L * 0.38 * s, -74 * s, L * 0.47 * s, -34 * s);
    ctx.quadraticCurveTo(L * 0.53 * s, 4 * s, L * 0.44 * s, 34 * s);
    ctx.quadraticCurveTo(L * 0.30 * s, 68 * s, L * 0.02 * s, 70 * s);
    ctx.quadraticCurveTo(-L * 0.24 * s, 66 * s, -L * 0.36 * s, 18 * s);
    ctx.closePath();
  };
  ctx.fillStyle = warm > 0.25 ? 'rgba(255,200,130,.34)' : 'rgba(255,255,255,.4)';
  bodyPath(1.04); ctx.fill();
  const g = ctx.createLinearGradient(0, -78, 0, 74);
  g.addColorStop(0, body); g.addColorStop(0.8, body); g.addColorStop(1, belly);
  ctx.fillStyle = g;
  bodyPath(1); ctx.fill();
  // v6: pale star-spots scattered along the back — a patterned sky-whale,
  // never a plain dark balloon; clipped to the body silhouette
  ctx.save(); bodyPath(1); ctx.clip();
  for (let i = 0; i < 22; i++) {
    const sx = -L * 0.30 + hash(i * 3.17 + 5) * L * 0.72;
    const sy = -58 + hash(i * 5.71 + 9) * 62;
    const sr = 2.2 + hash(i * 7.3) * 4.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,209,102,.85)' : 'rgba(190,220,255,.75)';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 6.29); ctx.fill();
  }
  // cream belly band so the underside reads against the rooftops
  ctx.fillStyle = 'rgba(255,226,196,.55)';
  ctx.beginPath(); ctx.ellipse(L * 0.08, 66, L * 0.34, 26, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // sunset rim light along the back and head
  ctx.strokeStyle = rim; ctx.lineWidth = 10; ctx.lineCap = 'round'; // v7 bolder rim
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, -12);
  ctx.quadraticCurveTo(-L * 0.16, -68, L * 0.10, -72);
  ctx.quadraticCurveTo(L * 0.38, -74, L * 0.47, -34);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-L * 0.50, -38 + beat);
  ctx.quadraticCurveTo(-L * 0.56, -68 + beat, -L * 0.52, -32 + beat);
  ctx.stroke();
  // belly pleats
  ctx.strokeStyle = 'rgba(20,16,40,.35)'; ctx.lineWidth = 2.6;
  for (let i = 0; i < 5; i++) {
    const px = L * (0.02 + i * 0.075);
    ctx.beginPath();
    ctx.moveTo(px, 22 + i * 2);
    ctx.quadraticCurveTo(px + 16, 48, px + 6, 64 - i * 3);
    ctx.stroke();
  }
  // pectoral fin, swept back under the head
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(L * 0.20, 42);
  ctx.quadraticCurveTo(L * 0.0, 112 + Math.sin(t * 0.9 + 1) * 6, -L * 0.20, 124);
  ctx.quadraticCurveTo(-L * 0.02, 72, L * 0.10, 38);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(L * 0.20, 42);
  ctx.quadraticCurveTo(L * 0.0, 112 + Math.sin(t * 0.9 + 1) * 6, -L * 0.20, 124);
  ctx.stroke();
  // mouth line + glowing eye
  ctx.strokeStyle = 'rgba(16,12,34,.55)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(L * 0.50, 12);
  ctx.quadraticCurveTo(L * 0.38, 30, L * 0.24, 28);
  ctx.stroke();
  glow(ctx, L * 0.37, -18, 32, 'rgba(255,209,102,.95)');
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(L * 0.37, -18, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#241a38';
  ctx.beginPath(); ctx.arc(L * 0.37 + 2.2, -18, 3, 0, 6.29); ctx.fill();
  // lanterns strung along the belly — the coast lights its whale
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const lx = -L * 0.30 + u * L * 0.66;
    const ly = 60 - Math.sin(u * Math.PI) * 7 + Math.sin(t * 1.7 + i * 1.3) * 2.4;
    ctx.strokeStyle = 'rgba(20,14,36,.7)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(lx, ly - 14); ctx.lineTo(lx, ly - 5); ctx.stroke();
    const c = ['#ffd166', '#ff8fab', '#7fe7dc'][i % 3];
    glow(ctx, lx, ly + 3, 50, 'rgba(255,196,96,.95)'); // v7 lanterns carry the belly
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(lx, ly + 3, 13.5, 16.5, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,.65)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(lx, ly + 3, 5.6, 14.5, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath(); ctx.arc(lx, ly + 6, 3.6, 0, 6.29); ctx.fill();
  }
  // spout: a mist plume with sparkles from the blowhole
  for (let i = 0; i < 6; i++) {
    const u = i / 6;
    const sx = L * 0.30 + Math.sin(t * 1.2 + i) * 6 - u * 26;
    const sy = -74 - u * 44;
    const r = 9 + u * 22;
    const mg = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
    mg.addColorStop(0, `rgba(255,240,220,${0.5 - u * 0.34})`);
    mg.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.8, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

// Dense harbour-town skyline behind the playable houses: a second row of
// rooftops with lit windows and string lights, parallaxing slower than the
// town you walk through, so the harbour reads as a place with depth, not
// five houses on a board. Harbour biome only.
function drawHarbourTownLights(ctx, state, cam, warm, night) {
  const t = state.time;
  const baseY = 246;
  const off = (cam.x * 0.30) % 118;
  const wall = night > 0.5 ? '#232046' : warm > 0.25 ? '#4a2c4e' : '#5a6b7d';
  const roof = night > 0.5 ? '#171433' : warm > 0.25 ? '#33203e' : '#43536b';
  let prevRoof = null;
  for (let x = -130 - off; x < 1340; x += 118) {
    const i = Math.floor((x + cam.x * 0.30) / 118);
    const w = 76 + hash(i * 2.17) * 38;
    const h = 28 + hash(i * 3.71) * 38;
    const cx = x + w / 2;
    ctx.fillStyle = wall;
    ctx.fillRect(x, baseY - h, w, h + 6);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - 7, baseY - h + 3); ctx.lineTo(cx, baseY - h - 26 - hash(i * 5.3) * 14);
    ctx.lineTo(x + w + 7, baseY - h + 3); ctx.closePath(); ctx.fill();
    if (hash(i * 7.9) > 0.45) ctx.fillRect(cx + w * 0.22, baseY - h - 30, 9, 22); // chimney
    // lit windows, twinkling gently
    const cols = 2 + Math.floor(hash(i * 4.3) * 3);
    for (let cxi = 0; cxi < cols; cxi++) {
      for (let ryi = 0; ryi < 2; ryi++) {
        if (hash(i * 11.1 + cxi * 3.7 + ryi * 6.1) < 0.34) continue;
        const wx = x + 12 + cxi * ((w - 24) / Math.max(1, cols - 1 || 1));
        const wy = baseY - h + 14 + ryi * 24;
        const tw = 0.72 + 0.28 * Math.sin(t * 1.4 + i * 2.2 + cxi + ryi * 3);
        glow(ctx, wx, wy, 13, `rgba(255,196,96,${0.75 * tw})`);
        ctx.fillStyle = ['#ffd166', '#ffe9a8', '#7fe7dc', '#ff8fab'][(i + cxi + ryi) % 4];
        ctx.globalAlpha = tw;
        roundRect(ctx, wx - 4.5, wy - 6, 9, 12, 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    // string lights sagging between neighbouring rooftops
    const peak = [cx, baseY - h - 24];
    if (prevRoof) {
      const [px, py] = prevRoof;
      const mx = (px + peak[0]) / 2, my = Math.max(py, peak[1]) + 26;
      ctx.strokeStyle = 'rgba(24,16,36,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(mx, my, peak[0], peak[1]); ctx.stroke();
      for (let s = 1; s < 8; s++) {
        const u = s / 8;
        const qx = (1 - u) * (1 - u) * px + 2 * (1 - u) * u * mx + u * u * peak[0];
        const qy = (1 - u) * (1 - u) * py + 2 * (1 - u) * u * my + u * u * peak[1];
        glow(ctx, qx, qy + 5, 12, 'rgba(255,209,102,.9)');
        ctx.fillStyle = ['#ffd166', '#ff8fab', '#7fe7dc'][s % 3];
        ctx.beginPath(); ctx.arc(qx, qy + 5, 3.2, 0, 6.29); ctx.fill();
      }
    }
    prevRoof = peak;
  }
}

// Festival sky-lanterns rising over the harbour (midground): near ones are
// big and low, far ones small and high, all drifting up and swaying. They
// are drawn in the backdrop pass, so the cast and houses pass in front of
// them; their reflections streak the water in the sparkle pass.
function drawRisingLanterns(ctx, state, cam, warm, night) {
  const t = state.time;
  const strength = night > 0.5 ? 1 : warm > 0.25 ? 1 : 0.45;
  const colors = ['#ff6b4a', '#ffd166', '#ff8fab', '#7fe7dc', '#cdb4ff'];
  for (let i = 0; i < 44; i++) {
    const depth = hash(i * 3.13); // 0 far .. 1 near
    const rise = (hash(i * 7.77) * 420 + t * (9 + depth * 13)) % 420;
    const x = ((hash(i * 5.41) * 1420 - cam.x * (0.05 + depth * 0.16)) % 1420 + 1420) % 1420 - 70
      + Math.sin(t * 0.8 + i * 1.9) * (4 + depth * 7);
    const y = 448 - rise;
    if (y < 92) continue; // keep the toast band clear
    const s = 4.5 + depth * 13;
    const c = colors[i % 5];
    ctx.globalAlpha = (0.35 + depth * 0.65) * strength;
    glow(ctx, x, y, s * 2.6, 'rgba(255,190,96,.85)');
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.78, s, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.36, s, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(58,38,20,.9)';
    ctx.fillRect(x - s * 0.4, y - s - 2.4, s * 0.8, 3);
    ctx.fillRect(x - s * 0.4, y + s - 0.6, s * 0.8, 3);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(x, y + s * 0.25, Math.max(1.6, s * 0.2), 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// A bird flock in V formation crossing toward the sun, silhouetted against
// the whale and ridges — small shapes, big depth cue.
function drawBirdFlock(ctx, state, cam, warm, night) {
  const t = state.time;
  const leadX = ((t * 26 + 1080 - cam.x * 0.05) % 1700 + 1700) % 1700 - 260;
  const leadY = 110 + Math.sin(t * 0.5) * 8;
  ctx.strokeStyle = night > 0.5 ? 'rgba(16,18,44,.9)' : 'rgba(36,26,52,.88)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const side = i === 0 ? 0 : (i % 2 ? 1 : -1);
    const rank = Math.ceil(i / 2);
    const bx = leadX - rank * 34;
    const by = leadY + side * rank * 11 + Math.sin(t * 2 + i) * 3;
    if (bx < -40 || bx > 1100 || by < 96) continue; // clear of toast/minimap
    const s = 13 - rank * 0.7;
    const flap = Math.sin(t * 8 + i * 1.4) * s * 0.42;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - s, by + flap);
    ctx.quadraticCurveTo(bx - s * 0.35, by - s * 0.4, bx, by);
    ctx.quadraticCurveTo(bx + s * 0.35, by - s * 0.4, bx + s, by + flap);
    ctx.stroke();
  }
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
  drawAurora(ctx, state, cam); // v7 ribbons behind whale/ridges, over sky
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
  // (the lantern whale itself is drawn in drawScenery, in front of the
  // ridges/town/houses but behind the cast and their name pills)
  // harbour depth: lit town skyline + rising festival lanterns + flock
  if (biome === 'harbor') drawHarbourTownLights(ctx, state, cam, warm, night);
  if (biome === 'harbor' || biome === 'marsh') drawRisingLanterns(ctx, state, cam, warm, night);
  drawBirdFlock(ctx, state, cam, warm, night);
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
  // town windows + rising festival lanterns, streaked across the whole bay
  if (dusk > 0.15) {
    for (let i = 0; i < 30; i++) {
      const wx = 90 + hash(i * 6.83) * 1120;
      streak(wx, 2206 + hash(i * 9.17) * 60, 110 + hash(i * 4.51) * 110, 7 + hash(i * 2.93) * 9);
    }
  }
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
    g.addColorStop(0, `rgba(255,140,66,${0.26 * warm})`);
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

// --- Foreground depth -----------------------------------------------------
// Drawn after the cast and before the HUD (see main loop), so these shapes
// frame the scene from in FRONT of the playable plane while every HUD label
// still lands on top of them. Two pieces:
//  1. The sea leviathan's tail breaching in the harbour foreground — a
//     world-anchored creature in the bay (975, 2345) whose fluke, splash
//     rings and reflection fill the sunset water that used to sit empty.
//  2. A pine branch reaching in from the top-left with a hanging lantern,
//     the classic foreground frame (skipped over the dunes/crown, where a
//     pine branch would make no sense).
export function drawForegroundDepth(ctx, state, cam) {
  const t = state.time;
  const day = state.dayTime;
  const dusk = Math.max(0, 1 - Math.abs(day - 0.76) * 3.6);
  const night = Math.min(1, Math.max(0, (day - 0.84) * 5) + Math.max(0, (0.05 - day) * 8));
  const biome = biomeAt(state.player.x, state.player.y).id;

  // 1) Leviathan tail breach, anchored in the harbour bay.
  const bx = 975 - cam.x, by = 2345 - cam.y;
  if (bx > -260 && bx < 1540 && by > 240 && by < 980) {
    const bob = Math.sin(t * 0.7) * 9;
    const sway = Math.sin(t * 0.55 + 1.2) * 14;
    const skin = night > 0.5 ? '#1d2046' : dusk > 0.2 ? '#3a2a56' : '#2e5a74';
    const skinLight = night > 0.5 ? '#34356e' : dusk > 0.2 ? '#6e4468' : '#4a86a4';
    const rim = night > 0.5 ? 'rgba(220,232,255,.8)' : dusk > 0.2 ? 'rgba(255,176,96,.95)' : 'rgba(255,255,255,.75)';
    // reflection: a dark wobbling echo + gold streaks under the fluke
    ctx.fillStyle = 'rgba(28,24,58,.34)';
    ctx.beginPath();
    ctx.ellipse(bx + sway * 0.4, by + 34, 118, 20, 0, 0, 6.29); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const u = i / 8, yy = by + 16 + u * 92;
      const wob = Math.sin(t * 2.4 + i * 1.8) * (4 + u * 12);
      const half = (26 + u * 62) * (0.55 + hash(i * 4.7 + 9) * 0.7);
      ctx.strokeStyle = `rgba(255,205,100,${0.8 * (1 - u * 0.72)})`;
      ctx.lineWidth = 4 - u * 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx + wob - half, yy); ctx.lineTo(bx + wob + half, yy); ctx.stroke();
    }
    // splash rings spreading from the breach
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.22 + i / 3) % 1);
      ctx.strokeStyle = `rgba(255,244,220,${0.75 * (1 - u)})`;
      ctx.lineWidth = 4.5 - u * 2.6;
      ctx.beginPath();
      ctx.ellipse(bx, by + 6, 46 + u * 150, 11 + u * 34, 0, 0, 6.29);
      ctx.stroke();
    }
    // tail stock rising out of the water in an S-curve, thick at the base
    const tipX = bx + sway, tipY = by - 152 + bob;
    const g = ctx.createLinearGradient(bx - 52, by, tipX + 40, tipY);
    g.addColorStop(0, skinLight); g.addColorStop(0.55, skin); g.addColorStop(1, skin);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - 54, by + 16);
    ctx.quadraticCurveTo(bx - 46 + sway * 0.3, by - 62 + bob * 0.5, tipX - 34, tipY + 34);
    ctx.quadraticCurveTo(tipX - 18, tipY + 14, tipX - 8, tipY + 10);
    ctx.lineTo(tipX + 12, tipY + 10);
    ctx.quadraticCurveTo(tipX + 30, tipY + 26, bx + 40 + sway * 0.3, by - 58 + bob * 0.5);
    ctx.quadraticCurveTo(bx + 54, by - 6, bx + 56, by + 16);
    ctx.quadraticCurveTo(bx, by + 34, bx - 54, by + 16);
    ctx.closePath(); ctx.fill();
    // wet highlight stripe down the sun side of the stock
    ctx.strokeStyle = rim; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 40, by - 2);
    ctx.quadraticCurveTo(bx + 34 + sway * 0.3, by - 62 + bob * 0.5, tipX + 16, tipY + 18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,220,.35)'; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(bx - 16, by + 4);
    ctx.quadraticCurveTo(bx - 20 + sway * 0.3, by - 66 + bob * 0.5, tipX - 20, tipY + 30);
    ctx.stroke();
    // glowing spots down the stock, like the sky-whale's lanterns
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      const sx = bx + sway * u + Math.sin(u * 5.2) * 13;
      const sy = by - 16 - u * 112 + bob * u;
      glow(ctx, sx, sy, 19, 'rgba(255,196,96,.9)');
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(sx, sy, 4.6 - u * 1.1, 0, 6.29); ctx.fill();
    }
    // the fluke: two swept-up crescent lobes with a deep centre notch,
    // rim-lit along the top edge — a whale tail, not an umbrella
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY + 26);
    ctx.quadraticCurveTo(tipX - 52, tipY - 26 + bob * 0.4, tipX - 124, tipY - 72 + bob * 0.4);
    ctx.quadraticCurveTo(tipX - 128, tipY - 30 + bob * 0.4, tipX - 84, tipY - 2);
    ctx.quadraticCurveTo(tipX - 40, tipY + 16, tipX, tipY + 8);
    ctx.quadraticCurveTo(tipX + 42, tipY + 14, tipX + 86, tipY - 4);
    ctx.quadraticCurveTo(tipX + 130, tipY - 28 + bob * 0.4, tipX + 126, tipY - 68 + bob * 0.4);
    ctx.quadraticCurveTo(tipX + 54, tipY - 28 + bob * 0.4, tipX, tipY + 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX - 124, tipY - 72 + bob * 0.4);
    ctx.quadraticCurveTo(tipX - 52, tipY - 26 + bob * 0.4, tipX, tipY + 24);
    ctx.quadraticCurveTo(tipX + 54, tipY - 28 + bob * 0.4, tipX + 126, tipY - 68 + bob * 0.4);
    ctx.stroke();
    // fluke underside shading so the lobes read as curved, not flat
    ctx.strokeStyle = 'rgba(16,12,38,.45)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tipX - 84, tipY - 2);
    ctx.quadraticCurveTo(tipX - 40, tipY + 14, tipX, tipY + 8);
    ctx.quadraticCurveTo(tipX + 42, tipY + 12, tipX + 86, tipY - 4);
    ctx.stroke();
    // water sheeting off the fluke edges + spray droplets
    ctx.strokeStyle = 'rgba(255,246,224,.85)'; ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const dx = tipX + s * (52 + i * 26);
        const dy = tipY - 6 + i * 3 + bob * 0.4;
        const len = 20 + hash(i * 3.3 + s) * 30 + Math.sin(t * 3 + i) * 5;
        ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + s * 3, dy + len); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,250,232,.95)';
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 7.31) * 6.28;
      const r = 30 + hash(i * 3.97) * 96;
      const dx = bx + Math.cos(a) * r;
      const dy = by - Math.abs(Math.sin(a)) * (26 + hash(i * 5.13) * 62) + Math.sin(t * 2.6 + i * 2.1) * 4;
      ctx.beginPath(); ctx.arc(dx, dy, 1.8 + hash(i * 9.7) * 2.6, 0, 6.29); ctx.fill();
    }
    // foam collar where the stock meets the sea
    ctx.fillStyle = 'rgba(255,248,230,.92)';
    for (let i = 0; i < 9; i++) {
      const fx = bx - 62 + i * 15.5 + Math.sin(t * 2.2 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.ellipse(fx, by + 12 + Math.sin(i * 2.4) * 5, 15, 6.5, 0, 0, 6.29);
      ctx.fill();
    }
  }

  // 2) Pine-branch foreground frame, top-left, with a hanging lantern.
  if (biome !== 'dunes' && biome !== 'crown') {
    const swayB = Math.sin(t * 0.8) * 3;
    const bark = night > 0.5 ? '#141230' : dusk > 0.2 ? '#2c1e3e' : '#274435';
    const needle = night > 0.5 ? '#14213a' : dusk > 0.2 ? '#1d3529' : '#1a5c3c';
    const needleLit = dusk > 0.2 ? 'rgba(255,170,100,.55)' : 'rgba(255,255,255,.35)';
    ctx.strokeStyle = bark; ctx.lineCap = 'round';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(-26, 34);
    ctx.quadraticCurveTo(96, 58 + swayB, 238, 104 + swayB);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(52, 48 + swayB * 0.5);
    ctx.quadraticCurveTo(150, 44 + swayB, 252, 66 + swayB);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(96, 64 + swayB);
    ctx.quadraticCurveTo(168, 96 + swayB, 206, 142 + swayB);
    ctx.stroke();
    // needle clusters: layered dark fans with a warm lit edge
    const clusters = [
      [26, 50, 46], [96, 58, 56], [172, 80, 60], [238, 102, 50],
      [142, 50, 44], [222, 66, 42], [190, 130, 40], [68, 78, 42],
    ];
    for (const [cx, cy, r] of clusters) {
      ctx.fillStyle = needle;
      ctx.beginPath();
      ctx.ellipse(cx, cy + swayB, r, r * 0.42, 0.35, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = needleLit; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx + 4, cy + swayB - 3, r * 0.92, r * 0.38, 0.35, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = needle; ctx.lineWidth = 2.6;
      for (let i = 0; i < 7; i++) {
        const a = 0.5 + i * 0.34;
        ctx.beginPath();
        ctx.moveTo(cx, cy + swayB);
        ctx.lineTo(cx + Math.cos(a) * r * 1.04, cy + swayB + Math.sin(a) * r * 0.5);
        ctx.stroke();
      }
    }
    // hanging festival lantern from the branch tip, swinging gently
    const hx = 232 + Math.sin(t * 1.1) * 7, hy = 168 + swayB;
    ctx.strokeStyle = 'rgba(24,16,36,.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(238, 104 + swayB);
    ctx.quadraticCurveTo(236, 138 + swayB, hx, hy - 26);
    ctx.stroke();
    glow(ctx, hx, hy, 58, 'rgba(255,196,96,.95)');
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.ellipse(hx, hy, 21, 26, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(120,30,24,.8)'; ctx.lineWidth = 2;
    for (const f of [-0.62, -0.3, 0, 0.3, 0.62]) {
      ctx.beginPath(); ctx.ellipse(hx, hy, Math.abs(f) * 21 + 1.5, 26, 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(hx - 10, hy - 31, 20, 6);
    ctx.fillRect(hx - 10, hy + 25, 20, 6);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(hx, hy + 4, 6.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx, hy + 31); ctx.lineTo(hx + Math.sin(t * 1.1 + 0.7) * 5, hy + 52); ctx.stroke();
  }
}
