# Two Watches

We paid the smith out of one purse. My scout strikes from the trees and my guard fights at the gate. They swap stories at practice, but if the blades ring together again we lose another target. Tune them both for me.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.
Submit scout and guard as separate objects, each with imbue, ticks, cooldown and bonus. Their imbue settings must differ, and so must their cooldowns. Respect each blade’s credit limit and the joint limit of 119. Each blade has its own tests.

## Scout

## Forge settings
imbue takes fire, ice, lightning or all. With all, active hits rotate through fire, ice and lightning, starting with fire on each cast.
The blade casts automatically at time 0, then at intervals of cooldown, even when idle. Each cast lasts for ticks time units, including the instant of casting. Choose an even duration (ticks) from 6 to 24. Set cooldown to a multiple of 4 at least twice the duration and at most 56.
Each active strike adds bonus points (5 to 30 in steps of 5), plus 25 if its element matches the weakness. Inactive strikes earn nothing. Only extra points count.
Forge credit: 77. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 115
Strike time / weakness
~~~
6  ice
19  ice
33  ice
43  ice
44  ice
46  fire
52  lightning
65  ice
71  lightning
~~~
Raid 2 · at least 190
Strike time / weakness
~~~
8  fire
17  fire
23  lightning
29  ice
40  fire
42  ice
48  fire
67  fire
74  ice
~~~
Practice · at most 60
Strike time / weakness
~~~
9  ice
11  fire
21  fire
31  fire
44  ice
50  lightning
58  fire
~~~

## Guard
Forge credit: 58. Price: 2 × ticks + bonus + 56 − cooldown.
Raid 1 · at least 140
Strike time / weakness
~~~
4  ice
10  ice
16  lightning
18  lightning
19  lightning
22  lightning
44  ice
53  lightning
55  lightning
~~~
Raid 2 · at least 120
Strike time / weakness
~~~
1  lightning
8  lightning
10  fire
14  lightning
26  lightning
33  lightning
40  ice
54  fire
55  fire
~~~
Practice · at most 100
Strike time / weakness
~~~
10  ice
28  fire
48  fire
51  fire
61  ice
64  fire
74  ice
~~~
