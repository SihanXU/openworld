# Unload a map's regions when I leave

Every place I visit leaves named regions in my save. Unload the map's own regions with it and bring them back when I return.

## What is wrong

A save keeps every named area ("region" entity) of every map the player has ever entered, even when the map is far away and has been put away. Many of these regions are exactly what the map's file would produce again. A town has dozens, since every house has a "shell" region (the area that records which household owns it). With a shell for every house, the save from the scale run grew past its bound.

When a map is put away, its entities that merely repeat the file are normally left out of the save, because the map's file rebuilds them on return. The file-made regions (those defined by the map's `regions` and `regionProps`) are not handled this way: they stay in the world state and in the save for as long as the game runs.

## Expected behaviour

- When a map is put away (a far map, one that is not the player's current map and is not the target of a pending transition), each region on it that is exactly what the map's file would make is removed from the world state, along with its relations. It does not appear in a save made afterwards.
- A region that differs from its file is not removed. Examples are a region whose props changed, or one whose rectangles or placement changed. It is kept as before.
- A region the "keeper" rule says to keep stays, exactly as for other entities of the map.
- When the map comes back (its chunk is loaded again and the player arrives), the regions are made again from the file, with the file's props. For example, a house shell on the first-light map owned by `household:elder` has that owner again after the round trip. Before the round trip it is present while the player is on the map. While the map is away it is absent from `state.entities` and from the serialised save state.
- This applies both to putting a map away directly and to the way a save puts away maps. A save of the state must not carry the file-made regions of maps that are away.

## Requirements

- Regions whose entity matches its file definition exactly (id, type `region`, placement on `area` of that map with the single rect from the file, and the file's `regionProps` if any) are dropped when the map is put away. Anything that does not match exactly is kept.
- Their relations are dropped together with the entities.
- After the map returns, a region's props, such as its `owner`, read the same as before it left.
- Maps that stay (the player's, the ROSTER, one a pending transition waits for) are unaffected.
- Putting away a map returns `true` as before when it was put away.
- Millbrook's mill is built of timber, so its walls read as `woodwall` terrain rather than `wall`. Reading terrain at the cells beside the mill's wheel should give `water`, `water`, `woodwall` for the three cells north, south and east of it respectively. This should hold with the change in place.

## Interface

One new public name is added to the engine package's exports and is used by callers:

- `regionId(map: string, name: string): string`, exported from `@openworld/engine`. It is defined in `packages/engine/src/world.ts` and gives the id of the named region `name` on map `map`. This is the id under which the entity is stored in `state.entities`. The sparse-chunk code in `packages/engine/src/sparse.ts` imports it from there.

If this function already exists in `world.ts` but is not exported from the package entry point, exporting it is enough. No other new names are added.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
