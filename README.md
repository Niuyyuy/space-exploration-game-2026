# Driftlight Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Niuyyuy/space-exploration-game-2026/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Niuyyuy/space-exploration-game-2026/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An echo-scan space exploration game for the [make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200) — built as @niuy-yui. [Referral](https://make.fun/r/0wvmb34n)

## The game

The chart is dark. Your echo is the only light.

You pilot a survey skiff through a star chart where six planets, moons and one
derelict station hide invisible in the dark. Fire a **ping** (Space or click)
and its expanding echo reveals whatever it touches. Fly to a revealed body and
hover close and slow to **survey** it for its resource — Helium-3, water ice,
alloys, organics, rare metals, or the derelict's artifact. The Quiet Derelict
only answers a second, deeper echo.

Thrust and pings burn fuel; dock at the green home beacon to refill. Survey
all six bodies before the 120-second clock runs out for a bonus.

## Controls

- **WASD / arrow keys** — thrust (with drift)
- **Space or click** — fire a ping
- **P** — pause · **Enter** — start / play again
- Touch: drag to thrust, tap to ping

## How to play

Serve the `game/` folder with any static server — ES modules do not load from
`file://` — then open it in a desktop browser. For example, from `game/`:

```
python3 -m http.server 8080
```

No install, no network, all files are local.

## Files

- `game/` — the game: `index.html` plus `src/` modules (one job each:
  `config`, `world`, `render`, `input`, `audio`, `random`, `shots`, `main`)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `screenshots/` — 3 real renders of the game (start / play / end)
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit
