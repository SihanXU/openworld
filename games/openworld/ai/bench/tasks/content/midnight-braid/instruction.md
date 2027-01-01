# Midnight Braid

I'm weaving a charm into the grip for a courier who fights on horseback. The jolts make her miss a beat now and then. She needs enough bite on both roads and a light touch in the yard.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 74. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 135
Strike time / weakness
~~~
3  fire
20  fire
24  ice
26  lightning
29  fire
39  fire
48  lightning
55  ice
69  lightning
~~~
Raid 2 · at least 220
Strike time / weakness
~~~
0  lightning
1  ice
2  fire
4  ice
25  ice
38  ice
41  ice
69  fire
72  lightning
~~~
Practice · at most 135
Strike time / weakness
~~~
3  fire
5  fire
38  ice
51  ice
55  lightning
61  ice
66  fire
~~~
