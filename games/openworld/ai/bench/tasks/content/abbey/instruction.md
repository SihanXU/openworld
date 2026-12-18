# Abbey of the Thorn

I'd like to walk off the Pilgrim's Road into the old abbey grounds, wind past the gravestones and still have a way through the pines when the undead appear.

**Abbey of the Thorn** (map id `abbey`; kind `wild`, lit `outdoor`, a `combat` zone, in the region Frostfang Coast). The game connects it to The Chapter Hall, The Abbey Crypt, The Pilgrim's Road.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 30 to 50 cells wide and 22 to 38 cells high, with at most 64 objects.
- At least 2 objects of type `fixture/sacred/gravestone` (gravestone): the type itself or any type under it.
- At least 1 object of type `fixture/nature/briar` (briar): the type itself or any type under it.
- At least 1 object of type `fixture/nature/tuft` (grass tuft): the type itself or any type under it.
- At least 1 object of type `actor/creature/undead` (undead): the type itself or any type under it.
- At least 1 object of type `fixture/remains/bones` (bones): the type itself or any type under it.
- At least 99 cells of the terrain `grass` (grass, the character `.`).
- At least 87 cells of the terrain `pine` (pine tree, the character `P`).
- At least 68 cells of the terrain `drygrass` (dry grass, the character `,`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 21 maps of this sort (`wild`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 35% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 51% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 6 of its 9 parts.


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
