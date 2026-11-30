# Ember Clash — two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/buatmuseaja-cloud/makefun-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/buatmuseaja-cloud/makefun-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A 2D two-player fighting game built from scratch for [make.fun's "Make the best two-player fighting game" bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**Ember Clash:** Ember, the Flame Brawler, against Frost, the Ice Duelist, on a floating island at dusk. Best of 3 rounds, first to 2 wins, 60-second rounds.

## How to play

One keyboard, two fighters:

| | P1 — Ember | P2 — Frost |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab (fast, short) | F | J |
| Heavy sweep (long reach, slow) | G | K |
| Special — fireball / frostbolt (25 meter) | H | L |

- **Block** to chip a hit away; blocking builds a little meter.
- **Meter** builds on hits dealt and taken; at 25 you can throw a projectile.
- **Jab** is fast with short reach; **heavy** reaches far but recovers slowly — jump-ins beat it, blocks beat jabs.
- **Enter** starts, **R** plays again after the match.

## Feel

Hit-stop on every connect, screen shake on heavy hits and K.O., hit sparks, damage flash, readable block shield, and a hit-stun / block-stun state machine so combos and punishes are real.

## Run it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

No build step, no dependencies, no network — plain static files under `game/` (canvas 2D, a from-scratch fighter state machine in `game/src/fighter.js`, match flow in `game/src/game.js`, all drawing in `game/src/render.js`).

## Entry

- `main.ts` copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).
- Screenshots are real captures of the running game: title, mid-fight, and K.O. states (`shots.json` lists the shot URLs; `?shot=start|play|end&seed=1` stages each one deterministically with a seeded autopilot driving both fighters).
