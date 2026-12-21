// The Lantern Archive — screenshot staging. ?shot=room|burn|keypad|escape
// builds a deterministic scene with the game's own state rules (no edited
// images): the cover shows all three chambers mid-solve with Lock 1 open,
// the lantern lit and the notebook half full; burn shows a clue speaking in
// flame; keypad shows Lock 2 zoomed; escape shows the open door. Each scene
// is a state real play reaches.

export function stageShot(name, state) {
  if (name === 'room') {
    state.screen = 'play';
    state.time = 186; state.moves = 14; state.wrong = 0; state.burns = 1;
    state.oil = 1; state.air = 80;
    state.flags.keyTaken = true;
    state.flags.cabinetOpen = true;
    state.flags.chartSeen = true;
    state.flags.paintingSeen = true;
    state.flags.mosaicSeen = true;
    state.flags.drawerOpen = true;
    state.locks.padlock = true;
    state.found = [true, true, false, false];
    state.flameFound = [true, false, false];
    state.inventory = ['screwdriver', 'clueB', 'crank'];
    state.bookSeq = ['sun', 'moon', 'wave', 'star'];
    state.message = 'Lock 1 open, two digits in the notebook. Clue II waits in your hand — burn it for the third digit, but the lantern holds one burn and the air is thinning.';
    return;
  }
  if (name === 'burn') {
    state.screen = 'play';
    state.time = 204; state.moves = 16; state.wrong = 0; state.burns = 2;
    state.oil = 0; state.air = 60;
    state.flags.keyTaken = true;
    state.flags.cabinetOpen = true;
    state.flags.chartSeen = true;
    state.flags.paintingSeen = true;
    state.flags.mosaicSeen = true;
    state.flags.drawerOpen = true;
    state.locks.padlock = true;
    state.found = [true, true, true, false];
    state.flameFound = [true, true, false];
    state.inventory = ['screwdriver', 'crank'];
    state.bookSeq = ['sun', 'moon', 'wave', 'star'];
    state.burnClue = 'clueB';
    state.overlay = 'burn';
    state.message = 'The paper curls, blackens — and speaks. Your notebook keeps every number.';
    return;
  }
  if (name === 'keypad') {
    state.screen = 'play';
    state.time = 402; state.moves = 27; state.wrong = 1; state.burns = 3;
    state.oil = 1; state.air = 55;
    state.flags.keyTaken = true;
    state.flags.cabinetOpen = true;
    state.flags.chartSeen = true;
    state.flags.paintingSeen = true;
    state.flags.mosaicSeen = true;
    state.flags.drawerOpen = true;
    state.flags.winchCranked = true;
    state.flags.ventOpen = true;
    state.flags.oilTaken = true;
    state.locks.padlock = true;
    state.found = [true, true, true, true];
    state.flameFound = [true, true, true];
    state.inventory = ['screwdriver', 'crank'];
    state.bookSeq = ['sun', 'moon', 'wave', 'star'];
    state.overlay = 'keypad';
    state.keypadEntry = String(state.digits[0]) + String(state.digits[1]);
    state.message = 'All four digits earned — three of them by fire. Every wrong code costs air.';
    return;
  }
  if (name === 'escape') {
    state.screen = 'win';
    state.time = 468; state.moves = 31; state.wrong = 1; state.burns = 3;
    state.oil = 1; state.air = 55;
    state.flags.keyTaken = true;
    state.flags.cabinetOpen = true;
    state.flags.chartSeen = true;
    state.flags.paintingSeen = true;
    state.flags.mosaicSeen = true;
    state.flags.drawerOpen = true;
    state.flags.winchCranked = true;
    state.flags.ventOpen = true;
    state.flags.oilTaken = true;
    state.locks = { padlock: true, keypad: true, dials: true };
    state.found = [true, true, true, true];
    state.flameFound = [true, true, true];
    state.inventory = ['screwdriver', 'crank'];
    state.bookSeq = ['sun', 'moon', 'wave', 'star'];
    state.dialValues = [...state.flames];
    state.message = 'All three locks open. Lamplight spills out — you step into clean air.';
    return;
  }
  state.screen = 'title';
}
