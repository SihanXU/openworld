# Dusklea

I want the stretch between Firstlight Village and Hushwood to feel like a walk through open country. Give me room to move among the trees and fallen leaves.

**Dusklea** (map id `pasture`; kind `wild`, lit `outdoor`, a `combat` zone, in the region Frostfang Coast). The game connects it to Firstlight Village, Hushwood.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 30 to 50 cells wide and 22 to 38 cells high, with at most 64 objects.
- At least 5 objects of type `fixture/nature/leaves` (fallen leaves): the type itself or any type under it.
- At least 3 objects of type `actor/creature/animal` (animal): the type itself or any type under it.
- At least 3 objects of type `fixture/nature/flowers` (wildflowers): the type itself or any type under it.
- At least 3 objects of type `fixture/nature/haystack` (haystack): the type itself or any type under it.
- At least 1 object of type `fixture/nature/boulder` (boulder): the type itself or any type under it.
- At least 158 cells of the terrain `grass` (grass, the character `.`).
- At least 100 cells of the terrain `tree` (tree, the character `T`).
- At least 43 cells of the terrain `pine` (pine tree, the character `P`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 21 maps of this sort (`wild`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 35% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 51% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 6 of its 9 parts.


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
