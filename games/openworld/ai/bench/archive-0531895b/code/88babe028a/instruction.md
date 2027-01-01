# Firstlight market theme, Held Ground music, dragon boss track, and seamless shop playback

## What is wrong (for a fix) or What is wanted (for a feature)

The user wants two new music tracks in the game and a change to where music plays:

- **Che Shui Ma Long** (market theme) should be the daytime music of Firstlight Village, and also the music of the Held Ground (map id `haven`).
- **Battle Thrill** should be the music of the dragon boss fight.

Firstlight's general store (map id `meadow.store`) should carry on the music playing outside. At present the store has its own cue (`shop`), so walking through the door switches the music. Entering or leaving the store should keep the same audio element, the same playback position, and any rest between plays in progress.

There is also a weather problem. Indoors, the music director currently receives the weather as "clear", so a village cue that depends on rain or storm would switch when the player steps inside. Music selection should use the world's actual weather everywhere, including indoors. Indoor ambience and on-screen weather visuals must stay as they are.

## Expected behaviour

**Firstlight Village (outdoors, map id `meadow`)**
- By day in clear weather: plays only Che Shui Ma Long (`lsw/Audio/Musics/che-shui-ma-long.ogg`), with the existing 15–40 second rests.
- Dusk, night, rain and storm: resolve exactly as the existing `village` cue does for the same moment (same cue, same tracks, same rest).

**Firstlight general store (`meadow.store`)**
- Has the same music cue id as the village map.
- For every hour and weather, resolving that cue gives the same result as the village, so the playing piece or rest carries across the doorway.

**Held Ground (`haven`)**
- Plays only Che Shui Ma Long at every hour and in every weather (day, night, rain, and so on).
- Its rest after each play is fixed at exactly 5 seconds (min and max both 5).

**Dragon boss (`boss:dragon`)**
- Plays only Battle Thrill (`lsw/Audio/Musics/battle-thrill.ogg`), looping continuously with no rests.

**Unchanged music**
- Emberfall, Millbrook (the mill), the Pilgrims' Rest (waystation), the chapels (e.g. `meadow.church`) do not play the new market theme.
- `boss:alberic` still plays `Audio/Musics/24 - Final Area.ogg`; `boss:alberic:2` still plays `Audio/Musics/10 - Dark Castle.ogg`.
- Ordinary `battle` still plays `Audio/Musics/17 - Fight.ogg` and `Audio/Musics/34  - Fight.ogg`.

**Music director behaviour when the cue stays the same across a move indoors**
- With a cue `field` playing outdoors and the place switching to the same cue with `indoor` light, the existing audio element keeps playing, its `currentTime` is unchanged, and no new audio element is created.
- If the piece then ends and the player moves between indoor and outdoor during the rest, the rest is not restarted. The next piece starts when the original rest elapses, not later.

## Requirements

- Add the two tracks as assets: Ogg Vorbis quality 6, 44.1 kHz stereo, at `lsw/Audio/Musics/che-shui-ma-long.ogg` (about 92.12 s) and `lsw/Audio/Musics/battle-thrill.ogg` (61.5 s), in the same audio directory structure the existing music uses.
- Add loudness entries to the loudness table: −14.5 LUFS for the market theme and −10.2 LUFS for Battle Thrill, so every music file is covered and the director can level them toward −16 LUFS.
- Add a `firstlight` cue to the music catalog: the market theme as its only track, a 15–40 second rest, and the dusk, night, rain and storm variants the `village` cue uses.
- Assign the `firstlight` cue to Firstlight Village and to its general store.
- Change `haven`'s cue to the market theme with a fixed 5 second rest, independent of time and weather.
- Change `boss:dragon` to Battle Thrill only. No other boss or ordinary combat cue changes.
- The music moment passed to the director uses the world's weather, including when the player is indoors. Indoor ambience and weather visuals are unchanged.
- The generated world and game bundle are regenerated from the updated map definitions, and the music documentation is updated. Existing saves pick up the new map data on load, so no migration is needed.
- Every map still resolves to a cue that exists in the catalog for every hour and weather.
- Existing music for places not listed above is unchanged.

## Interface

None. The change adds no new function, type, option or file names that code must call. It introduces a new catalog cue id `firstlight`, and two audio asset paths and loudness-table keys:

- `lsw/Audio/Musics/che-shui-ma-long.ogg`
- `lsw/Audio/Musics/battle-thrill.ogg`

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
