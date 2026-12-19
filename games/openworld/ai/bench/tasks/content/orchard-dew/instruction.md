# Orchard Dew

I can carry three little bottles up the ladder. Pick the mixtures and tell me when to take them so the spray won't get the better of me in either orchard.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  1  4  4
rose  8  3  5
moss  4  2  1
thorn  1  2  4
reed  2  0  3
ash  1  2  5
~~~
Start each route at 22 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 12.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
10  7  9  4  5  9  6  12
9  8  11  10  11  8  10  11
~~~
