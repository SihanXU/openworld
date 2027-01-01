# The Final Vigil

I'm teaching the new watch my last drill before I retire. It has to work at both gates. The lamplighter walks right through the fight every evening, so watch where the blows land.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Drill sheet
Set A and B to [kind, range] with different kinds. Record cycle as five characters from A, B and - (rest). Use each button at least twice. Beats start at 1. The gap is the minimum difference between beats using the same button.
Stand at (0,0) facing positive x with 36 mana per lane. Each cast hits every covered tile.
arc · range 1 only · x = 1 and |y| ≤ 1 · 2 mana · gap 1
pierce · range 1–5 · y = 0 and 1 ≤ x ≤ range · 2 × range mana · gap 2
nova · range 1–5 · both |x| and |y| ≤ range · 3 × range mana · gap 3
Hit each foe at least once during its window, endpoints included. Never hit the ally on the listed beat.
Lane 1 · foe x / y / first beat / last beat
~~~
1  1  1  4
2  0  2  4
4  0  4  5
1  -1  4  5
~~~
Ally [x, y, beat] = [0, 2, 4]
Lane 2 · foe x / y / first beat / last beat
~~~
0  2  2  4
2  0  2  3
4  0  1  3
4  0  2  5
~~~
Ally [x, y, beat] = [2, -2, 4]
