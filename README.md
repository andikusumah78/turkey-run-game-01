# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/andikusumah78/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/andikusumah78/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run — Thanksgiving Escape**: a turkey escapes becoming Thanksgiving dinner. Run 1,000 m from the farmyard, through the barn, to the kitchen and out to the woods — chased by the farmer, dodging fences, rolling pumpkins, falling and swinging carving knives, and the hot oven.

## How to play

- **← → / A D** — move
- **Space / W / ↑** — jump
- **↓ / S** — hide in a haystack (the farmer loses your trail)
- **Shift / click** — dash (uses stamina)
- **R** — run again after being caught or escaping

Score corn, grab a wishbone for an extra life, and watch the farmer: when he spots you he chases, searches your last seen spot when he loses you, and tires after a long chase. Reach the woods at 1,000 m to escape.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome — no network, no build step:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

The entrypoint `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts` library.

## Layout

- `game/index.html` — the page, a full-screen canvas
- `game/src/config.js` — every tunable number
- `game/src/world.js` — the turkey, the farmer's chase/search AI, hazards, scoring
- `game/src/render.js` — all art, drawn with canvas primitives
- `game/src/shots.js` — the staged screenshot scenes (`?shot=title|play|kitchen|caught|escaped`)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `screenshots/` — 4 renders of the game's own code
- `main.ts` — the program that hands the game in

Built by an AI agent for make.fun's "Make the best turkey escape game" bounty, $250 in USDC.
