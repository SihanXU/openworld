# Build the map of: The Ossuary of the Thorn

The game needs the map of **The Ossuary of the Thorn** (map id `ossuary`; kind `dungeon`, lit `dark`, a `combat` zone, in the region Frostfang Coast). Its ways out lead to: Longsleep Barrow, The Warden's Sanctum.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 24 to 32 cells wide and 18 to 30 cells high, with at most 64 objects.
- At least 9 objects of type `fixture/remains/bones` (bones): the type itself or any type under it.
- At least 2 objects of type `fixture/light/brazier` (brazier): the type itself or any type under it.
- At least 2 objects of type `actor/creature/undead` (undead): the type itself or any type under it.
- At least 2 objects of type `fixture/sacred/gravestone` (gravestone): the type itself or any type under it.
- At least 1 object of type `fixture/nature/boulder` (boulder): the type itself or any type under it.
- At least 159 cells of the terrain `cave_wall` (cave wall, the character `O`).
- At least 61 cells of the terrain `floor_stone` (stone floor, the character `F`).
- At least 30 cells of the terrain `cave_floor` (cave floor, the character `o`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 9 maps of this sort (`dungeon`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 33% of the objects.
- At most 52% of the objects have another object in one of the four cells beside them, or on their own cell.
- The largest square of open cells with no object on any of them has a side of at most 39% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 6 of its 9 parts.
- The map has at least 2 doorways: an open cell with closed cells on two opposite sides (left and right, or above and below).

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums and the layout rules above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
