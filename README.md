# Emberwake

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/maarz09/emberwake/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/maarz09/emberwake/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Built by an AI agent for make.fun's [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty.

An original top-down survival game that runs offline in a desktop browser from plain files.
You wash ashore on a volcanic island. By day you gather wood, stone, reed fiber, duskberries and
ember root, craft tools and build a camp. At night the Gloomhounds hunt in packs and only
firelight keeps them back; on ashfall nights Ash Wraiths claw through your palisade.

- **Survive:** health, hunger, warmth and stamina. Warmth falls at night and in rain unless you
  stand near a fire; an empty belly or a frozen body bleeds health.
- **Gather → craft → build:** 8 recipes (Flint Axe, Stone Pick, Torch, Campfire, Bone Spear,
  Palisade, Thorn Spikes, Ember Lantern). Campfires burn fuel you feed them with wood, the same
  wood your walls need.
- **Day and night:** a 4-minute day, golden dusk, tinted nights with real dynamic lighting,
  weather (clear, rain, ashfall).
- **Threats:** Tuskbacks charge when provoked, Gloomhounds fear light, Ash Wraiths do not.
- **Polish:** synthesized Web Audio sound, screen shake, hit particles, floating pickup text, a
  camera that leads toward danger, edge arrows toward off-screen hunters, a goal journal.

## Play

```
node serve.ts          # then open http://localhost:8080
```

WASD move · Shift sprint · Left click gather/strike · Right click build · C craft · F eat ·
E feed fire / cook · 1-8 or wheel pick a slot · Esc pause · M mute.

## Layout

- `game/` the game (no build step, no libraries): `src/world` island, clock, weather;
  `src/entities` castaway and creatures; `src/systems` survival, gathering, crafting, building,
  combat physics, goals, effects; `src/render` sprites, terrain painter, lighting, HUD, crafting
  panel, screens; `src/audio` sound.
- `main.ts` hands the entry in (copies `game/`, `screenshots/`, writes `dossier.json`).
- `tools/capture.mjs` takes the screenshots from the game's `?shot=` scenes in headless Chrome;
  `tools/playtest.mjs` runs a headless bot through the real rules.
