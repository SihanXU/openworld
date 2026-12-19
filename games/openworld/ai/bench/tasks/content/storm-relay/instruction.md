# Storm Relay

We pass one saber down the line when the storm rolls in. The east and west crews strike at different times. I'd rather keep the old training shield than buy a new one after every handoff.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 66. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 150
Strike time / weakness
~~~
2  fire
15  lightning
17  ice
35  fire
42  lightning
45  lightning
48  lightning
50  ice
52  lightning
~~~
Raid 2 · at least 170
Strike time / weakness
~~~
2  fire
3  fire
11  fire
14  lightning
25  fire
38  ice
50  ice
59  ice
70  lightning
~~~
Practice · at most 90
Strike time / weakness
~~~
16  ice
22  ice
43  fire
45  fire
70  ice
73  fire
74  ice
~~~
