// The Lantern Archive — tiny generated sound effects (WebAudio, no files).
// Clicks land with weight: a low thunk under every bright tick, a paper
// crackle for burns, and a slow bell for the final lock.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  const ac = ensure(); if (!ac || muted) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function crackle(dur = 0.5) {
  const ac = ensure(); if (!ac || muted) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = 1 - i / len;
    data[i] = (Math.random() * 2 - 1) * env * (Math.random() > 0.93 ? 0.9 : 0.18);
  }
  const src = ac.createBufferSource(); src.buffer = buf;
  const g = ac.createGain(); g.gain.setValueAtTime(0.14, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const filt = ac.createBiquadFilter(); filt.type = 'highpass'; filt.frequency.value = 1200;
  src.connect(filt).connect(g).connect(ac.destination);
  src.start(t);
}

export function playCue(cue) {
  if (!cue) return;
  if (cue === 'click') { tone(180, 0.07, 'triangle', 0.06); tone(660, 0.04, 'square', 0.025, 0.01); }
  else if (cue === 'take') { tone(520, 0.07, 'sine', 0.07); tone(780, 0.09, 'sine', 0.07, 0.06); }
  else if (cue === 'unlock') { tone(392, 0.1, 'triangle', 0.09); tone(587, 0.12, 'triangle', 0.09, 0.09); tone(880, 0.2, 'triangle', 0.09, 0.2); tone(196, 0.16, 'sine', 0.06, 0.2); }
  else if (cue === 'wrong') { tone(160, 0.22, 'sawtooth', 0.08); tone(120, 0.3, 'sawtooth', 0.07, 0.1); }
  else if (cue === 'burn') { crackle(0.7); tone(440, 0.3, 'sine', 0.05, 0.15); tone(660, 0.35, 'sine', 0.05, 0.35); }
  else if (cue === 'pump') { tone(140, 0.18, 'triangle', 0.08); tone(210, 0.18, 'triangle', 0.07, 0.14); tone(300, 0.22, 'sine', 0.06, 0.28); }
  else if (cue === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.09, i * 0.12)); }
  else if (cue === 'lose') { [330, 262, 196, 147].forEach((f, i) => tone(f, 0.32, 'sine', 0.09, i * 0.16)); }
}
