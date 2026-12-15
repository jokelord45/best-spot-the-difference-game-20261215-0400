// Twinlight Atelier — tiny synthesized sounds, no audio files.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, when, slideTo) {
  if (muted) return;
  try {
    const a = ac(), t0 = a.currentTime + (when || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration; never break the hunt */ }
}

export const sfx = {
  find(combo) { // a rising chime that climbs with the combo
    const base = 660 * Math.pow(1.122, Math.min(combo, 8));
    tone(base, 0.22, "sine", 0.16);
    tone(base * 1.5, 0.3, "sine", 0.12, 0.07);
    tone(base * 2, 0.36, "triangle", 0.08, 0.14);
  },
  miss() { tone(180, 0.22, "square", 0.05, 0, 120); },
  hint() { tone(880, 0.18, "triangle", 0.1); tone(1174, 0.24, "triangle", 0.09, 0.1); },
  tick() { tone(1200, 0.05, "sine", 0.05); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, "triangle", 0.13, i * 0.11)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, "triangle", 0.11, i * 0.16)); },
  click() { tone(520, 0.07, "triangle", 0.07); },
};
