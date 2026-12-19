# Night Watch

Half the patrol gets the north wall and half gets the south. I need a single medicine card I can hand to everyone before we draw lots.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  1  0  1
rose  3  2  4
moss  7  0  2
thorn  8  1  4
reed  2  0  1
ash  1  3  4
~~~
Start each route at 18 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 9.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
11  3  8  4  4  4  4  6
9  7  12  7  4  12  3  3
~~~
