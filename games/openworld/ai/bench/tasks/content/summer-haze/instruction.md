# Summer Haze

The heat gets worse just when we start the climb. A brew that kicks in a little later might help. Can you pack something that works on both paths without making me sick?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  2  0  4
rose  8  1  5
moss  4  1  1
thorn  7  1  1
reed  7  0  5
ash  1  2  5
~~~
Start each route at 21 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 12.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
8  8  9  10  10  8  7  3
7  11  11  4  10  8  11  7
~~~
