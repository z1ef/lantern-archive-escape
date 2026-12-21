// The Lantern Archive — zoom overlays: paper clues, the burn, the painting,
// the flame chart, the bookshelf, the mosaic, the keypad and the dials.
// Each overlay is one job, drawn large enough to read at a glance.

import { OVERLAY, PALETTE as P, FONT, FONT_UI, BOOKS, BOOK_ORDER, COSTS } from './config.js';
import { rr, text } from './render.js';
import { clueFront, clueHidden } from './state.js';

export function overlayClose() {
  const o = OVERLAY;
  return { x: o.x + o.w - 56, y: o.y + 14, w: 40, h: 40 };
}

export function keypadButtons() {
  const o = OVERLAY;
  const buttons = [];
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'enter'];
  keys.forEach((key, i) => {
    buttons.push({ key, x: o.x + 220 + (i % 3) * 104, y: o.y + 196 + Math.floor(i / 3) * 66, w: 92, h: 54 });
  });
  return buttons;
}

export function dialButtons() {
  const o = OVERLAY;
  const buttons = [];
  for (let i = 0; i < 3; i++) {
    buttons.push({ index: i, delta: 1, x: o.x + 130 + i * 180, y: o.y + 300, w: 70, h: 48, label: '+' });
    buttons.push({ index: i, delta: -1, x: o.x + 212 + i * 180, y: o.y + 300, w: 70, h: 48, label: '−' });
  }
  buttons.push({ confirm: true, x: o.x + o.w / 2 - 130, y: o.y + 386, w: 260, h: 56 });
  return buttons;
}

export function bookButtons() {
  const o = OVERLAY;
  return BOOKS.map((book, i) => ({ id: book.id, x: o.x + 70 + i * 104, y: o.y + 150, w: 88, h: 230 }));
}

export function burnButtonOverlay() {
  const o = OVERLAY;
  return { x: o.x + o.w / 2 - 170, y: o.y + 392, w: 340, h: 58 };
}

function wrapC(ctx, str, cx, y, maxW, size, color, lh = 26, font = FONT_UI) {
  ctx.font = `${size}px ${font}`;
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      text(ctx, line, cx, yy, size, color, 'center', font);
      line = w; yy += lh;
    } else line = t;
  }
  if (line) text(ctx, line, cx, yy, size, color, 'center', font);
  return yy;
}

function panel(ctx, title) {
  const o = OVERLAY;
  ctx.fillStyle = 'rgba(11,26,32,0.72)';
  ctx.fillRect(0, 58, 1280, 540);
  ctx.fillStyle = '#16303a';
  rr(ctx, o.x, o.y, o.w, o.h, 12); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, o.x, o.y, o.w, o.h, 12); ctx.stroke();
  text(ctx, title, o.x + o.w / 2, o.y + 36, 22, P.amber, 'center', FONT, 'bold');
  const c = overlayClose();
  ctx.fillStyle = P.slot; rr(ctx, c.x, c.y, c.w, c.h, 6); ctx.fill();
  text(ctx, '✕', c.x + 20, c.y + 21, 17, P.ink, 'center', FONT_UI, 'bold');
}

function parchment(ctx, x, y, w, h) {
  ctx.fillStyle = P.parchment;
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = P.parchmentDark; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 6); ctx.stroke();
}

function drawClue(ctx, state, t) {
  const id = state.overlay;
  const names = { clueA: 'CLUE I — THE CABINET NOTE', clueB: 'CLUE II — THE DRAWER SLIP', clueC: 'CLUE III — THE VENT SCRAP' };
  panel(ctx, names[id]);
  const o = OVERLAY;
  parchment(ctx, o.x + 90, o.y + 80, o.w - 180, 280);
  wrapC(ctx, clueFront(state, id), o.x + o.w / 2, o.y + 160, o.w - 280, 20, P.paperInk, 30, FONT);
  text(ctx, 'The back of the paper is blank — to the eye.', o.x + o.w / 2, o.y + 300, 14, P.paperInk, 'center', FONT, 'italic');
  text(ctx, 'Lantern heat blooms hidden ink. Fire keeps the paper.', o.x + o.w / 2, o.y + 328, 14, P.paperInk, 'center', FONT, 'italic');
  const b = burnButtonOverlay();
  const can = state.oil >= COSTS.burnOil;
  const pulse = can ? 0.8 + Math.sin(t * 5) * 0.2 : 0.4;
  ctx.fillStyle = `rgba(255,154,61,${pulse})`;
  rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
  text(ctx, can ? `HOLD TO THE FLAME  (−${COSTS.burnOil} oil, −${COSTS.burnAir} air)` : 'THE LANTERN IS DRY — FIND OIL', b.x + b.w / 2, b.y + 30, 16, P.paperInk, 'center', FONT_UI, 'bold');
  text(ctx, 'Your notebook keeps every number the flame shows. The clue itself burns away.', o.x + o.w / 2, o.y + 474, 13, P.dim, 'center');
}

