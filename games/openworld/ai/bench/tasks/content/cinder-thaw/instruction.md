# Cinder Thaw

The kiln doors have thawed and things are crawling out again. Can you put an edge on my sword that will see me through either rush? I'd like the apprentices to have a practice dummy left tomorrow.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 64. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 125
Strike time / weakness
~~~
1  ice
23  fire
29  ice
30  fire
32  fire
33  lightning
48  ice
52  fire
53  ice
~~~
Raid 2 · at least 110
Strike time / weakness
~~~
4  ice
6  lightning
29  ice
31  fire
32  lightning
34  lightning
68  lightning
73  fire
74  lightning
~~~
Practice · at most 65
Strike time / weakness
~~~
7  ice
11  lightning
16  fire
18  ice
37  ice
43  lightning
57  ice
~~~
