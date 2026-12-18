# Build the map of: The Confluence

The game needs the map of **The Confluence** (map id `confluence`; kind `interior`, lit `dark`, a `combat` zone, in the region The Holy City). Its ways out lead to: The Holiest, The Most Holy Hall — the Nave.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 30 to 50 cells wide and 22 to 38 cells high, with at most 130 objects.
- At least 42 objects of type `fixture/sacred/red_channel` (red channel): the type itself or any type under it.
- At least 2 objects of type `fixture/remains/bones` (bones): the type itself or any type under it.
- At least 2 objects of type `actor/creature/undead` (undead): the type itself or any type under it.
- At least 1 object of type `fixture/container/chest` (chest): the type itself or any type under it.
- At least 1 object of type `fixture/fog` (wall of fog): the type itself or any type under it.
- At least 298 cells of the terrain `cave_floor` (cave floor, the character `o`).
- At least 88 cells of the terrain `cave_wall` (cave wall, the character `O`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 58 maps of this sort (`interior`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 68% of the objects.
- The largest square of open cells with no object on any of them has a side of at most 55% of the map's shorter side.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 3 of its 9 parts.
- The open cells are of at least 2 different terrains.

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums and the layout rules above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