function drawBurn(ctx, state, t) {
  const id = state.burnClue;
  panel(ctx, 'THE PAPER SPEAKS — THEN BURNS');
  const o = OVERLAY;
  parchment(ctx, o.x + 90, o.y + 80, o.w - 180, 280);
  // Burning edge: dark curl rising from the bottom, flame licking.
  const burnY = o.y + 360 - 60 - Math.sin(t * 2.2) * 8;
  ctx.fillStyle = '#2a1f18';
  ctx.fillRect(o.x + 90, burnY, o.w - 180, o.y + 360 - burnY);
  ctx.fillStyle = P.flame;
  for (let i = 0; i < 9; i++) {
    const fx = o.x + 130 + i * 62;
    const fh = 26 + Math.sin(t * 11 + i * 1.7) * 10;
    ctx.beginPath(); ctx.ellipse(fx, burnY - fh / 3, 9, fh, 0, 0, Math.PI * 2); ctx.fill();
  }
  wrapC(ctx, clueHidden(state, id), o.x + o.w / 2, o.y + 170, o.w - 280, 21, P.paperInk, 32, FONT);
  text(ctx, 'Copied into your notebook ✓', o.x + o.w / 2, o.y + 262, 16, '#3f6d3a', 'center', FONT_UI, 'bold');
  text(ctx, `Oil left: ${state.oil} · Air left: ${state.air}`, o.x + o.w / 2, o.y + 300, 15, P.paperInk, 'center');
  text(ctx, 'The clue is ash now. Knowledge is not.', o.x + o.w / 2, o.y + 410, 15, P.amber, 'center', FONT, 'italic');
  text(ctx, 'Click ✕ to return to the room.', o.x + o.w / 2, o.y + 442, 13, P.dim, 'center');
}

