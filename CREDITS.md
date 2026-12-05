# Credits

This repository is the standalone Resonance app and the text archive of *Echoes of the Shattered Octave*. It was separated from the original game repository so the two games can live apart. The credits below cover what is actually shipped here.

## Typefaces

The four typefaces are bundled in `fonts/` with their full SIL Open Font License 1.1 texts:

| Typeface | Authors | Files |
|---|---|---|
| Cinzel | The Cinzel Project Authors, 2020 | `cinzel-latin-500-normal.woff2`, `cinzel-latin-700-normal.woff2` |
| Alegreya | The Alegreya Project Authors, 2011 | `alegreya-latin-*.woff2` |
| Alegreya SC | The Alegreya Project Authors, 2011 | `alegreya-sc-latin-*.woff2` |
| UnifrakturMaguntia | j. ‘mach’ wust (2010) and Peter Wiegel (2009) | `UnifrakturMaguntia.woff2` |

## Code and co-op

- The Resonance app and its classic-game ancestry are the project owner’s work, built with AI assistance. The repository history records the assistants and co-authors.
- **PeerJS 1.5.5** is vendored, unmodified except for a provenance header, at `js/vendor/peerjs.min.js`. PeerJS is MIT-licensed. Upstream: <https://github.com/peers/peerjs>.
- No package manager, build step, server framework or cloud service is required to play.

## Art

- The 41 portrait paintings in `img/p_*.jpg` are carried over from the project’s art archive. Their individual authors, tools and licences are **unverified** in the source repository.
- The world, characters, props and effects in the app are otherwise painted procedurally at runtime by the app’s own code. No third-party sprite pack is bundled.

## Words, voices and music

- The story, dialogue, names and world are the project’s own. The lore archive preserves them with their production status.
- The original project generated recorded voice lines offline with the **Kokoro-82M** text-to-speech model and voices by hexgrad (Apache-2.0), using `kokoro-onnx` (MIT) and `pedalboard` (GPL-3.0, a build tool only). The **MP3 recordings are not included in this repository**; only the text transcriptions are archived.
- No music or sound-effect files are bundled in this standalone build. The app’s audio, where present, is procedural WebAudio.

## Licence

The source repository records **no LICENSE file** for the game’s own code and art. Nothing in this repository grants a licence that the original project did not grant. If you are a rights-holder and something is miscredited or should not be here, please open an issue so it can be corrected or removed.

## The archive

The lore archive was extracted from the original worktree in November 2026. Its filenames, folder structure and `[PROPOSED]` markers are preserved. The archive is text; it deliberately does not carry the classic runtime, saves, music or voice audio across.

## Recorded story voices

The narration and cast lines in `voices/` (the opening, the Rite, the Greening, Grab the Line, the cutter, Manifest, the herald, the ring) are carried over from the main *Echoes of the Shattered Octave* repository. They were generated offline there with the **Kokoro-82M** text-to-speech model and its voices by hexgrad (**Apache-2.0**), through `kokoro-onnx` (MIT). The words are the book's and the main game's own text. Your own recordings in `voices/custom/` (listed in `voices/custom/index.json`) are played in their place. When Read aloud is on, anything without a recording is read by your browser's own voice.
