# Blue Hour

I guard the ferry until sunrise. A blade that flares on the first swing and goes dull halfway through a raid is no use to me. I also teach the deckhands with it, and the last one split our practice post. Can you tune the enchantment for both jobs?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 72. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 125
Strike time / weakness
~~~
0  lightning
17  fire
37  fire
44  fire
55  fire
60  ice
61  lightning
62  ice
68  fire
~~~
Raid 2 · at least 145
Strike time / weakness
~~~
21  lightning
24  fire
31  lightning
33  lightning
36  ice
37  lightning
45  lightning
51  ice
63  ice
~~~
Practice · at most 95
Strike time / weakness
~~~
3  fire
10  lightning
15  fire
17  ice
24  lightning
34  lightning
45  ice
~~~
