# The Mending Springs

After a fight I want somewhere quiet to go from the Held Ground. Lay out the springs so I can wander through and reach the herbs along the way.

**The Mending Springs** (map id `haven.springs`; kind `field`, lit `outdoor`, a `peaceful` zone, in the region Frostfang Coast). The game connects it to The Held Ground.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 24 to 32 cells wide and 18 to 30 cells high, with at most 64 objects.
- At least 1 object of type `item/material/herb` (Herb): the type itself or any type under it.
- At least 1 object of type `item/material/frostcap` (Frostcap): the type itself or any type under it.
- At least 1 object of type `fixture/sign` (sign): the type itself or any type under it.
- At least 68 cells of the terrain `snow` (snow, the character `n`).
- At least 59 cells of the terrain `pine` (pine tree, the character `P`).
- At least 57 cells of the terrain `tree` (tree, the character `T`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 10 maps of this sort (`field`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 45% of the objects.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 4 of its 9 parts.
- The open cells are of at least 2 different terrains.


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
