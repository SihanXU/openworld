# Lumi leads the way when the player stands idle, and quest markers point at the precise spot

## What is wanted

With a quest tracked, a companion (Lumi) should show the player where the quest goes next once the player has done nothing for a while. In the same change, quest markers become more precise, and gain a marker for the way off the current map.

**Leading the way.** After about five seconds (50 ticks) of the player doing nothing (no act, no step) with a quest tracked, the companion flies to where the quest goes next and calls out in a speech bubble (never the dialogue box):

- **Near** (within 8 cells, on the player's map): she flies to just above the thing to fetch or the person to find, turns toward the player, and calls out. A ring of light breathes on that cell.
- **Farther on the same map**: she flies about 8 cells out toward it and calls out with a compass direction. While the player walks after her she keeps leading on ahead.
- **Objective on another map**: she goes to the way off this map toward it (door or edge) and calls out the destination.
- She comes back to the player when the player arrives, walks off another way, or after she has shown the spot for about 8 seconds (80 ticks). If the player is still idle, she may show it again after about 20 seconds (200 ticks).
- She never leads during a scene, a question, a tutorial lesson, a fight, or while the player is busy (for example fishing). An option turns the behaviour off.
- What she says: an objective's own `nudge` line when it has one (for the near case), otherwise the game's guide lines, taken in turn. Lines have blanks (`{thing}`, `{place}`, `{dir}`). A line whose blanks cannot be filled is skipped. With no lines at all she only flies. A game without a `guide` definition never leads.
- The vigil quest's oil, dawnbloom and bell objectives get their own nudges, and the game supplies its guide lines and timings (in English and Chinese).

**Precise markers.**
- An objective to fetch a class of thing (a `carry` count or trigger naming a class) points at the nearest such thing lying loose in its area, not the area's middle. Things owned by someone else are never chosen. If no target is named, it uses the nearest on the player's map.
- When every open objective is on other maps, the tracked quest also gets a marker at the way off the current map toward the nearest of them. It is flagged as a "way" marker so the world map can leave it out. The screen-edge arrow and the minimap show it.

## Expected behaviour

- Vigil quest tracked, player standing still on Dawn Hill:
  - The marker for the `bloom` objective sits on an actual dawnbloom, not the hill's centre.
  - Nothing is said and nothing is pointed at before 50 idle ticks.
  - After that, the companion ends up within one cell of a dawnbloom, it is reported as the spot being shown, and she says the dawnbloom nudge.
- Player walking toward the flower: she stays out ahead, nearer the flower than the player. Player turning back the other way: she gives up, no spot is shown, and she keeps up with the player again (within about 4 cells).
- Player on a map without the quest's spot (the meadow, with the vigil's things elsewhere): the lead is an `exit` lead, a way marker exists at the same cell, the companion calls out, and she is nearer that exit than the player.
- With leading turned off, or during a scene, she says nothing and shows nothing over a long wait.
- While the rescue quest is tracked from the village, its targets include a `way` marker on the meadow; the other existing markers are unchanged.
- Any player act or step restarts the idle count and lets a resting companion lead again.

## Requirements

- Idle is measured in ticks since the player's last act or movement request. The host can also reset it explicitly (for instance while fishing).
- Leading happens only for the player's own companion on the same map as the player, with the player standing on a tile.
- The destination is chosen from the tracked quest's open, shown, non-optional, non-failed objectives: first the nearest with a spot on the player's map, otherwise the first reachable via the map-to-map route, giving the way off this map.
- The destination is re-evaluated periodically; when it changes (for example a thing picked up), she moves on to the new one and may call out again. Each kind of spot is called out once per showing.
- When the player is within one cell of a non-exit spot, she stops leading.
- Her flying moves are ordinary moves, slower than ordinary following so the player can see her go.
- The option to disable leading is exposed in the player's options, passed to the engine at game start and when changed, and defaults to on.
- The frame given to the view reports the currently shown spot (who, x, y) so the view can draw the ring of light. Spoken lines carry an `aside` flag so the view renders a bubble instead of a dialogue box.
- Content schemas accept the new `guide` ontology field and the objective `nudge` field.
- Existing companion behaviour is unchanged when leading is off.

## Interface

In `packages/engine`:

- `Companions.guiding: boolean` (public field, default `true`). Setting it to `false` disables leading.
- `Companions.stir(): void`. Marks that the player just did something: restarts the idle count and clears any resting state.
- `Companions.pointing(): { who: Id; x: number; y: number } | undefined`. The spot currently being shown on the player's map (only once the companion is over it), else `undefined`.
- `Quests.lead(): QuestLead | undefined`. Where the tracked quest goes next from the player's position.
- `QuestLead` (exported from `quests.ts`): `{ objective: string; key: string; map: string; x: number; y: number; kind: 'thing' | 'place' | 'exit'; name?: Text; to?: string; nudge?: Text }`.
- `QuestTarget.way?: boolean`. The marker is for the way off the taker's map toward the objective, not the objective's own spot.
- `ObjectiveDef.nudge?: Text`. The objective's own line when a companion shows the way to it.
- `Ontology.guide?: GuideParams` in `types.ts`.
- `GuideParams`: `{ after?: number; show?: number; every?: number; here?: Text[]; way?: Text[]; exit?: Text[]; dirs?: Record<string, Text> }`. Defaults: `after` 50, `show` 80, `every` 200 (ticks). Dir keys are `n, ne, e, se, s, sw, w, nw`.
- `Frame.guide?: { who: Id; x: number; y: number }`.
- Say fx event gains an optional `aside?: boolean`.
- Runtime protocol: the `init` message gains `guiding?: boolean`, and a new message `{ t: 'guiding'; on: boolean }`.

In the game content:

- `games/openworld/content/src/leading.ts` exports `LEADING: GuideParams`, wired into the ontology as `guide`.
- The vigil quest's `oil`, `bloom` and `bell` objectives carry a `nudge`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
