# searchlight-fjord

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/yohanlie2/searchlight-fjord/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/yohanlie2/searchlight-fjord/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Searchlight Fjord** is a polar-night helicopter rescue game that runs in a
desktop browser from static files, with no network requests and no build step.

Three people are waiting under flares up a snowbound fjord: a fishing-boat
skipper, a climber on a gusty ledge, and a kayaker on an iceberg inside a snow
squall. Fly to each flare, slow to a steady hover over the ring, hold the winch
and bring them aboard, then land on the lit ice strip ICE 09 with everybody
home.

## How it plays

- **A/D** or arrow keys bank, **W/S** work the throttle, **↑/↓** (or R/F) work
  the collective, **SPACE** runs the winch in a steady hover
- **L** toggles the searchlight (needed to work the winch in the squall),
  **C** switches chase and cockpit views, **P** pauses, **M** mutes
- Dragging the mouse steers: sideways banks, vertical works the collective
- Flying over a flare too fast forces a go-around; descending fast at low
  speed invites vortex ring; cliff walls and low fast flight over ice damage
  the hull; fuel burns faster in the hover and at full speed
- The touchdown on ICE 09 is graded S to D on centreline, sink rate and speed

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and ES modules under
  `game/src/` (`flight-model.js` pure flight maths, `missions.js` the night's
  tasking, `world.js` the fjord, `helicopter.js` aircraft and cockpit,
  `hud.js`, `input.js`, `audio.js` synthesised rotor and wind, `main.js` loop)
- `screenshots/` — four real renders of the game: approach, cockpit, winch
  rescue in the squall, and the ice-strip landing
- `tests/flight-model.test.mjs` — unit tests for the flight model
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — local play-test server: `node serve.ts`, then
  http://localhost:8080

MIT licensed. Original idea, art, sounds and names; no library or engine.
