# best-survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/phm2468/best-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/phm2468/best-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Ember Isle: a top-down island survival game. Washed ashore with nothing but your hands, you gather wood, stone, berries and fish by day, craft torches, walls, bandages and a campfire, and keep the wolves outside the firelight when night falls — health, hunger and stamina all ticking down. Raise the Ember Hut (12 wood, 8 stone) and you have sheltered: you win. A complete game in plain static files: title, win and lose screens, a day-night cycle with firelight cut out of the dark, synthesized WebAudio sound, and hand-drawn canvas art — no build step, no network requests.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to the output directory and writes the dossier; to play the game itself, serve `game/` with any static file server (or open `game/index.html`) in a desktop browser. Controls: WASD / arrows to move, Shift to sprint, E or click to gather and fish, 1–8 to pick an inventory slot, Space to eat or use the selected item, T / G / B / F / H to craft, click to place a selected wall or campfire, P to pause, R to restart.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zpha5r25&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
