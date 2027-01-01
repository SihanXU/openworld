# Cloud Break

I can hear the gliders coming, but I can't tell which ridge they'll dive from. Give me one enchantment I can leave on for both patrols. I want to be able to spar with my brother when I get home.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 63. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 175
Strike time / weakness
~~~
3  fire
4  lightning
5  fire
17  ice
37  fire
38  lightning
47  lightning
65  fire
73  lightning
~~~
Raid 2 · at least 115
Strike time / weakness
~~~
13  fire
21  ice
27  lightning
51  fire
56  ice
57  fire
58  lightning
61  fire
72  fire
~~~
Practice · at most 115
Strike time / weakness
~~~
4  lightning
28  fire
35  ice
46  ice
49  fire
61  fire
64  lightning
~~~
