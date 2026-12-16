# Build the map of: The White Stair

The game needs the map of **The White Stair** (map id `whitestair`; kind `wild`, lit `outdoor`, a `combat` zone, in the region The White Altar Heights). Its ways out lead to: Nailgate, Whiteveil Abbey.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 30 to 50 cells wide and 30 to 50 cells high, with at most 64 objects.
- At least 5 objects of type `fixture/sacred/gravestone` (gravestone): the type itself or any type under it.
- At least 5 objects of type `fixture/sacred/robe_pole` (a robe on a pole): the type itself or any type under it.
- At least 3 objects of type `fixture/nature/boulder` (boulder): the type itself or any type under it.
- At least 3 objects of type `fixture/remains/bones` (bones): the type itself or any type under it.
- At least 1 object of type `actor/creature/beast` (beast): the type itself or any type under it.
- At least 256 cells of the terrain `grass` (grass, the character `.`).
- At least 162 cells of the terrain `drygrass` (dry grass, the character `,`).
- At least 64 cells of the terrain `path` (dirt road, the character `=`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 21 maps of this sort (`wild`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 35% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 51% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 6 of its 9 parts.

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums and the layout rules above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
