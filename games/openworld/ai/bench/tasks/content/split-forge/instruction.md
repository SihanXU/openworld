# The Last Coals

I have enough coal for one firing. My scout needs a blade for the ridge and my guard needs one for the pass. Their old charms resonated so badly they cracked the practice stand. Can you forge the pair together?

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.
Submit scout and guard as separate objects, each with imbue, ticks, cooldown and bonus. Their imbue settings must differ, and so must their cooldowns. Respect each blade’s credit limit and the joint limit of 118. Each blade has its own tests.

## Scout

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 59. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 160
Strike time / weakness
~~~
3  lightning
12  fire
13  lightning
14  ice
17  fire
18  fire
19  ice
44  ice
60  fire
~~~
Raid 2 · at least 110
Strike time / weakness
~~~
4  ice
5  ice
21  ice
28  fire
36  lightning
45  fire
50  lightning
60  lightning
62  ice
~~~
Practice · at most 160
Strike time / weakness
~~~
9  fire
10  ice
12  fire
30  fire
38  lightning
55  fire
68  lightning
~~~

## Guard
Forge credit: 68. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 110
Strike time / weakness
~~~
1  fire
2  fire
21  ice
22  lightning
23  ice
30  fire
42  ice
57  fire
70  fire
~~~
Raid 2 · at least 155
Strike time / weakness
~~~
0  lightning
4  ice
16  fire
22  lightning
24  fire
38  ice
41  lightning
42  fire
64  ice
~~~
Practice · at most 130
Strike time / weakness
~~~
9  ice
17  ice
19  ice
23  lightning
24  lightning
48  lightning
70  fire
~~~
