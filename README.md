# Embervale — The Sunken Lantern Coast

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ravinza-co/embervale-sunken-lantern-coast/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ravinza-co/embervale-sunken-lantern-coast/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

[![Competition](https://img.shields.io/badge/make.fun-best--open--world--game-ff2e88)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Reward](https://img.shields.io/badge/reward-%24175%20%2F%2050%20places-ffe45e)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Judged](https://img.shields.io/badge/judged-screenshots%20%2B%20source%20outline-00c2ff)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open world you cross on foot, by ember stag, and by sail skiff,
built for the [make.fun open world bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).
Relight the harbor lanterns, feed the harbor, clear the thorn sprites, craft
an ember tonic, and ring the Sunken Crown bell — while the people of the
coast **remember** everything you did for them.

![Lantern Harbor at dusk — Mira remembers who lit the lanterns](screenshots/1-cover-harbor-dusk.jpg)
![World map and quest log — the lantern road across five biomes](screenshots/2-map-quest-route.jpg)
![Mira remembers: mood, memory badge and trade prices](screenshots/3-mira-remembers-trade.jpg)
![Riding the ember stag across the Glass Dunes](screenshots/4-stag-glass-dunes.jpg)

## How to play

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step, no
network requests, no assets — everything is drawn and sounded in code, and
your progress autosaves in the browser.

| Control | Action |
|---|---|
| WASD / arrows | Move |
| SHIFT | Sprint (stamina) |
| SPACE / click | Sword attack |
| E | Talk, give quest items, light lanterns and shrines, ring the bell |
| F | Fish at a labelled fishing spot |
| R | Call / ride the ember stag |
| B | Sail Mira's skiff |
| C | Craft (ember tonic, lantern oil, trail cake) |
| T | Trade with the person beside you |
| H | Drink an ember tonic |
| M | World map |
| Q | Quest log |
| N | Memory board — the coast remembers you |
| 1–5 | Fast-travel to a lit shrine |

## The world

- **Five biomes, one road, one vista** — Lantern Harbor, Ember Pinewood,
  the Sunken Crown volcano, Glass Dunes and Mistmarsh, stitched together by
  the dotted lantern road you can follow on the minimap and the big world
  map. Every scene opens on a painted horizon: sky gradient and low sun,
  parallax mountain ridges, mist, and at dusk a sunset harbor — glittering
  water, lantern and lighthouse reflections, moored boats, festival
  bunting and fireflies, with a bigger cast in the foreground.
  Landmarks are signed in the world: Widow Lighthouse, Pinegate Camp, the
  Sunken Crown Bell, Glass Oasis, Dune Arch, Mistmarsh Dock.
- **People who remember** — Mira the Ferrymaster, Bram the Smith, Wren the
  Fisher, Elder Sora and Kael the Dune Guide each keep a weighted ledger of
  your deeds. Hearts, mood tier (Wary → Grateful → Warm → Trusted ♥ →
  Family ♥♥), greeting, favourite-gift premiums, trade prices and unlocked
  perks all change because of what you actually did: saved the skiff, gave
  silverfin, relit the lanterns, sold honest ore, fought beside them. Big
  deeds spread as gossip, and the memory board (N) shows the whole coast's
  hearts at once. Talking to someone shows a compact **deed strip** in the
  dialogue: the last three things they remember and what each changed
  (saved her skiff → ferry FREE, fed the harbor → gift, relit the lanterns
  → prices −20%), readable at a glance without covering the world. The harbor has festival bunting, the dunes glass crystals,
  the oasis palms, the marsh glow mushrooms, and dusk brings god-rays,
  early stars and fireflies.
- **A five-quest chain** — relight 3 harbor lanterns, catch 2 silverfin and
  feed the harbor, defeat 3 thorn sprites, craft an ember tonic, then cross
  the coast and ring the Sunken Crown bell. Quest banner, quest log and a
  pulsing map marker always show the task.
- **Cross it three ways** — on foot with sprint and stamina, galloping on
  the ember stag (ember mane, saddle lantern, antlers), or sailing Mira's
  skiff across sea and marsh water once she trusts you.
- **Systems everywhere, labelled** — health / stamina / XP bars, inventory
  hotbar with drawn item icons, 12 sun shards, 5 fast-travel shrines,
  fishing spots, herb/ore/wood gathering, crafting recipes, memory-priced
  trading, thorn sprites, dune husks and marsh wisps with health bars,
  a day cycle with dawn/dusk/night, rain in the pinewood and mist in the
  marsh, WebAudio sound, and an autosave that survives reloads.

- **Professional HUD, free centre frame** — one slim top bar (level/XP,
  sleek HEALTH + STAMINA bars, place, sun/moon day dial, clock + weather,
  coin/shards, travel mode), a round terrain minimap with compass ring, a
  quest tracker with objective distance + bearing + reward + progress
  segments, a rarity-glow inventory hotbar, an always-labelled NPC-memory
  chip/board, and a slim mount gauge. Panels live on the edges only — the
  centre belongs to the world and its characters, and tests prove the
  panels never overlap.

## Tests

```sh
node --test test/embervale.test.mjs
```

13 tests: world shape, map systems, deterministic scatter, NPC memory
(mood, badge, dialogue, prices, hearts/perks/gossip, deed→consequence
cards), quest chain, crafting, movement/sprint/mount/wading, health/tonic/
XP, save round-trip, HUD panel geometry (no overlaps, centre frame free)
and quest-tracker distance/bearing/reward.

## Entry

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes
the judge dossier with the vendored `vendor/makefun-game.ts`. Screenshots are
real renders of the game's own staged scenes (`?shot=cover|mapquest|npcmemory|mount`,
see `shots.json`).
