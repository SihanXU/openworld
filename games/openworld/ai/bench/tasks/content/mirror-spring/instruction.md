# Mirror Spring

A wish at the spring sends a paper boat into the water or its reflection. I only get to write on the boat once. Help me fetch the wish fragments and reach the far bank in either world.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Travel runes
scroll is a single string of directions. N, E, S, W move one tile north, east, south or west for 1 mana. North is up. Lowercase n, e, s, w jump exactly two tiles for 3 mana, ignoring the tile between. Each letter takes one turn.
Each realm allows 8 turns and 13 mana. Start at S, collect both * by landing on them and end at G. A dot is open ground. Never land outside the map, on # or on a tile already visited, including S.
Realm 1
~~~
.#..G
.#..*
..#..
.....
S*...
~~~
Realm 2
~~~
#...G
..*..
.....
*..#.
S..#.
~~~
