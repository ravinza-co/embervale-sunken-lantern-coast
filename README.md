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
![Mira remembers: big mood, hearts, speech, deed cards and trade prices](screenshots/3-mira-remembers-trade.jpg)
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
  Sunken Crown Bell, Glass Oasis, Dune Arch, Mistmarsh Dock. Three depth
  planes in every frame: the **lantern whale** crosses low over the
  rooftops at dusk, lanterns strung along its belly, in front of the
  ridges and the dense lit harbour-town skyline; festival sky-lanterns
  rise over the harbour and streak the sunset water; and in the
  foreground a pine branch with a hanging lantern frames the shot while
  the **sea leviathan's tail** breaches in the bay, splash rings and
  reflections spreading under its fluke.
- **People who remember — the hero system** — Mira the Ferrymaster, Bram
  the Smith, Wren the Fisher, Elder Sora and Kael the Dune Guide each keep
  a weighted ledger of your deeds, and the game shows it big. Stand beside
  someone and a tall **NPC-memory panel** opens: a large MOOD pill
  (Wary → Grateful → Warm → Trusted ♥ → Family ♥♥), five big hearts with
  your deed-points and a progress bar to the next tier, a speech bubble
  with what they actually say because of what you did, and stacked
  **deed → consequence cards** at reading size (saved her skiff → ferry
  FREE, fed the harbor → gift, relit the lanterns → prices −20%), with a
  dashed slot waiting for your next kindness. Hearts ride on name pills
  in the world, trade prices open inside the same panel (memory literally
  sets the price: favourite-gift premiums, trusted-friend rates, a hurt
  person's prices suffer), perks unlock at Trusted, big deeds spread as
  gossip — Kael will tell you out loud that Mira trusts you — and the
  **memory board** (N) shows the whole coast's hearts at once, the person
  who remembers you most lit pink. The harbor has festival bunting, the
  dunes glass crystals, the oasis palms, the marsh glow mushrooms, and
  dusk brings god-rays, early stars and fireflies.
- **A five-quest chain with named rewards** — relight 3 harbor lanterns
  (+20 coin, Mira trusts you), catch 2 silverfin and feed the harbor (skiff
  unlocked, +15), defeat 3 thorn sprites (road safe, +35), craft an EPIC
  ember tonic (+10), then cross the coast and ring the Sunken Crown bell
  (+60, the coast remembers). Every step pays coin + XP; the quest tracker
  shows chain pips (1✓ 2▶ 3○ 4○ 5○) and a 🎁 REWARD line, the big map's
  quest log prices every step, and its chain strip reads the whole route.
- **Cross it three ways** — on foot with sprint and stamina, galloping on
  the ember stag at 43 km/h (ember mane, saddle lantern, antlers), or
  sailing Mira's skiff at 30 km/h across sea and marsh water once she
  trusts you. The stag/skiff travel gauge is always on screen: speed and
  stamina while riding or sailing, both rides and their keys on foot.
- **Systems everywhere, labelled** — health / stamina / XP bars, inventory
  hotbar with drawn item icons, 12 sun shards, 5 fast-travel shrines,
  fishing spots, herb/ore/wood gathering, crafting recipes, memory-priced
  trading, thorn sprites, dune husks and marsh wisps with health bars,
  a day cycle with dawn/dusk/night, rain in the pinewood and mist in the
  marsh, WebAudio sound, and an autosave that survives reloads. Rarity is
  named on every item (COMMON wood → RARE silverfin → EPIC tonic →
  LEGENDARY lantern oil, one table for pack, trade and crafting), the
  hotbar header always shows the craft you can make with have/need per
  ingredient ("CRAFT [C] READY: Tonic · herb 3/2✓ · wood 2/1✓ → EPIC",
  ✗ marks what is missing), rarity reads as text + tier pips + colour
  stripe (never colour alone), and the top bar
  names the day-night phase, weather and what it does (DUSK · CLEAR ·
  lanterns glow; DAY · RAIN · herbs regrow — rain really regrows herbs,
  dune heat really drains a galloping stag).

- **Professional HUD, free centre frame** — one slim top bar (level/XP,
  wide HEALTH + STAMINA gauges with quarter ticks and value pills that
  turn red when critical, place, sun/moon day dial, clock + weather,
  coin/shards, travel mode), the tall NPC-memory hero panel on the left,
  a round terrain minimap with compass ring over a quest tracker whose
  distance/bearing + reward share one gold pill under readable chain
  pips, and the memory board on the right, a rarity-glow inventory
  hotbar along the bottom, and a mount gauge that shows both rides as
  key/speed pills on foot and a big speed + stamina bar when riding. Every screenshot labels map, quest,
  inventory, NPC memory, health and stamina; panels live on the edges
  only — the centre belongs to Mira, you and the stag — and tests prove
  the panels never overlap.

- **v5 hero cast + living sky + systems depth** — Mira, you and the ember
  stag are hero-size with shaded faces, lantern staff, apron/sash ferrymaster
  dress, antler lanterns, saddle blanket and companion cat Ember; the lantern
  whale arcs across the centre sky with orb trail, fireworks, godray beams
  and water reflections; a compass ribbon with quest/landmark/shrine distance
  markers, a pulsing quest beacon diamond, reputation by faction
  (Harbor/Pinegate/Dunes) with discovery count (+25 XP per landmark), a
  NEW LANDMARK DISCOVERED toast and an elite health bar name every system
  in frame.

- **v6 readable whale + bigger cast** — the lantern whale now fits whole
  inside the free centre window (tail, dorsal fin, star-spotted indigo
  back, cream belly, belly lanterns, glowing eye) instead of reading as a
  dark blimp cropped by the HUD columns; layout is exported and tested.
  Mira and the player are larger, HUD glass is lighter so the world shows
  through, fireworks and the orb trail sit inside the sky gap.

- **v7 bold composition** — HUD columns slimmed (dialogue 86%, right
  column 93%, lighter glass) so the centre window widens and the lantern
  whale grows to own the frame whole, under new teal/violet/pink aurora
  ribbons with curtain rays at dusk and night. Mira, the player and the
  ember stag are hero-size again; every system label stays in frame.

## Tests

```sh
node --test test/embervale.test.mjs
```

21 tests: world shape, map systems, deterministic scatter, NPC memory
(mood, badge, dialogue, prices, hearts/perks/gossip, deed→consequence
cards, hero hearts/tier-progress read-out), quest chain + per-step
rewards, crafting, movement/sprint/mount/wading, health/tonic/XP, save
round-trip, HUD panel geometry (no overlaps, centre frame free),
quest-tracker distance/bearing/reward, rarity table + craft line,
mount/skiff gauge + day-night/weather effects, v4 gauge tiers / rarity
pips / reward pill / ride pills, and every staged screenshot heroing
NPC memory with speech and a live board, plus v5 compass ribbon /
quest beacon / reputation factions / discovery XP / elite bar, plus
v7 bold whale layout in the widened centre window, aurora strength by
day phase, and slimmed HUD column geometry.

## Entry

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes
the judge dossier with the vendored `vendor/makefun-game.ts`. Screenshots are
real renders of the game's own staged scenes (`?shot=cover|mapquest|npcmemory|mount`,
see `shots.json`).
