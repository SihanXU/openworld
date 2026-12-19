# The Last Colors

My blade used to leave a ribbon of color behind it. Lately the raiders just wait for the light to fade. Can you fix that without turning our drills into a trip to the infirmary?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 71. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 175
Strike time / weakness
~~~
6  lightning
7  ice
12  ice
14  ice
41  lightning
51  lightning
52  fire
59  ice
74  ice
~~~
Raid 2 · at least 170
Strike time / weakness
~~~
16  lightning
18  lightning
23  ice
31  ice
34  lightning
36  ice
52  fire
64  ice
66  lightning
~~~
Practice · at most 110
Strike time / weakness
~~~
3  fire
30  fire
31  fire
42  ice
44  lightning
60  ice
67  lightning
~~~
