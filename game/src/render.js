// The Lantern Archive — renderer: the three-chamber panorama, HUD and
// inventory. The lantern's glow shrinks as its oil falls, so the coupled
// dilemma is visible in every frame: light and breath share one purse.

import { VIEW, CHAMBERS, SPOTS, PALETTE as P, FONT, FONT_UI, ITEMS, BOOKS } from './config.js';
import { locksOpen, score } from './state.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'left', font = FONT_UI, weight = '') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lh = 24, align = 'left') {
  ctx.font = `${size}px ${FONT_UI}`;
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      text(ctx, line, x, yy, size, color, align);
      line = w; yy += lh;
    } else line = t;
  }
  if (line) text(ctx, line, x, yy, size, color, align);
  return yy;
}

function drawWalls(ctx, t) {
  ctx.fillStyle = P.wallDark;
  ctx.fillRect(0, 58, VIEW.width, 540);
  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let y = 92; y < 560; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke(); }
  for (let x = 30; x < VIEW.width; x += 90) { ctx.beginPath(); ctx.moveTo(x, 58); ctx.lineTo(x, 560); ctx.stroke(); }
  // Floor.
  ctx.fillStyle = P.floor;
  ctx.fillRect(0, 560, VIEW.width, 38);
  ctx.fillStyle = P.floorDark;
  ctx.fillRect(0, 560, VIEW.width, 4);
  // Chamber arches and labels.
  for (const c of CHAMBERS) {
    ctx.fillStyle = P.wall;
    ctx.fillRect(c.x, 58, c.w, 502);
    ctx.strokeStyle = P.trim;
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 4, 62, c.w - 8, 494);
    ctx.fillStyle = P.stoneDark;
    ctx.fillRect(c.x + 4, 62, c.w - 8, 30);
    text(ctx, c.label, c.x + c.w / 2, 78, 15, P.amber, 'center', FONT, 'bold');
  }
  // Pillars between chambers.
  for (const px of [408, 856]) {
    ctx.fillStyle = P.stoneDark;
    ctx.fillRect(px, 58, 16, 502);
    ctx.fillStyle = P.stone;
    ctx.fillRect(px + 3, 58, 4, 502);
  }
  void t;
}

