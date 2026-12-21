// The Lantern Archive — game state and rules.
//
// THE COUPLED DILEMMA: every clue you burn lights the way out. The archive's
// three paper clues carry hidden ink that only lantern heat can read — hold a
// clue to the flame and it speaks once, then it is ash. Each burn spends the
// lantern's oil and the room's air, and oil is also what the air pump burns
// to give air back. Oil is one purse for light and breath: spend it reading,
// or spend it breathing. The notebook keeps every number a flame showed, so
// burning is safe for knowledge and costly for survival — the order you burn
// in, and when you refill, is the real puzzle.

import { COSTS, START, BOOK_ORDER } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function createState(seed) {
  const rng = makeRng(seed);
  const digit = () => 1 + Math.floor(rng() * 9);
  const flame = () => Math.floor(rng() * 10);
  const state = {
    seed,
    digits: [digit(), digit(), digit(), digit()],   // keypad code, sources 1..4
    flames: [flame(), flame(), flame()],            // dial setting, burn order I, II, III
    screen: 'title',           // title | play | win | lose
    oil: START.oil,
    air: START.air,
    time: 0, moves: 0, wrong: 0, burns: 0, idle: 0,
    inventory: [],             // keys of ITEMS in config.js
    selected: null,
    found: [false, false, false, false],  // keypad digits discovered, in code order
    flameFound: [false, false, false],    // flame numbers discovered, in burn order
    locks: { padlock: false, keypad: false, dials: false },
    flags: {
      keyTaken: false, cabinetOpen: false, chartSeen: false,
      paintingSeen: false, mosaicSeen: false, drawerOpen: false,
      winchCranked: false, ventOpen: false, ventAirTaken: false,
      oilTaken: false, crateSeen: false,
    },
    bookSeq: [],               // books pulled so far, in order
    overlay: null,             // clueA | clueB | clueC | burn | painting | chart | books | mosaic | keypad | dials | help
    burnClue: null,            // which clue the burn overlay is showing
    keypadEntry: '',
    dialValues: [0, 0, 0],
    message: 'The archive door sealed behind you. Three locks, three paper clues, one lantern.',
    hintLevel: 0,
    lastEvent: null,           // sound cue: click|take|unlock|wrong|burn|pump|win|lose
    flash: null,               // {x,y,t} click feedback ring, set by the shell
  };
  return state;
}

function say(state, text, event = 'click') {
  state.message = text;
  state.lastEvent = event;
  state.idle = 0;
}

function spendAir(state, amount, why) {
  state.air = Math.max(0, state.air - amount);
  if (state.air <= 0) {
    state.screen = 'lose';
    say(state, 'The smoke wins. The archive keeps its secret — and its air.', 'lose');
    return false;
  }
  if (why) say(state, why);
  return true;
}

function wrongAttempt(state, what) {
  state.wrong += 1;
  spendAir(state, COSTS.wrongAir, `${what} — wrong. The room sighs out a little air. (−${COSTS.wrongAir} air)`);
  if (state.screen === 'play') state.lastEvent = 'wrong';
}

export function clueFront(state, id) {
  if (id === 'clueA') return '“Hold me to the flame and I will speak once. What I say, your notebook keeps. What I am, the fire keeps.”';
  if (id === 'clueB') return '“The second flame speaks second. The dials remember the order the flames rose.”';
  return '“The third flame speaks last. Breathe before you burn — the pump drinks the same oil as the light.”';
}

export function clueHidden(state, id) {
  if (id === 'clueA') return `Hidden ink blooms: the code begins with ${state.digits[0]}. Beneath it, a flame mark: ${state.flames[0]}.`;
  if (id === 'clueB') return `Hidden ink blooms: the code's third digit is ${state.digits[2]}. Beneath it, a flame mark: ${state.flames[1]}.`;
  return `Hidden ink blooms: the code ends with ${state.digits[3]}. Beneath it, a flame mark: ${state.flames[2]}.`;
}

export function currentHint(state) {
  const f = state.flags;
  if (!f.keyTaken) return 'Hint: something brass glints on a hook in the Reading Nook, in plain sight.';
  if (!state.locks.padlock) return 'Hint: select the brass key, then click the cabinet padlock (Lock 1).';
  if (!state.found[0]) return 'Hint: select Clue I and hold it to the lantern flame. Burning costs 1 oil and 20 air — your notebook keeps what it says.';
  if (!state.found[1]) return 'Hint: the harbour painting hides a number in plain sight. Count what shines.';
  if (!f.drawerOpen) return 'Hint: the mosaic floor names an order of books. Click the bookshelf and pull them in that order.';
  if (!state.found[2]) return 'Hint: burn Clue II at the lantern for the code\'s third digit.';
  if (!f.ventOpen) return 'Hint: the crank fits the vent winch; then the screwdriver opens the vent panel.';
  if (!state.found[3]) return 'Hint: pour the oil can if the lantern is low, then burn Clue III for the last digit.';
  if (!state.locks.keypad) return 'Hint: your notebook holds all four digits in order. Click the keypad (Lock 2).';
  if (!state.locks.dials) return 'Hint: the cabinet chart sets the dials — the flame marks, in the order the flames rose.';
  return 'Hint: all three locks are open. Click the vault door.';
}

