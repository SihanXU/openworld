# Winter Camp

Someone has to carry the medicine to camp. I need to survive the cold on the way and still be steady enough to light a fire when I get there.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  1  1  4
rose  5  4  3
moss  6  1  5
thorn  6  4  3
reed  3  1  3
ash  6  0  3
~~~
Start each route at 16 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 8.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
7  5  7  9  10  9  3  4
10  12  10  9  4  11  4  12
~~~
