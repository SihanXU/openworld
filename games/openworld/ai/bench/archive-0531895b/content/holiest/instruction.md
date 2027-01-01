# Build the map of: The Holiest

The game needs the map of **The Holiest** (map id `holiest`; kind `field`, lit `dark`, a `combat` zone, in the region The Holy City). Its ways out lead to: The Confluence.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 22 to 32 cells wide and 22 to 32 cells high, with at most 64 objects.
- At least 18 objects of type `fixture/sacred/red_channel` (red channel): the type itself or any type under it.
- At least 2 objects of type `fixture/sacred/instrument_niche` (a niche of the Holiest): the type itself or any type under it.
- At least 2 objects of type `fixture/light/candles` (candles): the type itself or any type under it.
- At least 1 object of type `fixture/fog` (wall of fog): the type itself or any type under it.
- At least 1 object of type `fixture/sacred/bier` (Astra's bier): the type itself or any type under it.
- At least 140 cells of the terrain `marble` (marble floor, the character `q`).
- At least 134 cells of the terrain `cave_wall` (cave wall, the character `O`).
- At least 27 cells of the terrain `flags` (flagstone street, the character `k`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it must be laid out

Each of the authors' 10 maps of this sort (`field`) keeps these numbers, and so must yours. `MAP.md` says exactly how each is counted.

- No single row and no single column of the map holds more than 45% of the objects.
- Lay a grid of three columns and three rows of equal size over the whole map: objects stand in at least 4 of its 9 parts.
- The open cells are of at least 2 different terrains.

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums and the layout rules above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
