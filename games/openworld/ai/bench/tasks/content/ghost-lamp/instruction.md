# Ghost Lamp

The lamp eats a little of my health as I go. Once the ghosts show up there’s no time to read labels. Give me two brews and mark the stops where I should take them.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  4  3  4
rose  8  3  4
moss  8  3  3
thorn  6  4  5
reed  4  2  4
ash  5  2  4
~~~
Start each route at 19 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 8.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
10  8  12  8  11  3  7  6
11  11  8  7  9  3  11  11
~~~
