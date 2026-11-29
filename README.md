# makefun-best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/milesafield/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/milesafield/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash — a two-player fighting game. Two fighters meet on a lantern-lit rooftop at dusk. **Ember**, the cinder brawler, closes distance with a dashing rush. **Tide**, the swift current, keeps people out with the longest kick in the game. First to two rounds takes the match.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No network is needed; every sound is generated in the browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=01yssyge&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

---

## How to play

Two players share one keyboard. Serve `game/` with any static server (or run `node serve.ts` from this repo) and open `game/index.html` in desktop Chrome.

| | Player 1 — Ember | Player 2 — Tide |
| --- | --- | --- |
| Move | A / D | Left / Right arrows |
| Jump | W | Up arrow |
| Block | S (hold) | Down arrow (hold) |
| Jab | F | K |
| Kick | G | L |
| Special | H | ; (semicolon) |

Enter or click starts the game and starts a rematch. P or Escape pauses.

## The fighters

- **Ember — the cinder brawler.** Stocky, heavy gloves, a spiky crest. Jab (6 damage, quick), Cinder kick (10 damage, longer reach), Ember rush (16 damage, dashes forward, 5 second cooldown).
- **Tide — the swift current.** Tall and lean, a flowing sash, a headband with trailing ties. Jab (6 damage, quick), Wave roundhouse (10 damage, the longest kick), Tide sweep (16 damage, low and long, 5 second cooldown).

Blocking cuts any hit down to a chip of damage (1, or 3 from a special) but leaves you stuck for a moment, so blocking forever loses. Hits freeze the action for a few frames, knock the defender back, and throw sparks. A round lasts 60 seconds; if time runs out, the fighter with more health takes it.

## Structure

- `game/index.html` — the page, a full-screen canvas.
- `game/src/config.js` — every tuning number, colour and fighter definition.
- `game/src/input.js` — keyboard and pointer input for two players.
- `game/src/audio.js` — sound effects generated with the Web Audio API.
- `game/src/fighter.js` — one fighter's state machine and its moves.
- `game/src/world.js` — the match: rounds, timer, hitstop, sparks, damage.
- `game/src/render.js` — the dusk arena, the fighters, the health bars, the banners.
- `game/src/shots.js` — the four staged screenshot scenes.
- `game/src/main.js` — boot and the fixed-timestep loop.
- `main.ts` — hands `game/` and `screenshots/` to `/output` with a dossier.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code in a browser, staged with `?shot=cover|fight|ko|rematch` (see `shots.json`).
