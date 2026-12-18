# The Most Holy Hall — the Nave

I want the nave to feel like a congregation could file in and take their seats. Give the rows of pews enough room for people to walk between them.

**The Most Holy Hall — the Nave** (map id `holyhall.nave`; kind `interior`, lit `indoor`, a `peaceful` zone, in the region The Holy City). The game connects it to The Most Holy Hall, The Confluence.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 26 to 44 cells wide and 46 to 78 cells high, with at most 108 objects.
- At least 18 objects of type `fixture/furniture/pew` (pew): the type itself or any type under it.
- At least 6 objects of type `fixture/light/candles` (candles): the type itself or any type under it.
- At least 6 objects of type `fixture/sacred/rail` (altar rail): the type itself or any type under it.
- At least 4 objects of type `fixture/light/candelabrum` (candelabrum): the type itself or any type under it.
- At least 3 objects of type `fixture/container/chest` (chest): the type itself or any type under it.
- At least 176 cells of the terrain `lattice` (lattice tiles, the character `l`).
- At least 118 cells of the terrain `marble` (marble floor, the character `q`).
- At least 61 cells of the terrain `wall` (stone wall, the character `X`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 58 maps of this sort (`interior`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 68% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 55% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 3 of its 9 parts.
- The open cells are of at least 2 different terrains.


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
