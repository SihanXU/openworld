# The Pilgrims' Rest

The Pilgrims' Rest sits where several routes meet. I'd like a peaceful stop where someone coming from the Ford can get their bearings before heading to the hostel or chapel.

**The Pilgrims' Rest** (map id `waystation`; kind `village`, lit `outdoor`, a `peaceful` zone, in the region Frostfang Coast). The game connects it to Chapel of the Five, The Pilgrims' Hostel, Vesper Ford, The Pilgrim's Road.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 27 to 45 cells wide and 19 to 33 cells high, with at most 64 objects.
- At least 1 object of type `fixture/nature/leaves` (fallen leaves): the type itself or any type under it.
- At least 1 object of type `fixture/furniture/bench` (bench): the type itself or any type under it.
- At least 1 object of type `fixture/sign` (sign): the type itself or any type under it.
- At least 1 object of type `fixture/light/campfire` (campfire): the type itself or any type under it.
- At least 1 object of type `fixture/nature/flowers` (wildflowers): the type itself or any type under it.
- At least 98 cells of the terrain `grass` (grass, the character `.`).
- At least 68 cells of the terrain `tree` (tree, the character `T`).
- At least 43 cells of the terrain `wall` (stone wall, the character `X`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 11 maps of this sort (`temple`, `town`, `village`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 48% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 50% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 3 of its 9 parts.
- The map has at least 6 doorways: an open cell with closed cells on two opposite sides (left and right, or above and below).
- The open cells are of at least 3 different terrains.


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
