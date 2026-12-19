# Lantern Skaters

The skaters keep time with eight drumbeats. I have to knock the wolves back while they pass, and some wolves get right back up. Can you write a drill that works on all three lakes? Mark the footwork too. Out on the ice a gust can take a guard straight off their feet.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.

## Escort drill
Submit pierce and nova as the two ranges, each from 1 to 5, and cycle as an eight-character string. Press A, P or N for the moves below, or - to rest. Use each move at least twice. Beats start at 1. Gap means minimum difference between beat numbers for the same move.
Start each lane at (0,0) facing positive x with 47 mana. One cast hits every target in its footprint once. Meet each foe row independently during its inclusive window. Miss each ally on the listed beat.
A · arc · x = 1 and |y| ≤ 1 · 2 mana · gap 1
P · pierce · y = 0 and 1 ≤ x ≤ pierce · 2 × pierce mana · gap 2
N · nova · both |x| and |y| ≤ nova · 3 × nova mana · gap 3
Lane 1 · foe x / y / first beat / last beat / minimum hits
~~~
1  -1  7  8  1
1  0  6  8  1
4  0  7  8  1
2  -2  4  7  2
3  0  2  5  2
~~~
Ally x / y / beat
~~~
0  2  6
1  -1  1
~~~
Lane 2 · foe x / y / first beat / last beat / minimum hits
~~~
4  0  2  3  1
1  -1  1  4  1
-2  1  3  4  1
1  -1  2  3  1
4  0  7  8  1
~~~
Ally x / y / beat
~~~
1  0  1
1  1  8
~~~
Lane 3 · foe x / y / first beat / last beat / minimum hits
~~~
1  1  3  5  2
2  -2  7  8  1
4  0  3  5  1
2  -2  2  4  1
1  -1  5  6  1
~~~
Ally x / y / beat
~~~
1  1  6
5  0  6
~~~

## Footwork in crosswinds
Add steps, one eight-character string for all three lanes. Use three left shifts (L), three right shifts (R) and two braces (B), one per beat, even when resting. Your feet stay on the same tile.
Stamina is separate from mana. Start each lane with 7 stamina. At the start of each beat restore 4 for B or 2 for L or R, capped at 8. Then pay 2 for A, pierce for P, nova + 1 for N or zero for rest. Stamina cannot fall below zero.
Lean starts at 0 on each lane. Each beat add the gust, footwork (L −2, R +2, B 0) and recoil (A −1, P +1, N or rest 0) together. Lean carries over and must end every beat between −3 and +3 inclusive.
Gusts by beat, one row per lane in order
~~~
-1  -1  0  0  -1  0  1  -1
-1  0  1  0  1  1  1  -1
0  1  -1  0  -1  -1  1  -1
~~~
