# Thaw Tea

The ice is breaking up and the crossing changes every morning. We boil the tea at home. I need to know which flasks to fill and when to open them on the ice.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  1  0  2
rose  3  1  1
moss  4  3  3
thorn  2  0  5
reed  6  1  1
ash  2  3  5
~~~
Start each route at 15 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 12.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
9  8  8  10  4  6  8  3
5  9  12  3  8  3  10  11
~~~
