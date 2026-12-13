# Build the map of: The Abbey Crypt

The game needs the map of **The Abbey Crypt** (map id `abbey.crypt`; kind `interior`, lit `dark`, a `combat` zone, in the region Frostfang Coast). Its ways out lead to: The Priors' Tomb, Abbey of the Thorn.

Read `MAP.md` for the map file, the terrain characters, how the game tries a map out, and what a reviewer looks for. `objects.tsv` lists the kinds of object that may be placed. `examples/` holds two other maps of this world in the same form (they are other places, not this one). Write your map to `out/map.json`.

## What the map must have

- Size: 21 to 32 cells wide and 18 to 32 cells high, with at most 64 objects.
- At least 3 objects of type `fixture/sacred/gravestone` (gravestone): the type itself or any type under it.
- At least 1 object of type `fixture/light/brazier` (brazier): the type itself or any type under it.
- At least 1 object of type `fixture/fog` (wall of fog): the type itself or any type under it.
- At least 1 object of type `actor/creature/undead` (undead): the type itself or any type under it.
- At least 60 cells of the terrain `floor_stone` (stone floor, the character `F`).
- At least 28 cells of the terrain `wall` (stone wall, the character `X`).

These are minimums (`brief.json` has the same numbers): the place should hold whatever else belongs in it.

## How it is checked

A program first holds the map to the rules of `MAP.md`: the file's shape, known terrain and objects, the size, the game's own trial of the map (it is walked from its entry, and every object must be reached), the minimums above, and that it is not a copy of an example. You can run those checks yourself: `cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/tracks/content.ts /app`. A reviewer then looks at a plan of your map beside the authors' own map of the place, which you are not shown.
