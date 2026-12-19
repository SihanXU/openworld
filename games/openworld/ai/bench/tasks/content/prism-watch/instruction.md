# Prism Watch

We can see the sentries' weak spots through the prism. Nobody has a free hand to change the setting mid-fight. Set the blade once for the whole watch, including the inspection drill.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 63. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 110
Strike time / weakness
~~~
9  ice
10  lightning
16  ice
17  lightning
23  lightning
26  fire
28  fire
33  ice
60  ice
~~~
Raid 2 · at least 105
Strike time / weakness
~~~
1  lightning
7  lightning
20  lightning
22  fire
27  ice
32  ice
53  lightning
62  lightning
65  lightning
~~~
Practice · at most 80
Strike time / weakness
~~~
15  lightning
22  ice
32  lightning
34  fire
41  ice
56  lightning
73  lightning
~~~