export function clickSpot(state, id) {
  if (state.screen !== 'play' || state.overlay) return;
  state.moves += 1;
  const f = state.flags;
  switch (id) {
    case 'hookKey':
      if (f.keyTaken) return say(state, 'An empty hook. The key is in your pocket.');
      f.keyTaken = true; state.inventory.push('brassKey');
      return say(state, 'You take the brass key from its hook — it was in plain sight all along.', 'take');
    case 'cabinet':
      if (!state.locks.padlock) {
        if (state.selected === 'brassKey' || state.inventory.includes('brassKey')) {
          state.locks.padlock = true; f.cabinetOpen = true;
          state.inventory = state.inventory.filter((i) => i !== 'brassKey');
          state.inventory.push('screwdriver', 'clueA');
          state.selected = null;
          return say(state, 'Lock 1 of 3 opens. Inside: a screwdriver, a paper clue — and a chart of flame marks.', 'unlock');
        }
        return say(state, 'A brass padlock (Lock 1). It wants the brass key.');
      }
      f.chartSeen = true; state.overlay = 'chart';
      return say(state, 'You study the chart of flame marks taped inside the cabinet.');
    case 'desk':
      return say(state, 'A scarred reading desk. Above it, a hook; beside it, the cabinet.');
    case 'painting':
      f.paintingSeen = true; state.found[1] = true; state.overlay = 'painting';
      return say(state, 'A harbour at night, painted by someone who counted carefully.', 'take');
    case 'bookshelf':
      state.overlay = 'books';
      return say(state, f.drawerOpen
        ? 'The drawer under the shelf stands open and empty.'
        : 'Six bound volumes. Some order of pulling opens the drawer below — the floor may know it.');
    case 'mosaic':
      f.mosaicSeen = true; state.overlay = 'mosaic';
      return say(state, 'Four mosaic tiles in the floor, worn smooth by archivists\' feet.', 'take');
    case 'lantern':
      return say(state, state.oil > 0
        ? `The lantern burns steady. Oil for ${state.oil} more burn${state.oil === 1 ? '' : 's'}. Select a paper clue, then hold it to the flame.`
        : 'The lantern is dry and dark. The vent may hold oil — a crank and a screwdriver could open it.');
    case 'winch':
      if (f.winchCranked) return say(state, 'The winch has done its work; the vent grate hangs open.');
      if (!state.inventory.includes('crank')) return say(state, 'A winch with an empty socket. It wants a crank handle.');
      f.winchCranked = true;
      return say(state, 'The crank turns. Chains rattle — the vent\'s outer grate swings open. Screws still hold the inner panel.', 'unlock');
    case 'vent':
      if (!f.winchCranked) return say(state, 'A high vent behind a chained grate. The winch below could open it — with a crank.');
      if (!f.ventOpen) {
        if (!state.inventory.includes('screwdriver')) return say(state, 'Four screws hold the inner panel. You need a screwdriver.');
        f.ventOpen = true;
        state.air = Math.min(100, state.air + COSTS.ventAir);
        return say(state, `The screwdriver turns and fresh air rushes in (+${COSTS.ventAir} air). Inside the vent: an oil can and a paper scrap.`, 'unlock');
      }
      if (!f.oilTaken) {
        f.oilTaken = true; state.inventory.push('oilCan', 'clueC');
        return say(state, 'You take the oil can and Clue III from the vent.', 'take');
      }
      return say(state, 'The vent breathes cool air. Nothing else hides here.');
    case 'valve': {
      if (state.air >= 100) return say(state, 'The air gauge already reads full. Save the oil for reading.');
      if (state.oil < COSTS.valveOil) return say(state, 'The pump drinks lantern oil to push air in — and the lantern is dry.');
      state.oil -= COSTS.valveOil;
      state.air = Math.min(100, state.air + COSTS.valveAir);
      return say(state, `The pump burns a measure of oil and breathes for you (+${COSTS.valveAir} air, −${COSTS.valveOil} oil). Light or breath — one purse.`, 'pump');
    }
    case 'crate':
      f.crateSeen = true;
      return say(state, 'An empty crate, stencilled: “PAPER BURNS. NUMBERS DON\'T. WRITE THEM DOWN.”');
    case 'gauge':
      return say(state, `The gauge needle trembles at ${state.air} air. Burns cost ${COSTS.burnAir}, wrong codes cost ${COSTS.wrongAir}.`);
    case 'keypad':
      if (state.locks.keypad) return say(state, 'The keypad lock is already open.');
      state.overlay = 'keypad'; state.keypadEntry = '';
      return say(state, 'Four digits, in notebook order. Every wrong try costs air.');
    case 'dials':
      if (state.locks.dials) return say(state, 'The flame dials already hold their setting.');
      state.overlay = 'dials';
      return say(state, 'Three flame dials. The cabinet chart knows their setting. A wrong confirm costs air.');
    case 'door': {
      const open = [state.locks.padlock, state.locks.keypad, state.locks.dials].filter(Boolean).length;
      if (open === 3) { state.screen = 'win'; return say(state, 'All three locks open. Lamplight spills out — you step into clean air.', 'win'); }
      return say(state, `The vault door holds fast. ${open} of 3 locks are open.`);
    }
    default:
      return say(state, 'Nothing there but cold stone.');
  }
}

