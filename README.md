# Every clue you burn lights the way out — The Lantern Archive

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/z1ef/lantern-archive-escape/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/z1ef/lantern-archive-escape/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

An escape room game for the make.fun bounty [Make the best escape room game](https://make.fun/c/best-escape-room-game-20261221-1600).

**Every clue you burn lights the way out.** Three chambers share one frame — the Reading Nook, the Vault Door, and the Pump & Vent room — and the archive's three paper clues carry hidden ink that only lantern heat can read. Hold a clue to the flame and it speaks once, then it is ash. Each burn spends the lantern's oil and the room's air, and oil is also what the air pump burns to give air back. One purse for light and breath: spend it reading, or spend it breathing. Your notebook keeps every number a flame showed, so burning is safe for knowledge and costly for survival — the order you burn in, and when you refill, is the real puzzle.

## The archive

Everything is visible in a single frame, because the puzzle is watching one archive change state:

- **Lock 1 — the padlock** on the cabinet. The brass key hangs on a hook in plain sight. Inside: a screwdriver, Clue I, and the chart of flame marks.
- **Lock 2 — the keypad** on the vault door. Four digits, each earned a different way: Clue I burned, the harbour painting's stars (the clue in plain sight), Clue II burned, Clue III burned.
- **Lock 3 — the flame dials.** Each burned clue also shows a flame mark; the cabinet chart sets the dials to those marks in the order the flames rose. Understanding beats guessing — a wrong confirm costs air, and there are a thousand wrong settings.
- **The chain:** key → cabinet → burn Clue I · painting stars · mosaic floor (SUN → MOON → WAVE → STAR) → bookshelf drawer → Clue II + crank → vent winch + screwdriver → oil can + Clue III → keypad → flame dials → door.
- **The coupled trap:** you start with oil for two burns and need three. The third burn's oil hides in the vent, behind the crank the bookshelf drawer gives you — and the air pump drinks the same oil to push air back in. Wrong codes cost air; air at zero ends the run. The lantern's glow visibly shrinks as its oil falls.
- **The inventory:** brass key, screwdriver, three paper clues, crank handle, oil can — plus a notebook (top of frame) that records every digit and flame mark the fire shows.

Hints escalate with the H key and glow on their own once the room has stalled for 45 seconds. Every run deals a fresh code from its seed, and your best escape time is kept.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html` in a desktop browser. No network requests, no build step, no dependencies — the game is plain canvas and ES modules, with generated WebAudio sound effects.

Controls: click objects to search them, click an inventory item to select it (click a clue to read it, then hold it to the flame), type digits into the keypad (or click its keys), Esc closes a zoom, H shows a hint, R restarts, M mutes.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/` — the playable game: `index.html` plus `src/` (config and layout, state rules, room renderer, zoom overlays, audio, shell, screenshot staging)
- `screenshots/` — four real renders of the game (the three chambers mid-solve, a clue burning, the keypad zoom, the escape)
- `main.ts`, `serve.ts` — hand-in program and local static server
- `shots.json` — the screenshot scenes (`?shot=room|burn|keypad|escape&seed=N`)

MIT licensed — see [LICENSE](LICENSE).
