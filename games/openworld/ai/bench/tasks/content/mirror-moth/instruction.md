# The Mirror Moth

My brass moth takes its orders from a strip of punched paper. Before it lands at the gate, it has to touch the mirror and pick up both sparks, in whatever order works. The mirror moves between trips, and the moth always gets left and right mixed up afterwards.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.
Visit the mirror @ in each realm as well as collecting both sparks. From the next move after landing on @, east and west swap for the rest of that run, including jumps. North and south never change. Jumping over @ does not activate it. The order of collection and mirror visits is free.

## Travel runes
scroll is a single string of directions. N, E, S, W move one tile north, east, south or west for 1 mana. North is up. Lowercase n, e, s, w jump exactly two tiles for 3 mana, ignoring the tile between. Each letter takes one turn.
Each realm allows 9 turns and 11 mana. Start at S, collect both * by landing on them and end at G. A dot is open ground. Never land outside the map, on # or on a tile already visited, including S.
Realm 1
~~~
G#...
..*..
*..##
.@...
S##..
~~~
Realm 2
~~~
..G..
...#.
.*@#.
*.##.
S...#
~~~