function lanternGlow(ctx, state, t) {
  const cx = 475, cy = 392;
  const oilFrac = Math.min(1, state.oil / 3);
  const flicker = 1 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 13.7) * 0.02;
  const radius = (190 + 320 * oilFrac) * flicker;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
  g.addColorStop(0, P.glowCore);
  g.addColorStop(0.35, P.glow);
  g.addColorStop(1, 'rgba(255,184,77,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

function drawKey(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.arc(x, y, 10 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 * s, y + 6 * s); ctx.lineTo(x + 26 * s, y + 24 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 20 * s, y + 18 * s); ctx.lineTo(x + 30 * s, y + 12 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 26 * s, y + 24 * s); ctx.lineTo(x + 36 * s, y + 18 * s); ctx.stroke();
}

function drawPadlock(ctx, x, y, open) {
  ctx.fillStyle = open ? P.green : P.brass;
  rr(ctx, x - 16, y, 32, 26, 4); ctx.fill();
  ctx.strokeStyle = open ? P.green : P.brassDark; ctx.lineWidth = 5;
  ctx.beginPath();
  if (open) ctx.arc(x + 6, y, 11, Math.PI, Math.PI * 1.9);
  else ctx.arc(x, y, 11, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = P.wallDark;
  ctx.beginPath(); ctx.arc(x, y + 12, 4, 0, Math.PI * 2); ctx.fill();
}

function drawLamp(ctx, x, y, on, label) {
  ctx.fillStyle = on ? P.green : P.red;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x, y + 22, 11, P.ink, 'center', FONT_UI, 'bold');
}

function drawNook(ctx, state) {
  const f = state.flags;
  // Bookshelf.
  const b = SPOTS.bookshelf;
  ctx.fillStyle = P.doorDark; rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
  ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 3; rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.stroke();
  const bw = 22;
  BOOKS.forEach((book, i) => {
    const bx = b.x + 14 + i * (bw + 4);
    const pulled = state.bookSeq.includes(book.id) || f.drawerOpen;
    ctx.fillStyle = P[book.color];
    rr(ctx, bx, b.y + 26 + (pulled ? 12 : 0), bw, 120, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(bx, b.y + 40 + (pulled ? 12 : 0), bw, 4);
    ctx.save();
    ctx.translate(bx + bw / 2, b.y + 120 + (pulled ? 12 : 0));
    ctx.rotate(-Math.PI / 2);
    text(ctx, book.glyph, 0, 0, 12, P.ink, 'center', FONT_UI, 'bold');
    ctx.restore();
  });
  // Drawer under the shelf.
  ctx.fillStyle = f.drawerOpen ? P.parchmentDark : P.door;
  rr(ctx, b.x + 12, b.y + 170, b.w - 24, 52, 4); ctx.fill();
  ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 2; rr(ctx, b.x + 12, b.y + 170, b.w - 24, 52, 4); ctx.stroke();
  text(ctx, f.drawerOpen ? 'DRAWER OPEN' : 'LOCKED DRAWER', b.x + b.w / 2, b.y + 196, 12, P.paperInk, 'center', FONT_UI, 'bold');
  ctx.fillStyle = P.stoneDark;
  ctx.fillRect(b.x + 12, b.y + 238, b.w - 24, 44);
  text(ctx, 'click shelf: pull books', b.x + b.w / 2, b.y + 260, 11, P.dim, 'center');
  // Hook + key.
  const h = SPOTS.hookKey;
  ctx.strokeStyle = P.steel; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(h.x + 29, h.y + 4); ctx.lineTo(h.x + 29, h.y + 22); ctx.stroke();
  ctx.beginPath(); ctx.arc(h.x + 29, h.y + 30, 8, 0, Math.PI * 1.4); ctx.stroke();
  if (!f.keyTaken) drawKey(ctx, h.x + 16, h.y + 44, 1, P.brass);
  else text(ctx, 'empty hook', h.x + 29, h.y + 52, 11, P.faint, 'center');
  // Cabinet + padlock.
  const c = SPOTS.cabinet;
  ctx.fillStyle = P.door; rr(ctx, c.x, c.y, c.w, c.h, 6); ctx.fill();
  ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 3; rr(ctx, c.x, c.y, c.w, c.h, 6); ctx.stroke();
  if (f.cabinetOpen) {
    ctx.fillStyle = P.parchment; rr(ctx, c.x + 16, c.y + 18, 58, 76, 3); ctx.fill();
    text(ctx, 'CHART', c.x + 45, c.y + 40, 12, P.paperInk, 'center', FONT_UI, 'bold');
    text(ctx, 'flame marks', c.x + 45, c.y + 58, 10, P.paperInk, 'center');
    text(ctx, 'click: read', c.x + 45, c.y + 76, 10, P.paperInk, 'center');
    ctx.fillStyle = P.steel;
    ctx.fillRect(c.x + 96, c.y + 30, 8, 60);
    text(ctx, 'tools', c.x + 110, c.y + 110, 10, P.dim, 'center');
  } else {
    ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 14, c.y + 14, c.w - 28, c.h - 28);
  }
  drawPadlock(ctx, c.x + c.w / 2, c.y + c.h / 2 - 6, state.locks.padlock);
  drawLamp(ctx, c.x + c.w - 22, c.y + 22, state.locks.padlock, 'LOCK 1');
  // Desk.
  const d = SPOTS.desk;
  ctx.fillStyle = P.door; rr(ctx, d.x, d.y, d.w, 18, 3); ctx.fill();
  ctx.fillRect(d.x + 10, d.y + 18, 12, d.h - 18);
  ctx.fillRect(d.x + d.w - 22, d.y + 18, 12, d.h - 18);
  ctx.fillStyle = P.parchment; rr(ctx, d.x + 52, d.y - 12, 56, 14, 2); ctx.fill();
  text(ctx, 'archive desk', d.x + d.w / 2, d.y + 34, 11, P.dim, 'center');
  // Painting with stars (plain-sight clue).
  const p = SPOTS.painting;
  ctx.fillStyle = '#101c2e'; rr(ctx, p.x, p.y, p.w, p.h, 4); ctx.fill();
  ctx.strokeStyle = P.brassDark; ctx.lineWidth = 5; rr(ctx, p.x, p.y, p.w, p.h, 4); ctx.stroke();
  ctx.fillStyle = '#1d3a5f';
  ctx.fillRect(p.x + 8, p.y + p.h - 34, p.w - 16, 26);
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.arc(p.x + p.w - 34, p.y + 30, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.ink;
  const starPos = [[24, 22], [52, 14], [80, 28], [106, 16], [128, 34], [38, 44], [70, 48], [96, 52], [120, 58]];
  for (let i = 0; i < state.digits[1]; i++) {
    const [sx, sy] = starPos[i];
    ctx.beginPath(); ctx.arc(p.x + sx, p.y + sy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'a harbour at night', p.x + p.w / 2, p.y + p.h - 12, 11, P.dim, 'center', FONT, 'italic');
}

function drawVault(ctx, state, t) {
  const f = state.flags;
  // Lantern pedestal.
  const l = SPOTS.lantern;
  ctx.fillStyle = P.stone; rr(ctx, l.x + 8, l.y + 96, 58, 54, 4); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 2; rr(ctx, l.x + 8, l.y + 96, 58, 54, 4); ctx.stroke();
  ctx.fillStyle = P.stoneDark;
  ctx.fillRect(l.x + 14, l.y + 112, 46, 5);
  ctx.fillRect(l.x + 14, l.y + 128, 46, 5);
  text(ctx, 'pedestal', l.x + 37, l.y + 141, 9, P.dim, 'center');
  const lx = l.x + 37, ly = l.y + 52;
  ctx.strokeStyle = P.brassDark; ctx.lineWidth = 3;
  ctx.strokeRect(lx - 18, ly - 30, 36, 58);
  ctx.beginPath(); ctx.moveTo(lx - 18, ly - 30); ctx.lineTo(lx, ly - 44); ctx.lineTo(lx + 18, ly - 30); ctx.stroke();
  if (state.oil > 0) {
    const fh = 16 + Math.sin(t * 9) * 2;
    ctx.fillStyle = P.flame;
    ctx.beginPath(); ctx.ellipse(lx, ly + 4, 7, fh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.ellipse(lx, ly + 8, 3.5, fh * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    text(ctx, 'dry', lx, ly, 12, P.red, 'center', FONT_UI, 'bold');
  }
  text(ctx, `OIL ${state.oil}`, lx, l.y + 168, 12, P.amber, 'center', FONT_UI, 'bold');
  // Vault door.
  const d = SPOTS.door;
  const open = locksOpen(state) === 3;
  ctx.fillStyle = open ? '#ffe9b0' : P.doorDark;
  rr(ctx, d.x, d.y, d.w, d.h, 10); ctx.fill();
  ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 5; rr(ctx, d.x, d.y, d.w, d.h, 10); ctx.stroke();
  if (!open) {
    ctx.fillStyle = P.door;
    rr(ctx, d.x + 14, d.y + 14, d.w - 28, d.h - 28, 8); ctx.fill();
    ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 28, d.y + 28, d.w - 56, 120);
    ctx.strokeRect(d.x + 28, d.y + 250, d.w - 56, 110);
    // Wheel handle.
    ctx.strokeStyle = P.brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(d.x + d.w / 2, d.y + 306, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d.x + d.w / 2 - 26, d.y + 306); ctx.lineTo(d.x + d.w / 2 + 26, d.y + 306); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d.x + d.w / 2, d.y + 280); ctx.lineTo(d.x + d.w / 2, d.y + 332); ctx.stroke();
  } else {
    const dg = ctx.createRadialGradient(d.x + d.w / 2, d.y + 180, 20, d.x + d.w / 2, d.y + 180, 240);
    dg.addColorStop(0, 'rgba(255,244,200,0.95)');
    dg.addColorStop(1, 'rgba(255,233,176,0.25)');
    ctx.fillStyle = dg;
    rr(ctx, d.x + 14, d.y + 14, d.w - 28, d.h - 28, 8); ctx.fill();
    text(ctx, 'OPEN', d.x + d.w / 2, d.y + 120, 36, P.paperInk, 'center', FONT, 'bold');
    text(ctx, 'click to step out', d.x + d.w / 2, d.y + 154, 14, P.paperInk, 'center');
  }
  text(ctx, 'THE VAULT DOOR', d.x + d.w / 2, d.y + 34, 15, P.amber, 'center', FONT, 'bold');
  // Keypad on the door.
  const k = SPOTS.keypad;
  ctx.fillStyle = P.hud; rr(ctx, k.x, k.y, k.w, k.h, 6); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 2; rr(ctx, k.x, k.y, k.w, k.h, 6); ctx.stroke();
  ctx.fillStyle = '#0a1a12'; rr(ctx, k.x + 10, k.y + 10, k.w - 20, 24, 3); ctx.fill();
  text(ctx, state.locks.keypad ? 'OPEN' : '····', k.x + k.w / 2, k.y + 23, 15, P.green, 'center', FONT_UI, 'bold');
  for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) {
    ctx.fillStyle = P.slot; rr(ctx, k.x + 12 + c2 * 26, k.y + 42 + r * 24, 20, 18, 3); ctx.fill();
    text(ctx, String(r * 3 + c2 + 1), k.x + 22 + c2 * 26, k.y + 52 + r * 24, 11, P.ink, 'center');
  }
  drawLamp(ctx, k.x + k.w / 2, k.y + k.h - 16, state.locks.keypad, 'LOCK 2');
  // Dials on the door.
  const dl = SPOTS.dials;
  ctx.fillStyle = P.hud; rr(ctx, dl.x, dl.y, dl.w, dl.h, 6); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 2; rr(ctx, dl.x, dl.y, dl.w, dl.h, 6); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const cx = dl.x + 20 + i * 28, cy = dl.y + 44;
    ctx.fillStyle = P.parchment; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.paperInk; ctx.lineWidth = 2; ctx.stroke();
    const ang = (state.dialValues[i] / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * 10, cy + Math.sin(ang) * 10); ctx.stroke();
    text(ctx, String(state.dialValues[i]), cx, cy + 26, 12, P.ink, 'center', FONT_UI, 'bold');
  }
  text(ctx, 'flame dials', dl.x + dl.w / 2, dl.y + 86, 11, P.dim, 'center');
  drawLamp(ctx, dl.x + dl.w / 2, dl.y + dl.h - 16, state.locks.dials, 'LOCK 3');
  // Mosaic floor tiles.
  const m = SPOTS.mosaic;
  const glyphs = ['SUN', 'MOON', 'WAVE', 'STAR'];
  glyphs.forEach((g, i) => {
    const tx = m.x + 6 + i * 62;
    ctx.fillStyle = [P.bookD, P.bookB, P.bookC, P.bookA][i];
    rr(ctx, tx, m.y, 54, 44, 4); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; rr(ctx, tx, m.y, 54, 44, 4); ctx.stroke();
    text(ctx, g, tx + 27, m.y + 23, 12, P.ink, 'center', FONT_UI, 'bold');
  });
  text(ctx, 'mosaic floor — click to read', m.x + m.w / 2, m.y + 60, 10, P.faint, 'center');
  void f;
}

function drawPump(ctx, state) {
  const f = state.flags;
  // Vent.
  const v = SPOTS.vent;
  ctx.fillStyle = P.stoneDark; rr(ctx, v.x, v.y, v.w, v.h, 6); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 3; rr(ctx, v.x, v.y, v.w, v.h, 6); ctx.stroke();
  if (f.ventOpen) {
    ctx.fillStyle = '#0a1a12'; rr(ctx, v.x + 12, v.y + 12, v.w - 24, v.h - 24, 4); ctx.fill();
    if (!f.oilTaken) {
      ctx.fillStyle = P.amber; rr(ctx, v.x + 36, v.y + 44, 30, 42, 4); ctx.fill();
      text(ctx, 'OIL', v.x + 51, v.y + 66, 11, P.paperInk, 'center', FONT_UI, 'bold');
      ctx.fillStyle = P.parchment; rr(ctx, v.x + 96, v.y + 40, 52, 40, 3); ctx.fill();
      text(ctx, 'CLUE III', v.x + 122, v.y + 61, 10, P.paperInk, 'center', FONT_UI, 'bold');
      text(ctx, 'click vent: take both', v.x + v.w / 2, v.y + v.h - 14, 11, P.amber, 'center');
    } else text(ctx, 'fresh air flows in', v.x + v.w / 2, v.y + v.h / 2, 13, P.green, 'center');
  } else {
    ctx.strokeStyle = P.steelDark; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(v.x + 16, v.y + 24 + i * 22); ctx.lineTo(v.x + v.w - 16, v.y + 24 + i * 22); ctx.stroke(); }
    text(ctx, f.winchCranked ? 'grate open — screws hold' : 'chained grate', v.x + v.w / 2, v.y + v.h - 14, 11, P.dim, 'center');
  }
  // Air gauge.
  const g = SPOTS.gauge;
  ctx.fillStyle = P.hud; rr(ctx, g.x, g.y, g.w, g.h, 6); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 2; rr(ctx, g.x, g.y, g.w, g.h, 6); ctx.stroke();
  const gx = g.x + g.w / 2, gy = g.y + 52;
  ctx.fillStyle = P.parchment; ctx.beginPath(); ctx.arc(gx, gy, 32, 0, Math.PI * 2); ctx.fill();
  const ang = Math.PI * 0.75 + (state.air / 100) * Math.PI * 1.5;
  ctx.strokeStyle = state.air > 35 ? P.paperInk : P.red; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(ang) * 26, gy + Math.sin(ang) * 26); ctx.stroke();
  text(ctx, `AIR ${state.air}`, gx, g.y + 100, 13, state.air > 35 ? P.ink : P.red, 'center', FONT_UI, 'bold');
  // Winch.
  const w = SPOTS.winch;
  ctx.fillStyle = P.stoneDark; rr(ctx, w.x, w.y, w.w, w.h, 6); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 2; rr(ctx, w.x, w.y, w.w, w.h, 6); ctx.stroke();
  ctx.strokeStyle = f.winchCranked ? P.green : P.brass; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(w.x + 48, w.y + 42, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w.x + 48, w.y + 42); ctx.lineTo(w.x + 48, w.y + 20); ctx.stroke();
  text(ctx, f.winchCranked ? 'winch done' : 'needs crank', w.x + 48, w.y + 82, 11, P.dim, 'center');
  // Air pump valve.
  const va = SPOTS.valve;
  ctx.fillStyle = P.stoneDark; rr(ctx, va.x, va.y, va.w, va.h, 6); ctx.fill();
  ctx.strokeStyle = P.trim; ctx.lineWidth = 2; rr(ctx, va.x, va.y, va.w, va.h, 6); ctx.stroke();
  ctx.strokeStyle = P.red; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(va.x + 61, va.y + 48, 28, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(va.x + 33, va.y + 48); ctx.lineTo(va.x + 89, va.y + 48); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(va.x + 61, va.y + 20); ctx.lineTo(va.x + 61, va.y + 76); ctx.stroke();
  text(ctx, 'AIR PUMP', va.x + 61, va.y + 94, 12, P.ink, 'center', FONT_UI, 'bold');
  text(ctx, 'burns 1 oil → +25 air', va.x + 61, va.y + 110, 10, P.amber, 'center');
  // Crate.
  const cr = SPOTS.crate;
  ctx.fillStyle = P.door; rr(ctx, cr.x, cr.y, cr.w, cr.h, 4); ctx.fill();
  ctx.strokeStyle = P.doorEdge; ctx.lineWidth = 3; rr(ctx, cr.x, cr.y, cr.w, cr.h, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cr.x, cr.y); ctx.lineTo(cr.x + cr.w, cr.y + cr.h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cr.x + cr.w, cr.y); ctx.lineTo(cr.x, cr.y + cr.h); ctx.stroke();
  text(ctx, 'PAPER BURNS.', cr.x + cr.w / 2, cr.y + 30, 11, P.parchment, 'center', FONT_UI, 'bold');
  text(ctx, 'NUMBERS DON\'T.', cr.x + cr.w / 2, cr.y + 48, 11, P.parchment, 'center', FONT_UI, 'bold');
}

