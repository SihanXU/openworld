# Garrick's Smithy

Lay out Garrick's shop so I can walk in from Emberfall and reach the things he works with, even in a small room.

**Garrick's Smithy** (map id `emberfall.smithy`; kind `interior`, lit `indoor`, a `combat` zone, in the region Frostfang Coast). The game connects it to Emberfall.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 9 to 15 cells wide and 6 to 12 cells high, with at most 64 objects.
- At least 1 object of type `fixture/furniture/rack` (cooking rack): the type itself or any type under it.
- At least 1 object of type `fixture/container/barrel` (barrel): the type itself or any type under it.
- At least 1 object of type `fixture/container/crate` (crate): the type itself or any type under it.
- At least 1 object of type `fixture/furniture/bed` (bed): the type itself or any type under it.
- At least 1 object of type `fixture/furniture/table` (table): the type itself or any type under it.
- At least 24 cells of the terrain `floor_stone` (stone floor, the character `F`).
- At least 13 cells of the terrain `wall` (stone wall, the character `X`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 58 maps of this sort (`interior`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 68% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 55% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 3 of its 9 parts.
- The open cells are of at least 2 different terrains.


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
