# The Ember Dial

The clocksmith fitted a dial to my hilt. Once I wind it, it keeps casting on its own. I need it to earn its keep on the foundry floor without wrecking the clocksmith's test rig.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 75. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 205
Strike time / weakness
~~~
8  ice
20  ice
25  lightning
28  ice
44  lightning
57  ice
67  ice
68  lightning
69  fire
~~~
Raid 2 · at least 105
Strike time / weakness
~~~
16  lightning
18  fire
37  lightning
40  fire
48  ice
51  ice
61  lightning
62  fire
63  fire
~~~
Practice · at most 160
Strike time / weakness
~~~
38  ice
48  fire
50  fire
53  fire
68  ice
70  lightning
74  lightning
~~~
