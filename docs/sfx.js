// 8-bit sound effects synthesized with WebAudio (no audio files) + Pokémon cries from PokeAPI.
let ctx = null, enabled = true, master = null;
const CRY_BASE = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/';

export function setEnabled(v) { enabled = v; if (!v) stopCry(); }
export function isEnabled() { return enabled; }

function ac() {
  if (!enabled) return null;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// tone(freq, start, dur, type, vol, slideTo)
function tone(f, t0, d, type = 'square', v = 1, slide) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + t0;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.008);
  g.gain.setValueAtTime(v, t + d * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + d + 0.02);
}
function noise(t0, d, v = 0.6, hp = 800) {
  const c = ac(); if (!c) return;
  const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp;
  s.buffer = buf; g.gain.value = v;
  s.connect(f); f.connect(g); g.connect(master);
  s.start(c.currentTime + t0);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12); // midi -> Hz

export const sfx = {
  blip() { tone(N(84), 0, 0.05, 'square', 0.5); },
  select() { tone(N(76), 0, 0.05, 'square', 0.5); tone(N(88), 0.05, 0.07, 'square', 0.5); },
  back() { tone(N(79), 0, 0.05, 'square', 0.45); tone(N(72), 0.05, 0.07, 'square', 0.45); },
  open() { [72, 76, 79, 84].forEach((n, i) => tone(N(n), i * 0.06, 0.09, 'square', 0.45)); },
  close() { [84, 79, 72].forEach((n, i) => tone(N(n), i * 0.05, 0.07, 'square', 0.4)); },
  error() { tone(N(50), 0, 0.12, 'square', 0.6); tone(N(46), 0.12, 0.18, 'square', 0.6); },
  // ball throw + 3 wobbles + click + caught fanfare  (~1.6s, matches CSS animation)
  catch() {
    tone(900, 0, 0.25, 'triangle', 0.5, 180);          // whoosh
    noise(0.05, 0.18, 0.25, 2000);
    tone(N(60), 0.28, 0.08, 'square', 0.6);              // land
    [0.55, 0.85, 1.15].forEach(t => { tone(N(45), t, 0.06, 'square', 0.7); noise(t, 0.04, 0.3, 300); }); // wobble
    tone(N(96), 1.42, 0.03, 'square', 0.6); noise(1.42, 0.05, 0.5, 3000); // click
    const fan = [[72, 0], [72, 0.1], [72, 0.2], [76, 0.3], [79, 0.45], [84, 0.6]];
    fan.forEach(([n, t]) => { tone(N(n), 1.6 + t, 0.1, 'square', 0.45); tone(N(n - 12), 1.6 + t, 0.1, 'triangle', 0.5); });
    tone(N(88), 2.35, 0.35, 'square', 0.45); tone(N(76), 2.35, 0.35, 'triangle', 0.5);
  },
  shiny() { [96, 100, 103, 108, 103, 108].forEach((n, i) => tone(N(n), i * 0.05, 0.06, 'square', 0.35)); },
  save() { [67, 71, 74, 79].forEach((n, i) => tone(N(n), i * 0.08, 0.1, 'square', 0.45)); tone(N(83), 0.34, 0.3, 'square', 0.45); },
  boot() { // Pokédex power-on
    tone(N(60), 0, 0.06, 'square', 0.4); tone(N(72), 0.07, 0.06, 'square', 0.4);
    [76, 79, 84, 88].forEach((n, i) => tone(N(n), 0.2 + i * 0.07, 0.1, 'square', 0.4));
  },
};

let cryAudio = null;
export function stopCry() { if (cryAudio) { cryAudio.pause(); cryAudio = null; } }
export function cry(id, legacy) {
  if (!enabled) return;
  stopCry();
  const a = new Audio(`${CRY_BASE}${legacy ? 'legacy' : 'latest'}/${id}.ogg`);
  a.volume = 0.45;
  a.onerror = () => { if (legacy) { const b = new Audio(`${CRY_BASE}latest/${id}.ogg`); b.volume = 0.45; cryAudio = b; b.play().catch(() => sfx.blip()); } else sfx.blip(); };
  cryAudio = a;
  a.play().catch(() => {});
}
// unlock audio on first gesture (iOS)
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (enabled) ac(); }, {once: true, capture: true}));
