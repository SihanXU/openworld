# Build the map of: The Oathstone Quarry

The game needs the map of **The Oathstone Quarry** (map id `haven.quarry`; kind `field`, lit `outdoor`, a `peaceful` zone, in the region Frostfang Coast). Its ways out lead to: The Held Ground.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 24 to 32 cells wide and 18 to 30 cells high, with at most 64 objects.
- At least 3 objects of type `fixture/nature/boulder` (boulder): the type itself or any type under it.
- At least 3 objects of type `fixture/nature/vein` (ore vein): the type itself or any type under it.
- At least 1 object of type `fixture/sign` (sign): the type itself or any type under it.
- At least 83 cells of the terrain `dirt` (dirt, the character `:`).
- At least 60 cells of the terrain `tree` (tree, the character `T`).
- At least 53 cells of the terrain `pine` (pine tree, the character `P`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 10 maps of this sort (`field`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 45% of the objects.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 4 of its 9 parts.
- The open cells are of at least 2 different terrains.

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums and the layout rules above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
