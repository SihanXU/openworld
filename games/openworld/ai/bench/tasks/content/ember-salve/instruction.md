# Ember Salve

The heat comes in waves. If I take the strong stuff too often I get sick before the next pour. Give me a dosing plan I can follow at either furnace.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  3  0  1
rose  3  0  1
moss  6  3  4
thorn  2  1  5
reed  4  0  5
ash  4  2  5
~~~
Start each route at 23 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 12.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
3  9  8  12  9  5  8  5
7  12  5  5  11  7  9  9
~~~
