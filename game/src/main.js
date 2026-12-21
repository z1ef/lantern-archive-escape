// The Lantern Archive — shell: canvas scaling, mouse/keyboard input, the
// fixed-step loop, screenshot staging (?shot=room|burn|keypad|escape&seed=N),
// and the best-escape record. All rules live in state.js; all drawing in
// render.js and overlays.js.

import { VIEW, SPOTS, OVERLAY, BEST_KEY } from './config.js';
import { createState, clickSpot, selectItem, burnClue, bookPress, keypadPress, dialAdjust, dialConfirm, currentHint } from './state.js';
import { draw, inventorySlots, burnButton, hudButtons } from './render.js';
import { drawOverlay, overlayClose, keypadButtons, dialButtons, bookButtons, burnButtonOverlay } from './overlays.js';
import { playCue, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

let state = createState(seed);
let best = readBest();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) { try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ } }

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function toLogical(ev) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / VIEW.width, r.height / VIEW.height);
  const ox = (r.width - VIEW.width * scale) / 2;
  const oy = (r.height - VIEW.height * scale) / 2;
  return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
}

function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

// Small, high-value targets first so the keypad wins over the door behind it.
const SPOT_ORDER = ['keypad', 'dials', 'hookKey', 'cabinet', 'painting', 'bookshelf', 'vent', 'winch', 'valve', 'gauge', 'lantern', 'mosaic', 'crate', 'desk', 'door'];

function spotAt(p) {
  for (const id of SPOT_ORDER) if (inRect(p, SPOTS[id])) return id;
  return null;
}

function announce() { status.textContent = state.message; }

function afterAction(p) {
  if (p) state.flash = { x: p.x, y: p.y, t: performance.now() / 1000 };
  if (state.lastEvent) { playCue(state.lastEvent); state.lastEvent = null; }
  announce();
  if (state.screen === 'win') {
    const t = Math.floor(state.time);
    if (!best || t < best) { best = t; saveBest(t); }
  }
}

function restart() {
  const fresh = createState(seed + Math.floor(Math.random() * 100000));
  fresh.screen = 'play';
  state = fresh;
  state.message = 'The archive door sealed behind you. Three locks, three paper clues, one lantern.';
  announce();
}

function handleOverlayClick(p) {
  if (inRect(p, overlayClose())) { state.overlay = null; playCue('click'); announce(); return; }
  const id = state.overlay;
  if (id === 'clueA' || id === 'clueB' || id === 'clueC') {
    if (inRect(p, burnButtonOverlay())) { burnClue(state, id); afterAction(p); }
    return;
  }
  if (id === 'keypad') {
    for (const b of keypadButtons()) if (inRect(p, b)) { keypadPress(state, b.key); afterAction(p); return; }
    return;
  }
  if (id === 'dials') {
    for (const b of dialButtons()) if (inRect(p, b)) {
      if (b.confirm) dialConfirm(state); else dialAdjust(state, b.index, b.delta);
      afterAction(p); return;
    }
    return;
  }
  if (id === 'books') {
    for (const b of bookButtons()) if (inRect(p, b)) { bookPress(state, b.id); afterAction(p); return; }
    return;
  }
  // Read-only overlays (burn, painting, chart, mosaic, help) close on any
  // click outside the panel too, so a player is never trapped in a zoom.
  if (!inRect(p, OVERLAY)) { state.overlay = null; playCue('click'); announce(); }
}

function handleClick(p) {
  if (state.screen === 'title') {
    if (inRect(p, { x: VIEW.width / 2 - 150, y: 452, w: 300, h: 56 })) { state.screen = 'play'; playCue('take'); announce(); }
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (inRect(p, { x: VIEW.width / 2 - 140, y: 430, w: 280, h: 54 })) restart();
    return;
  }
  if (state.overlay) { handleOverlayClick(p); return; }
  const bb = burnButton(state);
  if (bb && inRect(p, bb)) { burnClue(state, state.selected); afterAction(p); return; }
  for (const s of inventorySlots(state)) {
    if (inRect(p, s)) { selectItem(state, s.id); afterAction(p); return; }
  }
  for (const b of hudButtons()) {
    if (inRect(p, b)) {
      if (b.id === 'hint') { state.message = currentHint(state); state.hintLevel += 1; playCue('take'); }
      else if (b.id === 'help') { state.overlay = 'help'; playCue('click'); }
      else if (b.id === 'restart') { restart(); return; }
      else if (b.id === 'sound') { setMuted(!isMuted()); state.message = isMuted() ? 'Sound off.' : 'Sound on.'; }
      announce(); return;
    }
  }
  const id = spotAt(p);
  if (id) { clickSpot(state, id); afterAction(p); }
}

canvas.addEventListener('pointerdown', (ev) => { handleClick(toLogical(ev)); });
canvas.addEventListener('pointermove', (ev) => {
  const p = toLogical(ev);
  state.hoverX = p.x; state.hoverY = p.y;
  if (state.screen === 'play' && !state.overlay) {
    const id = spotAt(p);
    state.hoverLabel = id ? SPOTS[id].label : null;
    canvas.style.cursor = id ? 'pointer' : 'default';
  } else state.hoverLabel = null;
});

window.addEventListener('keydown', (ev) => {
  if (state.screen === 'title' && (ev.code === 'Enter' || ev.code === 'Space')) { state.screen = 'play'; announce(); ev.preventDefault(); return; }
  if ((state.screen === 'win' || state.screen === 'lose') && (ev.code === 'Enter' || ev.code === 'KeyR')) { restart(); return; }
  if (ev.code === 'Escape' && state.overlay) { state.overlay = null; return; }
  if (ev.code === 'KeyH' && state.screen === 'play') { state.message = currentHint(state); announce(); return; }
  if (ev.code === 'KeyM') { setMuted(!isMuted()); state.message = isMuted() ? 'Sound off.' : 'Sound on.'; announce(); return; }
  if (ev.code === 'KeyR' && state.screen === 'play') { restart(); return; }
  if (state.overlay === 'keypad') {
    if (/^Digit[0-9]$/.test(ev.code)) { keypadPress(state, ev.code.slice(5)); afterAction(null); }
    else if (/^Numpad[0-9]$/.test(ev.code)) { keypadPress(state, ev.code.slice(6)); afterAction(null); }
    else if (ev.code === 'Enter') { keypadPress(state, 'enter'); afterAction(null); }
    else if (ev.code === 'Backspace') { keypadPress(state, 'clear'); afterAction(null); }
  }
});

function paint(t) {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1a20'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW.width, VIEW.height); ctx.clip();
  draw(ctx, state, t, best);
  drawOverlay(ctx, state, t);
  ctx.restore();
}

if (shot) {
  stageShot(shot, state);
  let painted = 0;
  const frame = () => {
    paint(2.5);
    painted += 1;
    if (painted < 3) requestAnimationFrame(frame);
    else window.__shotReady = true;
  };
  requestAnimationFrame(frame);
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (state.screen === 'play') { state.time += dt; state.idle += dt; }
    paint(now / 1000);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  announce();
}
