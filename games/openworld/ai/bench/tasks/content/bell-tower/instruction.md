# The Bell Tower

When the bells ring I can't see which stair the raiders took. Give me a short drill I can play by ear. Clear either stair and don't clip the bell ringer on the way through.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Drill sheet
Set A and B to [kind, range] with different kinds. Record cycle as five characters from A, B and - (rest). Use each button at least twice. Beats start at 1. The gap is the minimum difference between beats using the same button.
Stand at (0,0) facing positive x with 31 mana per lane. Each cast hits every covered tile.
arc · range 1 only · x = 1 and |y| ≤ 1 · 2 mana · gap 1
pierce · range 1–5 · y = 0 and 1 ≤ x ≤ range · 2 × range mana · gap 2
nova · range 1–5 · both |x| and |y| ≤ range · 3 × range mana · gap 3
Hit each foe at least once during its window, endpoints included. Never hit the ally on the listed beat.
Lane 1 · foe x / y / first beat / last beat
~~~
1  -1  1  3
0  2  1  4
3  0  3  4
2  -2  3  4
~~~
Ally [x, y, beat] = [1, 0, 2]
Lane 2 · foe x / y / first beat / last beat
~~~
-2  1  1  3
0  2  1  2
2  0  4  5
1  -1  2  5
~~~
Ally [x, y, beat] = [4, 0, 1]
