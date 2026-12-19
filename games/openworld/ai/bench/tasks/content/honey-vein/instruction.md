# Honey Vein

The bees don't all sting at once. I wasted most of my medicine at the entrance last time and nearly collapsed on the way back. Can you spread the doses out for me?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  3  3  3
rose  3  2  4
moss  1  4  2
thorn  2  2  2
reed  3  0  4
ash  5  2  5
~~~
Start each route at 18 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 9.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
4  3  7  11  9  6  4  8
12  9  12  5  12  3  5  9
~~~