function drawHud(ctx, state, best) {
  ctx.fillStyle = P.hud;
  ctx.fillRect(0, 0, VIEW.width, 58);
  ctx.fillStyle = P.hudEdge;
  ctx.fillRect(0, 58, VIEW.width, 2);
  text(ctx, 'THE LANTERN ARCHIVE', 16, 20, 17, P.amber, 'left', FONT, 'bold');
  text(ctx, 'every clue you burn lights the way out', 16, 42, 11, P.dim, 'left', FONT, 'italic');
  // Notebook: code digits + flame marks.
  text(ctx, 'NOTEBOOK  CODE', 420, 18, 11, P.dim, 'left', FONT_UI, 'bold');
  state.digits.forEach((d, i) => {
    const x = 540 + i * 34;
    ctx.fillStyle = state.found[i] ? P.parchment : P.slot;
    rr(ctx, x, 6, 28, 26, 3); ctx.fill();
    text(ctx, state.found[i] ? String(d) : '?', x + 14, 20, 16, state.found[i] ? P.paperInk : P.faint, 'center', FONT_UI, 'bold');
  });
  text(ctx, 'FLAMES', 420, 44, 11, P.dim, 'left', FONT_UI, 'bold');
  state.flames.forEach((fl, i) => {
    const x = 540 + i * 34;
    ctx.fillStyle = state.flameFound[i] ? P.amber : P.slot;
    rr(ctx, x, 32, 28, 20, 3); ctx.fill();
    text(ctx, state.flameFound[i] ? String(fl) : '?', x + 14, 43, 13, state.flameFound[i] ? P.paperInk : P.faint, 'center', FONT_UI, 'bold');
  });
  // Air bar.
  text(ctx, 'AIR', 700, 18, 11, P.dim, 'left', FONT_UI, 'bold');
  ctx.fillStyle = P.slot; rr(ctx, 740, 8, 180, 16, 4); ctx.fill();
  ctx.fillStyle = state.air > 35 ? P.green : P.red;
  rr(ctx, 740, 8, Math.max(0, 180 * state.air / 100), 16, 4); ctx.fill();
  text(ctx, String(state.air), 930, 17, 13, P.ink, 'left', FONT_UI, 'bold');
  // Oil flames.
  text(ctx, 'OIL', 700, 44, 11, P.dim, 'left', FONT_UI, 'bold');
  for (let i = 0; i < Math.max(3, state.oil); i++) {
    const x = 748 + i * 26;
    ctx.fillStyle = i < state.oil ? P.flame : P.slot;
    ctx.beginPath(); ctx.ellipse(x, 43, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Locks + timer.
  text(ctx, `LOCKS ${locksOpen(state)}/3`, 1010, 18, 14, P.ink, 'left', FONT_UI, 'bold');
  const mm = String(Math.floor(state.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.time % 60)).padStart(2, '0');
  text(ctx, `${mm}:${ss}`, 1010, 42, 13, P.dim, 'left');
  if (best) text(ctx, `best ${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}`, 1080, 42, 11, P.faint, 'left');
  text(ctx, `score ${score(state)}`, 1150, 18, 12, P.dim, 'left');
}

export function inventorySlots(state) {
  const ids = Object.keys(ITEMS).filter((id) => state.inventory.includes(id));
  return ids.map((id, i) => ({ id, x: 16 + i * 132, y: 644, w: 124, h: 64 }));
}

export function burnButton(state) {
  const sel = state.selected;
  if (!sel || !sel.startsWith('clue')) return null;
  const slot = inventorySlots(state).find((s) => s.id === sel);
  if (!slot) return null;
  return { x: slot.x, y: 612, w: 124, h: 28 };
}

export function hudButtons() {
  return [
    { id: 'hint', label: 'Hint (H)', x: 852, y: 644, w: 96, h: 64 },
    { id: 'help', label: 'How to play', x: 956, y: 644, w: 96, h: 64 },
    { id: 'restart', label: 'Restart (R)', x: 1060, y: 644, w: 96, h: 64 },
    { id: 'sound', label: 'Sound (M)', x: 1164, y: 644, w: 100, h: 64 },
  ];
}

function drawItemIcon(ctx, icon, cx, cy) {
  ctx.strokeStyle = P.brass; ctx.fillStyle = P.brass; ctx.lineWidth = 3;
  if (icon === 'key') drawKey(ctx, cx - 14, cy - 8, 0.9, P.brass);
  else if (icon === 'driver') {
    ctx.beginPath(); ctx.moveTo(cx - 14, cy + 12); ctx.lineTo(cx + 8, cy - 10); ctx.stroke();
    ctx.fillStyle = P.red; rr(ctx, cx + 4, cy - 16, 12, 12, 2); ctx.fill();
  } else if (icon === 'paper') {
    ctx.fillStyle = P.parchment; rr(ctx, cx - 12, cy - 14, 24, 28, 2); ctx.fill();
    ctx.strokeStyle = P.paperInk; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - 7, cy - 6); ctx.lineTo(cx + 7, cy - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 7, cy + 6); ctx.lineTo(cx + 3, cy + 6); ctx.stroke();
  } else if (icon === 'crank') {
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 14, cy - 12); ctx.stroke();
    ctx.fillStyle = P.red; ctx.beginPath(); ctx.arc(cx + 15, cy - 13, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'can') {
    ctx.fillStyle = P.amber; rr(ctx, cx - 10, cy - 8, 20, 24, 3); ctx.fill();
    text(ctx, 'OIL', cx, cy + 4, 9, P.paperInk, 'center', FONT_UI, 'bold');
  }
}

function drawBottom(ctx, state, t) {
  // Message bar.
  ctx.fillStyle = P.hud;
  ctx.fillRect(0, 598, VIEW.width, 122);
  ctx.fillStyle = P.hudEdge;
  ctx.fillRect(0, 598, VIEW.width, 2);
  wrap(ctx, state.message, 16, 612, 820, 15, P.ink, 18);
  // Stalled hint pulse: after 45 idle seconds the Hint button glows.
  const stalled = state.screen === 'play' && state.idle > 45;
  if (stalled) text(ctx, 'Stuck? The room has stalled — a hint is ready.', 852, 618, 12, P.amber, 'left');
  // Inventory.
  text(ctx, 'INVENTORY', 16, 640, 10, P.faint, 'left', FONT_UI, 'bold');
  const slots = inventorySlots(state);
  if (slots.length === 0) text(ctx, 'nothing yet — search the room', 16, 672, 13, P.faint, 'left');
  for (const s of slots) {
    const sel = state.selected === s.id;
    ctx.fillStyle = sel ? '#2a4d55' : P.slot;
    rr(ctx, s.x, s.y, s.w, s.h, 6); ctx.fill();
    ctx.strokeStyle = sel ? P.amber : P.slotEdge; ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, s.x, s.y, s.w, s.h, 6); ctx.stroke();
    drawItemIcon(ctx, ITEMS[s.id].icon, s.x + 24, s.y + 30);
    wrap(ctx, ITEMS[s.id].name, s.x + 46, s.y + 22, s.w - 50, 11, P.ink, 14);
  }
  const bb = burnButton(state);
  if (bb) {
    const pulse = 0.75 + Math.sin(t * 5) * 0.25;
    ctx.fillStyle = `rgba(255,154,61,${pulse})`;
    rr(ctx, bb.x, bb.y, bb.w, bb.h, 5); ctx.fill();
    text(ctx, 'HOLD TO FLAME', bb.x + bb.w / 2, bb.y + 15, 12, P.paperInk, 'center', FONT_UI, 'bold');
  }
  for (const b of hudButtons()) {
    ctx.fillStyle = b.id === 'hint' && stalled ? '#4a3418' : P.slot;
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.strokeStyle = b.id === 'hint' && stalled ? P.amber : P.slotEdge; ctx.lineWidth = 1.5;
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.stroke();
    wrap(ctx, b.label, b.x + b.w / 2, b.y + 32, b.w - 10, 12, P.ink, 15, 'center');
  }
  // Hover label.
  if (state.hoverLabel && state.screen === 'play' && !state.overlay) {
    const label = state.hoverLabel;
    ctx.font = `13px ${FONT_UI}`;
    const w = ctx.measureText(label).width + 18;
    const x = Math.min(VIEW.width - w - 8, Math.max(8, (state.hoverX ?? 0) + 14));
    const y = Math.max(66, (state.hoverY ?? 0) - 34);
    ctx.fillStyle = 'rgba(11,26,32,0.92)';
    rr(ctx, x, y, w, 26, 5); ctx.fill();
    ctx.strokeStyle = P.amber; ctx.lineWidth = 1; rr(ctx, x, y, w, 26, 5); ctx.stroke();
    text(ctx, label, x + w / 2, y + 14, 13, P.ink, 'center');
  }
  // Click flash ring.
  if (state.flash) {
    const age = t - state.flash.t;
    if (age < 0.45) {
      ctx.strokeStyle = `rgba(255,184,77,${1 - age / 0.45})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(state.flash.x, state.flash.y, 8 + age * 46, 0, Math.PI * 2); ctx.stroke();
    } else state.flash = null;
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(11,26,32,0.62)';
  ctx.fillRect(0, 58, VIEW.width, 540);
  const cx = VIEW.width / 2;
  ctx.fillStyle = 'rgba(14,33,41,0.95)';
  rr(ctx, cx - 380, 130, 760, 400, 12); ctx.fill();
  ctx.strokeStyle = P.brass; ctx.lineWidth = 2; rr(ctx, cx - 380, 130, 760, 400, 12); ctx.stroke();
  text(ctx, 'EVERY CLUE YOU BURN', cx, 190, 40, P.amber, 'center', FONT, 'bold');
  text(ctx, 'LIGHTS THE WAY OUT', cx, 236, 40, P.amber, 'center', FONT, 'bold');
  text(ctx, '— The Lantern Archive —', cx, 276, 17, P.dim, 'center', FONT, 'italic');
  wrap(ctx, 'Three chambers, three locks, one lantern. The archive\'s paper clues speak only in flame — and every burn spends the oil and air you need to live. Your notebook keeps what the fire shows. The paper does not survive it.', cx, 318, 640, 15, P.ink, 22, 'center');
  text(ctx, 'Click objects to search · select a clue to read it · hold it to the flame to burn it', cx, 400, 13, P.dim, 'center');
  text(ctx, 'H hint · R restart · M sound · Esc closes a zoom', cx, 424, 13, P.dim, 'center');
  const pulse = 0.8 + Math.sin(t * 3) * 0.2;
  ctx.fillStyle = `rgba(217,164,65,${pulse})`;
  rr(ctx, cx - 150, 452, 300, 56, 8); ctx.fill();
  text(ctx, 'ENTER THE ARCHIVE', cx, 481, 18, P.paperInk, 'center', FONT_UI, 'bold');
  void state;
}

function drawEnd(ctx, state, best) {
  const cx = VIEW.width / 2;
  const won = state.screen === 'win';
  ctx.fillStyle = won ? 'rgba(255,233,176,0.20)' : 'rgba(11,26,32,0.72)';
  ctx.fillRect(0, 58, VIEW.width, 540);
  ctx.fillStyle = 'rgba(14,33,41,0.96)';
  rr(ctx, cx - 340, 224, 680, 316, 12); ctx.fill();
  ctx.strokeStyle = won ? P.green : P.red; ctx.lineWidth = 2; rr(ctx, cx - 340, 224, 680, 316, 12); ctx.stroke();
  text(ctx, won ? 'YOU ESCAPED' : 'THE AIR RAN OUT', cx, 268, 38, won ? P.green : P.red, 'center', FONT, 'bold');
  wrap(ctx, won
    ? 'All three locks open. Behind you, three clues are ash — and every number they showed is safe in your notebook.'
    : 'Smoke fills the archive. The clues you burned are gone, but a fresh archive deals a fresh code.', cx, 306, 560, 15, P.ink, 22, 'center');
  const mm = Math.floor(state.time / 60), ss = String(Math.floor(state.time % 60)).padStart(2, '0');
  text(ctx, `time ${mm}:${ss} · moves ${state.moves} · wrong tries ${state.wrong} · clues burned ${state.burns} · air left ${state.air}`, cx, 364, 14, P.dim, 'center');
  text(ctx, `SCORE ${score(state)}`, cx, 398, 24, P.amber, 'center', FONT, 'bold');
  if (best) text(ctx, `best escape ${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}`, cx, 424, 13, P.dim, 'center');
  ctx.fillStyle = P.brass;
  rr(ctx, cx - 140, 448, 280, 54, 8); ctx.fill();
  text(ctx, 'PLAY AGAIN', cx, 476, 17, P.paperInk, 'center', FONT_UI, 'bold');
}

export function draw(ctx, state, t, best) {
  drawWalls(ctx, t);
  drawNook(ctx, state);
  drawVault(ctx, state, t);
  drawPump(ctx, state);
  lanternGlow(ctx, state, t);
  // Vignette for unease.
  const vg = ctx.createRadialGradient(640, 330, 380, 640, 330, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 58, VIEW.width, 540);
  drawHud(ctx, state, best);
  drawBottom(ctx, state, t);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (state.screen === 'win' || state.screen === 'lose') drawEnd(ctx, state, best);
}
