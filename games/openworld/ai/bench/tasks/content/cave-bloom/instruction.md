# Cave Bloom

I can pick herbs before I enter the cave, but I won't know which tunnel is open until I'm inside. Pack my medicine and mark when to drink it. I need to walk out under my own power.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  5  1  1
rose  5  3  5
moss  2  3  2
thorn  3  4  5
reed  7  1  4
ash  3  4  5
~~~
Start each route at 17 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 8.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
6  5  10  10  10  3  6  9
9  12  7  10  7  4  8  10
~~~
