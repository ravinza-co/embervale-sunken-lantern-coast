// Day cycle, weather fronts and a tiny WebAudio voice for pickups, swords,
// lanterns, fishing, the stag and the great bell. No audio files, no network.

export function clockLabel(dayTime) {
  const hours = (6 + dayTime * 18) % 24;
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
  const phase = dayTime < 0.18 ? '🌅 dawn' : dayTime < 0.55 ? '☀ day' : dayTime < 0.82 ? '🌇 dusk' : '🌙 night';
  return `${phase} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function weatherFor(state) {
  const biome = state.currentBiome || '';
  if (biome.includes('Mistmarsh')) return ['mist', '🌫 mist'];
  if (biome.includes('Pinewood') && Math.sin(state.time / 47) > 0.35) return ['rain', '🌧 rain'];
  if (biome.includes('Dunes')) return ['clear', '☀ hot'];
  return ['clear', '✨ clear'];
}

let audio = null;
function ensureAudio() {
  if (audio) return audio;
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
  return audio;
}

export function playTone(freq, dur = 0.14, type = 'sine', gain = 0.05, slide = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}

export const sfx = {
  pickup: () => { playTone(880, 0.12, 'sine', 0.05); setTimeout(() => playTone(1320, 0.16, 'sine', 0.045), 70); },
  shard: () => [1046, 1318, 1568].forEach((f, i) => setTimeout(() => playTone(f, 0.22, 'triangle', 0.05), i * 80)),
  sword: () => playTone(720, 0.12, 'sawtooth', 0.028, -480),
  hit: () => playTone(180, 0.16, 'square', 0.04, -70),
  lantern: () => { playTone(659, 0.25, 'triangle', 0.05); setTimeout(() => playTone(988, 0.3, 'triangle', 0.045), 110); },
  fish: () => playTone(520, 0.18, 'sine', 0.05, 320),
  quest: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.26, 'triangle', 0.055), i * 110)),
  bell: () => { playTone(196, 1.6, 'sine', 0.09); playTone(294, 1.3, 'sine', 0.05); playTone(392, 1.0, 'triangle', 0.04); },
  stag: () => playTone(340, 0.3, 'triangle', 0.05, 180),
  coin: () => { playTone(1568, 0.1, 'square', 0.025); setTimeout(() => playTone(2093, 0.16, 'square', 0.02), 60); },
};
