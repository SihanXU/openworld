# Build the map of: The Most Holy Hall

The game needs the map of **The Most Holy Hall** (map id `holyhall`; kind `temple`, lit `outdoor`, a `peaceful` zone, in the region The Holy City). Its ways out lead to: The Most Holy Hall — the Nave, Whiteveil Abbey.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 37 to 63 cells wide and 63 to 105 cells high, with at most 64 objects.
- At least 5 objects of type `fixture/light/lamppost` (lamp post): the type itself or any type under it.
- At least 5 objects of type `fixture/sacred/bearer_statue` (a statue of a Seal-bearer): the type itself or any type under it.
- At least 4 objects of type `fixture/garden/cypress` (clipped cypress): the type itself or any type under it.
- At least 2 objects of type `fixture/garden/topiary` (box topiary): the type itself or any type under it.
- At least 1 object of type `fixture/container/chest` (chest): the type itself or any type under it.
- At least 936 cells of the terrain `grass` (grass, the character `.`).
- At least 247 cells of the terrain `wall` (stone wall, the character `X`).
- At least 96 cells of the terrain `paving` (paving, the character `p`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 11 maps of this sort (`temple`, `town`, `village`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 48% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 50% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 3 of its 9 parts.
- The map has at least 6 doorways: an open cell with closed cells on two opposite sides (left and right, or above and below).
- The open cells are of at least 3 different terrains.

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums and the layout rules above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
