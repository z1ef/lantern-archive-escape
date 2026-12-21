// The Lantern Archive — layout, palette and tuning in one place.
// Three chambers share one 1280x720 frame: the Reading Nook, the Vault
// Door and the Pump & Vent room. Every lock, clue and gauge is visible at
// once, because the puzzle is watching one archive change state as its
// paper clues burn.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const COSTS = { burnOil: 1, burnAir: 20, wrongAir: 15, valveOil: 1, valveAir: 25, ventAir: 30 };
export const START = { oil: 2, air: 100 };

export const PALETTE = {
  ink: '#f4ead2', dim: '#b9c4b8', faint: '#7d8f83',
  wall: '#1d3a42', wallDark: '#12262e', wallLit: '#2a4d55',
  stone: '#33565f', stoneDark: '#213d45', trim: '#4d7a80',
  floor: '#27444c', floorDark: '#1a3138',
  brass: '#d9a441', brassDark: '#9c7024', steel: '#a8b8ae', steelDark: '#5f7268',
  door: '#3a2c22', doorDark: '#2a1f18', doorEdge: '#6b4a2c',
  parchment: '#f0dfb8', parchmentDark: '#d8c28f', paperInk: '#4a3620',
  green: '#57c785', red: '#d95f4b', amber: '#ffb84d', flame: '#ff9a3d',
  glow: 'rgba(255,184,77,0.20)', glowCore: 'rgba(255,214,140,0.34)',
  hud: '#0e2129', hudEdge: '#33565f', slot: '#16303a', slotEdge: '#4d7a80',
  bookA: '#a63d40', bookB: '#3f6d8e', bookC: '#5d8a5a', bookD: '#c98f2e', bookE: '#6d4a7a', bookF: '#8a5a33',
  bg: '#0b1a20',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'lantern-archive.best';

// Chamber bands across the frame.
export const CHAMBERS = [
  { id: 'nook', label: 'I · READING NOOK', x: 16, w: 392 },
  { id: 'vault', label: 'II · THE VAULT DOOR', x: 424, w: 432 },
  { id: 'pump', label: 'III · PUMP & VENT', x: 872, w: 392 },
];

// Clickable regions in logical coordinates. render.js draws exactly these
// shapes, so what a player sees is what a click can hit.
export const SPOTS = {
  bookshelf: { x: 36, y: 104, w: 178, h: 296, label: 'Bookshelf — six bound volumes' },
  hookKey:   { x: 302, y: 132, w: 58, h: 86, label: 'Brass key on a hook' },
  cabinet:   { x: 228, y: 196, w: 162, h: 168, label: 'Cabinet with a padlock — Lock 1' },
  desk:      { x: 228, y: 382, w: 162, h: 78, label: 'Reading desk' },
  painting:  { x: 36, y: 424, w: 178, h: 124, label: 'Painting — a harbour at night' },
  lantern:   { x: 438, y: 336, w: 74, h: 150, label: 'The archive lantern' },
  door:      { x: 532, y: 100, w: 250, h: 396, label: 'The vault door' },
  keypad:    { x: 556, y: 196, w: 96, h: 128, label: 'Keypad lock — Lock 2' },
  dials:     { x: 668, y: 196, w: 96, h: 128, label: 'Flame dials — Lock 3' },
  mosaic:    { x: 532, y: 508, w: 250, h: 52, label: 'Mosaic floor tiles' },
  vent:      { x: 904, y: 100, w: 190, h: 116, label: 'High vent' },
  winch:     { x: 904, y: 238, w: 96, h: 96, label: 'Vent winch — wants a crank' },
  valve:     { x: 1036, y: 326, w: 122, h: 122, label: 'Air pump valve' },
  crate:     { x: 904, y: 452, w: 140, h: 84, label: 'Wooden crate' },
  gauge:     { x: 1118, y: 100, w: 122, h: 116, label: 'Air gauge' },
};

export const OVERLAY = { x: 270, y: 92, w: 740, h: 500 };

export const BOOKS = [
  { id: 'sun', glyph: 'SUN', color: 'bookD' },
  { id: 'moon', glyph: 'MOON', color: 'bookB' },
  { id: 'wave', glyph: 'WAVE', color: 'bookC' },
  { id: 'star', glyph: 'STAR', color: 'bookA' },
  { id: 'key', glyph: 'KEY', color: 'bookE' },
  { id: 'eye', glyph: 'EYE', color: 'bookF' },
];
export const BOOK_ORDER = ['sun', 'moon', 'wave', 'star'];

export const ITEMS = {
  brassKey: { name: 'Brass key', icon: 'key' },
  screwdriver: { name: 'Screwdriver', icon: 'driver' },
  clueA: { name: 'Clue I — cabinet note', icon: 'paper' },
  clueB: { name: 'Clue II — drawer slip', icon: 'paper' },
  clueC: { name: 'Clue III — vent scrap', icon: 'paper' },
  crank: { name: 'Crank handle', icon: 'crank' },
  oilCan: { name: 'Oil can (+2 oil)', icon: 'can' },
};

export const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