export function selectItem(state, id) {
  if (!state.inventory.includes(id)) return;
  state.selected = state.selected === id ? null : id;
  if (state.selected === 'oilCan') {
    state.oil += 2;
    state.inventory = state.inventory.filter((i) => i !== 'oilCan');
    state.selected = null;
    return say(state, `You pour the oil can into the lantern. Oil for ${state.oil} burns now.`, 'take');
  }
  if (state.selected && state.selected.startsWith('clue')) {
    state.overlay = state.selected;
    return say(state, 'The paper is thin. Its front is written plainly; its back smells of lemon and secrets.');
  }
  say(state, state.selected ? 'Selected. Click where to use it.' : 'Selection cleared.');
}

export function burnClue(state, id) {
  if (!state.inventory.includes(id)) return;
  if (state.oil < COSTS.burnOil) {
    return say(state, 'The lantern has no oil to burn with. The vent may hold more — crank, then screwdriver.', 'wrong');
  }
  state.oil -= COSTS.burnOil;
  state.burns += 1;
  state.inventory = state.inventory.filter((i) => i !== id);
  state.selected = null;
  if (id === 'clueA') { state.found[0] = true; state.flameFound[0] = true; }
  if (id === 'clueB') { state.found[2] = true; state.flameFound[1] = true; }
  if (id === 'clueC') { state.found[3] = true; state.flameFound[2] = true; }
  state.burnClue = id;
  state.overlay = 'burn';
  state.lastEvent = 'burn';
  state.message = 'The paper curls, blackens — and speaks. Your notebook keeps every number.';
  state.air = Math.max(0, state.air - COSTS.burnAir);
  if (state.air <= 0) { state.screen = 'lose'; state.overlay = null; say(state, 'The last flame takes the last of the air. The archive keeps its secret.', 'lose'); }
}

export function bookPress(state, bookId) {
  if (state.overlay !== 'books' || state.flags.drawerOpen) return;
  const want = BOOK_ORDER[state.bookSeq.length];
  if (bookId !== want) {
    state.bookSeq = [];
    return say(state, 'A dull thunk. The volumes slide back — that was not the floor\'s order.', 'wrong');
  }
  state.bookSeq.push(bookId);
  if (state.bookSeq.length === BOOK_ORDER.length) {
    state.flags.drawerOpen = true;
    state.inventory.push('clueB', 'crank');
    state.overlay = null;
    return say(state, 'The fourth volume clicks home. A drawer sighs open: Clue II and a crank handle.', 'unlock');
  }
  say(state, `The ${bookId.toUpperCase()} volume tilts and stays. ${state.bookSeq.length} of ${BOOK_ORDER.length}.`, 'take');
}

export function keypadPress(state, key) {
  if (state.overlay !== 'keypad') return;
  if (key === 'clear') { state.keypadEntry = ''; return say(state, 'Entry cleared.'); }
  if (key === 'enter') {
    if (state.keypadEntry.length < 4) return say(state, 'Four digits first.');
    const code = state.digits.join('');
    state.overlay = null;
    if (state.keypadEntry === code) {
      state.locks.keypad = true;
      return say(state, 'Lock 2 of 3 opens with a deep, satisfied clunk.', 'unlock');
    }
    state.keypadEntry = '';
    return wrongAttempt(state, 'The keypad buzzes red');
  }
  if (/^[0-9]$/.test(key) && state.keypadEntry.length < 4) {
    state.keypadEntry += key;
    return say(state, `Keypad: ${state.keypadEntry.padEnd(4, '·')}`);
  }
}

export function dialAdjust(state, index, delta) {
  if (state.overlay !== 'dials') return;
  state.dialValues[index] = (state.dialValues[index] + delta + 10) % 10;
  say(state, `Dials read ${state.dialValues.join(' – ')}.`);
}

export function dialConfirm(state) {
  if (state.overlay !== 'dials') return;
  state.overlay = null;
  if (state.dialValues.every((v, i) => v === state.flames[i])) {
    state.locks.dials = true;
    return say(state, 'Lock 3 of 3 opens. Somewhere, pressure equalizes with a long sigh.', 'unlock');
  }
  return wrongAttempt(state, 'The dials shudder and spin back');
}

export function locksOpen(state) {
  return [state.locks.padlock, state.locks.keypad, state.locks.dials].filter(Boolean).length;
}

export function score(state) {
  const base = 1000;
  const timePenalty = Math.floor(state.time);
  const wrongPenalty = state.wrong * 40;
  const movePenalty = state.moves * 2;
  const airBonus = state.air * 2;
  return Math.max(50, base - timePenalty - wrongPenalty - movePenalty + airBonus);
}