function drawPainting(ctx, state) {
  panel(ctx, 'A HARBOUR AT NIGHT');
  const o = OVERLAY;
  ctx.fillStyle = '#101c2e';
  rr(ctx, o.x + 110, o.y + 80, o.w - 220, 300, 6); ctx.fill();
  ctx.strokeStyle = P.brassDark; ctx.lineWidth = 6; rr(ctx, o.x + 110, o.y + 80, o.w - 220, 300, 6); ctx.stroke();
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.arc(o.x + o.w - 190, o.y + 150, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d3a5f';
  ctx.fillRect(o.x + 118, o.y + 300, o.w - 236, 72);
  ctx.fillStyle = P.ink;
  const pos = [[60, 60], [130, 40], [200, 70], [270, 44], [330, 84], [90, 110], [170, 120], [250, 130], [310, 140]];
  for (let i = 0; i < state.digits[1]; i++) {
    const [sx, sy] = pos[i];
    const x = o.x + 110 + sx, y = o.y + 80 + sy;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + k * (Math.PI * 4 / 5);
      const px = x + Math.cos(a) * 11, py = y + Math.sin(a) * 11;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  wrapC(ctx, `Count what shines: ${state.digits[1]} star${state.digits[1] === 1 ? '' : 's'}. The code's second digit is ${state.digits[1]} — copied into your notebook ✓.`, o.x + o.w / 2, o.y + 424, o.w - 160, 16, P.ink, 24);
}

function drawChart(ctx, state) {
  panel(ctx, 'CHART OF FLAME MARKS');
  const o = OVERLAY;
  parchment(ctx, o.x + 90, o.y + 80, o.w - 180, 300);
  wrapC(ctx, '“Each burned clue shows a flame mark beneath its digit. Set the three dials to the flame marks, in the order the flames rose: Clue I, then II, then III.”', o.x + o.w / 2, o.y + 150, o.w - 280, 19, P.paperInk, 28, FONT);
  state.flames.forEach((fl, i) => {
    const x = o.x + o.w / 2 - 110 + i * 110;
    ctx.fillStyle = state.flameFound[i] ? P.amber : P.slot;
    ctx.beginPath(); ctx.ellipse(x, o.y + 262, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, state.flameFound[i] ? String(fl) : '?', x, o.y + 264, 22, state.flameFound[i] ? P.paperInk : P.faint, 'center', FONT_UI, 'bold');
    text(ctx, ['I', 'II', 'III'][i], x, o.y + 312, 13, P.paperInk, 'center', FONT_UI, 'bold');
  });
  wrapC(ctx, 'The dials reward understanding, not guessing: a wrong confirm costs air, and there are a thousand wrong settings.', o.x + o.w / 2, o.y + 420, o.w - 160, 14, P.dim, 22);
}

function drawBooks(ctx, state) {
  panel(ctx, 'THE BOOKSHELF — PULL IN THE FLOOR\'S ORDER');
  const o = OVERLAY;
  for (const b of bookButtons()) {
    const book = BOOKS.find((x) => x.id === b.id);
    const pulled = state.bookSeq.includes(b.id) || state.flags.drawerOpen;
    ctx.fillStyle = P[book.color];
    rr(ctx, b.x, b.y + (pulled ? 26 : 0), b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = pulled ? P.amber : P.ink; ctx.lineWidth = pulled ? 3 : 1.5;
    rr(ctx, b.x, b.y + (pulled ? 26 : 0), b.w, b.h, 5); ctx.stroke();
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (pulled ? 26 : 0));
    ctx.rotate(-Math.PI / 2);
    text(ctx, book.glyph, 0, 0, 20, P.ink, 'center', FONT_UI, 'bold');
    ctx.restore();
  }
  text(ctx, state.flags.drawerOpen
    ? 'The drawer stands open. Clue II and the crank are yours.'
    : `Pulled ${state.bookSeq.length} of ${BOOK_ORDER.length}. A wrong volume resets the shelf. The mosaic floor knows the order.`,
    o.x + o.w / 2, o.y + 434, 15, P.ink, 'center');
}

function drawMosaic(ctx, state) {
  panel(ctx, 'THE MOSAIC FLOOR');
  const o = OVERLAY;
  const glyphs = ['SUN', 'MOON', 'WAVE', 'STAR'];
  glyphs.forEach((g, i) => {
    const x = o.x + 110 + i * 140;
    ctx.fillStyle = [P.bookD, P.bookB, P.bookC, P.bookA][i];
    rr(ctx, x, o.y + 150, 110, 110, 8); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2; rr(ctx, x, o.y + 150, 110, 110, 8); ctx.stroke();
    text(ctx, g, x + 55, o.y + 206, 20, P.ink, 'center', FONT_UI, 'bold');
    if (i < 3) text(ctx, '→', x + 125, o.y + 206, 22, P.amber, 'center', FONT_UI, 'bold');
  });
  wrapC(ctx, 'Four tiles, worn in sequence by generations of archivists: SUN, then MOON, then WAVE, then STAR. Pull the bookshelf volumes in this order.', o.x + o.w / 2, o.y + 330, o.w - 160, 16, P.ink, 24);
  void state;
}

function drawKeypad(ctx, state) {
  panel(ctx, 'KEYPAD LOCK — LOCK 2 OF 3');
  const o = OVERLAY;
  ctx.fillStyle = '#0a1a12';
  rr(ctx, o.x + 220, o.y + 86, 300, 62, 6); ctx.fill();
  ctx.strokeStyle = P.green; ctx.lineWidth = 2; rr(ctx, o.x + 220, o.y + 86, 300, 62, 6); ctx.stroke();
  text(ctx, state.keypadEntry.padEnd(4, '·').split('').join(' '), o.x + 370, o.y + 118, 34, P.green, 'center', FONT_UI, 'bold');
  text(ctx, 'Notebook:', o.x + 560, o.y + 104, 13, P.dim, 'left', FONT_UI, 'bold');
  state.digits.forEach((d, i) => {
    text(ctx, state.found[i] ? String(d) : '?', o.x + 560 + i * 30, o.y + 132, 20, state.found[i] ? P.parchment : P.faint, 'left', FONT_UI, 'bold');
  });
  for (const b of keypadButtons()) {
    ctx.fillStyle = b.key === 'enter' ? P.green : b.key === 'clear' ? P.red : P.slot;
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.strokeStyle = P.slotEdge; ctx.lineWidth = 1.5; rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.stroke();
    text(ctx, b.key === 'enter' ? 'ENTER' : b.key === 'clear' ? 'CLEAR' : b.key, b.x + b.w / 2, b.y + 28, b.key.length > 1 ? 14 : 22, b.key === 'enter' || b.key === 'clear' ? P.paperInk : P.ink, 'center', FONT_UI, 'bold');
  }
  text(ctx, `Every wrong code costs ${COSTS.wrongAir} air. Read the notebook twice.`, o.x + o.w / 2, o.y + 476, 13, P.amber, 'center');
}

function drawDials(ctx, state) {
  panel(ctx, 'FLAME DIALS — LOCK 3 OF 3');
  const o = OVERLAY;
  for (let i = 0; i < 3; i++) {
    const cx = o.x + 200 + i * 180, cy = o.y + 210;
    ctx.fillStyle = P.parchment;
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.paperInk; ctx.lineWidth = 3; ctx.stroke();
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * Math.PI * 2 - Math.PI / 2;
      text(ctx, String(n), cx + Math.cos(a) * 46, cy + Math.sin(a) * 46, 13, P.paperInk, 'center', FONT_UI, 'bold');
    }
    const ang = (state.dialValues[i] / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = P.red; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * 40, cy + Math.sin(ang) * 40); ctx.stroke();
    text(ctx, ['FLAME I', 'FLAME II', 'FLAME III'][i], cx, cy + 84, 13, P.dim, 'center', FONT_UI, 'bold');
    text(ctx, state.flameFound[i] ? `notebook: ${state.flames[i]}` : 'notebook: ?', cx, cy + 104, 12, state.flameFound[i] ? P.amber : P.faint, 'center');
  }
  for (const b of dialButtons()) {
    ctx.fillStyle = b.confirm ? P.green : P.slot;
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.strokeStyle = P.slotEdge; ctx.lineWidth = 1.5; rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.stroke();
    text(ctx, b.confirm ? 'CONFIRM SETTING' : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.confirm ? 16 : 22, b.confirm ? P.paperInk : P.ink, 'center', FONT_UI, 'bold');
  }
  text(ctx, `The chart's order: flames as they rose. A wrong confirm costs ${COSTS.wrongAir} air.`, o.x + o.w / 2, o.y + 476, 13, P.amber, 'center');
}

function drawHelp(ctx, state) {
  panel(ctx, 'HOW TO ESCAPE THE LANTERN ARCHIVE');
  const o = OVERLAY;
  const lines = [
    'Goal: open all 3 locks on the vault door, then click the door.',
    'Search: click objects in the three chambers. Hover names them.',
    'Inventory: click an item to select it; click a clue to read it.',
    'Burn: with a clue open, HOLD TO THE FLAME. Burning costs 1 oil and 20 air,',
    'reveals a code digit and a flame mark, and destroys the paper.',
    'Your notebook (top) keeps every number a flame showed.',
    'Oil is one purse: the air pump burns 1 oil to give back 25 air.',
    'Wrong keypad codes and dial confirms cost 15 air. Air at 0 ends the run.',
    'Chain: key → cabinet → clue I · painting stars · mosaic → books → clue II + crank',
    '→ winch + screwdriver → vent oil + clue III → keypad → flame dials → door.',
    'Keys: H hint (glows when the room stalls) · R restart · M sound · Esc close.',
    'Every run deals a fresh code from its seed. Best escape time is kept.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, o.x + 60, o.y + 104 + i * 30, 15, P.ink, 'left');
  });
  void state;
}

export function drawOverlay(ctx, state, t) {
  if (!state.overlay) return;
  const id = state.overlay;
  if (id === 'clueA' || id === 'clueB' || id === 'clueC') drawClue(ctx, state, t);
  else if (id === 'burn') drawBurn(ctx, state, t);
  else if (id === 'painting') drawPainting(ctx, state);
  else if (id === 'chart') drawChart(ctx, state);
  else if (id === 'books') drawBooks(ctx, state);
  else if (id === 'mosaic') drawMosaic(ctx, state);
  else if (id === 'keypad') drawKeypad(ctx, state);
  else if (id === 'dials') drawDials(ctx, state);
  else if (id === 'help') drawHelp(ctx, state);
}
