# Echoes of the Shattered Octave — Resonance

A standalone HD-2D chronicle in the Resonant Reach. Painted in code, played in the browser. This repository contains the Resonance app and its complete lore archive; it does **not** need the classic game, its files, its saves or its links.

Resonance is a turn-based RPG of the Reach: six callings, songs that change the room, a town inside a hedge that eats its own noise, quests, crafting, co-op and a final choice with three endings. The classic 2.5D game is a separate project.

## Play

The app is plain HTML, CSS and JavaScript with no build step. Serve the repository root over HTTP (opening `index.html` from the filesystem is not enough for every browser):

```bash
cd echoes-of-the-shattered-octave-resonance
python3 -m http.server 8080
```
Then open <http://localhost:8080>. Any static host will do the same. A modern browser with Canvas2D/WebGL is recommended.

## Controls

Exploration is live; a battle begins when the Cacophony reaches you, and the fight is then turn-based.

| Action | Key |
|---|---|
| Move | W A S D or arrow keys |
| Speak / use | E |
| Map | M |
| Journal | J |
| Pack | I |
| Character | C |
| Skills | K |
| Crafting | R |
| Codex | L |
| Together (co-op) | P |
| Options | O |
| Tonic | 1 |
| Honey | 2 |
| Companion: follow / wait | F |
| Companion: ability | X |
| Menu | Esc |
| Battle: choose a command or target | 1–9, or click |
| Battle: back | Esc |

## What is inside

- The full standalone app: `index.html`, `css/resonance.css`, `css/resonance-battle.css`, `js/resonance/`, `js/net19.js` and the vendored PeerJS co-op transport.
- The painted portraits and bundled OFL typefaces.
- The complete lore archive: four books, the world bibles, 67 in-world library books, 157 game-layer records, every character and NPC record, every line of recorded dialogue, every enemy, all locations, quests, the Gazette and the three endings.
- Machine-readable JSON for the same records under `lore/data/`.

Start at [`lore/README.md`](lore/README.md) for the archive index. The main reading pages are [`lore/compendium/characters.md`](lore/compendium/characters.md), [`lore/dialogue/voice-lines.md`](lore/dialogue/voice-lines.md), [`lore/compendium/enemies.md`](lore/compendium/enemies.md), [`lore/compendium/world.md`](lore/compendium/world.md) and [`lore/compendium/quests.md`](lore/compendium/quests.md).

## Saves and co-op

Saves live in the browser’s local storage for this origin. Clearing site data removes them. **Play Together** uses a six-letter room code over the bundled PeerJS transport; both players need the page open and a network path to the public PeerJS broker.

## Tests

`npm test` runs two Playwright browser tests: a headless single-player smoke test (`test/smoke.test.js`) and the two-browser co-op test (`test/coop.test.js`, which needs a headed browser, e.g. under `xvfb-run`). CI runs both on every push and pull request.

## Credits and status

See [`CREDITS.md`](CREDITS.md). The project’s code and art provenance are recorded there honestly, including the parts that are unverified. The story archive marks draft and proposal documents rather than silently treating them as canon.

This is a preservation and continuation build: the app is playable, and the world is here to build on.
