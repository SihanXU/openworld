# Update exploration music for Firstlight, the northern route and Longsleep Barrow

## What is wrong (for a fix) or What is wanted (for a feature)

The exploration music in the open-world game needs to change in several areas, and the music director and ambience need new capabilities to support it.

1. **Night music on the Firstlight route.** On the maps Cloudtop (`summit`), Woundstone Foot (`foot`), Dawn Hill (`dawnhill`), Vesper Ford (`ford`), Firstlight (`meadow`) and the General Store (`meadow.store`), the night should play the game-owned looping track `own/Audio/Musics/depersonalization-22.ogg`. Daytime keeps each map's original cue.
2. **Night music from Dusklea to Thornwood Hollow.** On Dusklea (`pasture`), Hushwood (`forest`) and Thornwood Hollow (`hollow`), the night should play `own/Audio/Musics/depersonalization-23.ogg`. Daytime keeps each map's original cue. Nighttime cricket chirps should not sound on these three maps.
3. **Longsleep Barrow.** All three floors (`barrow`, `ossuary`, `sanctum`) share one cue that loops `own/Audio/Musics/depersonalization-26.ogg`.
4. **Fights.** On the Firstlight route maps, the northern-route maps above, and the barrow's first two floors (`barrow`, `ossuary`), ordinary fights must not switch the music; the place music keeps playing. Boss music still plays normally (including in the Warden's Sanctum), and the place music resumes afterwards. Entering a map where fight music is disabled must also clear any fight music still being held from the previous map.
5. **Weather.** On the night-theme maps, the choice between day and night cue follows the time of day only; weather must not select the rain/storm/dusk variants of the village or other cues. Weather ambience (the sound layer) still plays.
6. **Continuity.** When the map and the moment change together and resolve to the same cue, the playing track must carry on, keeping its playback position, not restart. A night cue that is marked for immediate entry must crossfade in as soon as it is selected even if a daytime piece is still playing, rather than waiting for the piece to end.
7. **Firstlight's daytime theme** should be played in all weather (sun, cloud, rain, storm, fog), with the village's dusk cue in the evening.
8. **Assets and credits.** The three own tracks must have loudness measurements recorded, be credited, and must not be treated as part of the Ninja Adventure pack copy list or looked for in the pack's folder.

## Expected behaviour

- For each of the nine night-theme maps, resolving the map's music cue at hours 19, 23, 0 and 5.99 (dusk 19, dawn 6) in any weather (sun, cloud, rain, storm, snow, fog) yields the corresponding track (22 or 23) as the only track, with no rest between plays, and with immediate entry enabled.
- At hours 6, 12 and 18.99 in any weather, the result equals what the map's original cue gives in dry (sun) weather at that hour.
- Maps outside the selected areas (e.g. the mill) keep their weather music (e.g. rain at noon gives `village_rain`).
- Firstlight's village cue gives the che-shui-ma-long track at hour 12 and at 6.17 in every weather, and `village_dusk` at hour 18.
- The three barrow floors resolve, at every moment, to the same cue name, whose only track is `depersonalization-26.ogg`, with no rest; `barrow` and `ossuary` share the same music identifier.
- `noCrickets` is exactly `['pasture', 'forest', 'hollow']`.
- `noBattleMusic` is exactly `['ford', 'meadow', 'meadow.store', 'dawnhill', 'foot', 'summit', 'pasture', 'forest', 'hollow', 'barrow', 'ossuary']`.
- Director: setting a place with a night-marked immediate cue while the day piece plays crossfades to the looping night track within a few seconds, pausing the day piece.
- Director: if a map and moment change at the same time and both resolve to the same looping cue, no new track is created and the existing one keeps its current time. Then switching to a different cue (a village) changes the music.
- Director: in a place with battle music disabled, a fight signal changes nothing (same track, same position), but a boss still takes over the music.
- Director: moving from a place where a fight was in progress to one with battle music disabled drops the fight music to the place track; moving on to a place with battle music enabled and signalling a fight brings fight music back.
- The pack copy list contains no path beginning with `lsw/` or `own/`.

## Requirements

- A music cue can be flagged to enter immediately when it is the place cue selected, and flagged to choose its versions by time of day only (ignoring weather), including when resolution passes through a fallback cue.
- A cue's fallback (`like`) is used only when none of its own versions matches the moment, and a cue may have both a fallback and versions.
- The music director accepts the new moment and the battle-music flag when the place is set, so that map and moment are decided together. A moment change alone still behaves as before for ordinary cues (waits for the end of the current piece) unless the loop or immediate-entry rule applies.
- The world scene supplies the moment (including weather) and whether the current map allows fight music, and tells the ambience to omit crickets on the maps listed in `noCrickets`. Muting crickets should fade out any chirps already sounding.
- Loudness tooling must locate `own/` files in the project's own asset folder, as it does `lsw/` files.
- The catalogue gets the new music cues and the two map lists; the maps listed above point at their new cues; loudness data for the three tracks is added (22: −16.2, 23: −16.1, 26: −16.0 LUFS); audio credits are added.
- The first ambience update after a map load is always applied immediately.

## Interface

- `Catalog.noBattleMusic?: string[]` — `packages/runtime/src/assets/types.ts`; map ids where ordinary fights keep the place music. Populated in the openworld catalogue (`games/openworld/client/src/catalog.ts`).
- `Catalog.noCrickets?: string[]` — same file; map ids where the ambience omits night crickets.
- `MusicCue.enterImmediately?: boolean` — same file; crossfade in at once when this place cue is selected.
- `MusicCue.ignoreWeather?: boolean` — same file; choose versions by time of day only, including through `like`.
- `MusicDirector.setPlace(mood: string | undefined, light: string, moment?: Moment, battleMusic?: boolean): void` — `packages/runtime/src/audio/music.ts`; `moment` optional, `battleMusic` defaults to `true`.
- `AmbienceState.muteCrickets?: boolean` — `packages/runtime/src/audio/ambience.ts`.
- New catalogue cue names (in `CATALOG.music`): `firstlight_route_night`, `hollow_route_night`, `cloudtop_route`, `firstlight_route`, `dawnhill_route`, `ford_route`, `woundstone_foot`, `dusklea`, `hushwood`, `thornwood_hollow`, `barrow_floors`.
- New asset files under the project's own assets: `own/Audio/Musics/depersonalization-22.ogg`, `-23.ogg`, `-26.ogg`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
