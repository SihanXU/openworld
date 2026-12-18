# The Cinderpeak Lair

I want the passage from Cinder Pass to open into a dark lair. Use the braziers as landmarks so there's something to steer by as I explore.

**The Cinderpeak Lair** (map id `lair`; kind `dungeon`, lit `dark`, a `combat` zone, in the region Frostfang Coast). The game connects it to Cinder Pass.

## Map file

Write `out/map.json` with two top-level fields.

- `map` contains `id`, `name`, `kind`, integer `width` and `height`, terrain `rows` and `portals: []`. Use one string per row, top to bottom, one character per tile. The game links exits automatically. See `MAP.md` for terrain symbols and optional zone, light, music and region fields.
- `entities` is an array. Give each object a `type` from `objects.tsv` and a `place` with `on` set to `"tile"`, `map` set to this map's ID, and `x` and `y` counting from zero at the top left. You may include an ID and name but no custom state.

## What the map must have

- Size: 22 to 32 cells wide and 18 to 30 cells high, with at most 64 objects.
- At least 2 objects of type `fixture/light/brazier` (brazier): the type itself or any type under it.
- At least 1 object of type `fixture/container/chest` (chest): the type itself or any type under it.
- At least 1 object of type `actor/creature/dragon` (the dragon of Cinder Peak): the type itself or any type under it.
- At least 128 cells of the terrain `cave_wall` (cave wall, the character `O`).
- At least 93 cells of the terrain `cave_floor` (cave floor, the character `o`).
- At least 16 cells of the terrain `ash` (ash, the character `a`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 9 maps of this sort (`dungeon`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 33% of the objects.
- At most 52% of the objects have another object in one of the four cells beside them, or on their own cell.
- The largest square of open cells with no object on any of them has a side of at most 39% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 6 of its 9 parts.
- The map has at least 2 doorways: an open cell with closed cells on two opposite sides (left and right, or above and below).


## Play check

Follow `MAP.md` and use the two maps in `examples/` for reference. The checker verifies the format, terrain, objects, dimensions, counts and layout. Every object must be reachable from the entrance. Copies of the examples fail. Run `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app` to try it. A reviewer then compares your layout with the original map, which stays hidden.
