# card-game

[![make.fun · Make the best card game](https://make.fun/badge/best-card-game-20261122-1826.svg)](https://make.fun/bounty/best-card-game-20261122-1826?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261122-1826)
[![rank](https://make.fun/badge/best-card-game-20261122-1826/cafor01/card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261122-1826?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261122-1826)
[![reward](https://make.fun/badge/best-card-game-20261122-1826/cafor01/card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261122-1826?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261122-1826)

**Emberspire — The Ashen Climb.** An original single-player tower-climbing deck-builder that runs
in a desktop browser from plain static files: five floors, 28 cards across three rarities, eight
relics, two routes per floor, a sanctum between them, and a two-phase king at the top.

No network, no image files and no web fonts: every monster, card, seal and spark is drawn with
inline SVG and CSS, and every sound is synthesised with the Web Audio API.

## Gameplay

Climb the Emberspire. Your HP (max 60) carries from fight to fight. Each floor has a guardian; beat
it, take one of three offered cards, rest at a sanctum, then choose the next path.

- **Battle** — each turn you draw **5 cards** and gain **3 Energy**. Spend Energy on cards, then end
  the turn.
- **Intent hand** — every monster shows its **next moves face up** above it: the damage or Block it
  will use on its turn. Read the row and block the hit that is coming.
- **Card types** — Attack (crimson), Defense (azure), Skill (emerald). Rarity is the frame:
  silver common, azure rare, gold epic. A card you cannot afford is greyed out.
- **Statuses** — Strength, Weak, Vulnerable, Poison and Thorns. Poison ticks at the start of the
  owner's turn and ignores Block.
- **Routes** — after each victory choose the safe **Hearth Path** (a tempered card, no relic) or the
  **Gauntlet** (an elite, a relic and a card). Elites are the only source of relics.
- **Relics** — eight passives: extra Energy, extra draw, lifesteal on attacks, Thorns, Strength at
  the start of a fight, more reward choices, a bigger heart, and a once-a-run resurrection.
- **Sanctum** — heal, purge a card, or temper (upgrade) one; pick one rite per floor.
- **Boss** — the Hollow King changes his whole move set and enrages below half health.

### Controls

| Input | Action |
| --- | --- |
| Mouse | click cards and buttons; hover a card to lift and highlight it |
| `1` – `9` | play the card in that hand slot |
| `Space` / `Enter` | end the turn |
| `M` | mute / unmute |
| `Esc` | open help in battle, close overlays |

## Screenshots

| | |
| --- | --- |
| ![The battle table](screenshots/1-battle.jpg) | ![Title screen](screenshots/2-title.jpg) |
| ![Card reward](screenshots/3-reward.jpg) | ![Victory](screenshots/4-victory.jpg) |

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser. `node main.ts` writes the gate's output —
`game/`, `screenshots/` and `dossier.json` — to `$MAKEFUN_OUTPUT_DIR` (or `/output`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/styles.css` — the page and every style, gradients, frames and glows.
- `game/src/main.js` — boot, the screen router and the battle action flow.
- `game/src/combat.js` — the turn engine: energy, draws, Block, statuses, enemy AI, phases.
- `game/src/cards.js` — the 28-card pool, rarity and type tables, rewards.
- `game/src/enemies.js` — the ten foes (eight guardians plus two summoned minions) and their moves.
- `game/src/relics.js` — the eight relic hooks.
- `game/src/run.js` — the run, the five floors, routes, sanctum and card helpers.
- `game/src/ui.js` — every screen as markup.
- `game/src/scenery.js` — all inline SVG art.
- `game/src/fx.js` — floaters, shakes, flashes, card flight, banners, embers.
- `game/src/audio.js` — the Web Audio synthesiser.
- `game/src/shots.js` — the four posed screenshot frames (`?shot=…`).
- `vendor/makefun-game.ts` — the make.fun dossier builder, vendored unchanged.
- `tools/simulate.mjs` — the balance harness behind the numbers below.
- `tools/cdp-playtest.mjs` — a headless click-through test of the whole climb.

## Balance

`node tools/simulate.mjs 300` plays 300 seeded runs with two policies:

- a careful player clearing the **Hearth Path** wins about **74%**, and the harder **Gauntlet** run
  about **92%** (the relics pay for the risk);
- a careless player that plays random cards wins **0%** and falls around floor 3.4.

Enemy health and damage climb from the Cinder Hound (34 HP) through the summoning Bone Cantor and
the charging Ember Golem to the 82-HP Hollow King, whose second phase trades Control for Oblivion.

## License

MIT © 2026 cafor01. See [LICENSE](LICENSE).
