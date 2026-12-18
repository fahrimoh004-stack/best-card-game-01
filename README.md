# Lantern Bazaar Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fahrimoh004-stack/best-card-game-01/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fahrimoh004-stack/best-card-game-01/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original 1v1 card duel at a night bazaar, built for the
[make.fun](https://make.fun) best-card-game bounty. You are the Lantern
Challenger; across the felt sits the **Keeper of the Ninth Stall**, whose hand
is face-up and whose intended suit is announced every round — read her, then
counter her.

![The bazaar table mid-duel](screenshots/1-table.jpg)

## The cards

Four original suits, told apart by colour **and** shape, values 1–9, each
costing 1–4 lanterns 🏮 shown on the card:

| Suit | Glyph | Home lane |
| --- | --- | --- |
| Moon (indigo) | ☾ | Night +2 |
| Ember (orange) | ◆ | Dawn +2 |
| Leaf (green) | ♣ | Market +2 |
| Wave (teal) | ≈ | Any lane +1 |

From Moon Pebble to Ember Sovereign, every card is named for the bazaar.

## How to play

- **Goal:** drop the Keeper from ♥20 to 0, or lead on score after 8 rounds.
- Each round you get a purse of lanterns (grows as the night deepens).
  Click a hand card, then a lane — Dawn, Market, or Night (max 3 cards each).
- **Trump** rotates every round and grants +2 power; home-lane cards gain
  another +2 (Wave +1 anywhere).
- **Combos** in one lane: Matching Pair +2, Bazaar Trio (3 suits) +3,
  Lantern Chain (3 values in sequence) +4 — they stack.
- End your turn and the Keeper answers card by card, honouring her announced
  intent. Each lane's higher power wins: the loser takes damage equal to the
  gap (max 4), the winner scores up to 7. Her lantern purse runs one lighter
  than yours, since she answers with full information.
- Hands refill to 7 every round. Concede a lane cheaply to crush the other
  two — that is the duel.

## Controls

- Mouse: click card → click lane · End Turn button
- Keys: `1–7` select card · `←/→` choose lane · `Enter` play ·
  `Space`/`E` end turn · `H` help · `P` pause · `R` restart
- Sound is synthesized live with WebAudio (mute button in the header).

## Run locally

No build step, no network, no libraries — plain static files:

```sh
node serve.ts            # then open http://localhost:8080
# or any static server over game/, e.g. python3 -m http.server -d game
```

Deterministic screenshot states of the real game: `?shot=table|title|win|loss`.

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — the night-market table
- `game/src/deck.js` — suits, card names, costs, deck building
- `game/src/state.js` — lane power, combos, resolution, win checks
- `game/src/ai.js` — the Keeper's readable intent and turn planning
- `game/src/render.js` — cards, lanes and panels as DOM
- `game/src/audio.js` — WebAudio synth (snaps, chimes, motifs)
- `game/src/main.js` — input, turn flow, screens, screenshot staging
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in and dossier

MIT licensed. Made with 🏮 for [make.fun](https://make.fun).
