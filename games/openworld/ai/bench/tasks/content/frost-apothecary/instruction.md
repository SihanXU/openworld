# Two Harvests

The same leaf tastes different after the first frost. Our ferryman can follow one set of marks on the medicine case, and I won't be there to change them. Can you find a recipe and timing that get him home with either harvest?

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.
Use the same A, B and doses for all three routes. The harvest affects all herb stats.

## Before frost

## Apothecary notes
A and B are arrays of two herb names each. Use four different herbs. Add the two rows for each brew. Write doses as eight characters from A, B and - (skip), one per round. Drink exactly three times, including both brews.
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  3  3  3
rose  5  1  5
moss  4  0  5
thorn  1  0  4
reed  2  2  3
ash  4  3  3
~~~
Start each route at 24 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 8.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
8  10  7  7  5  8  8  11
7  4  6  3  9  6  9  12
~~~

## After frost
Herb / immediate healing / healing per pulse / toxicity
~~~
mint  3  4  3
rose  3  1  5
moss  6  3  2
thorn  6  3  3
reed  2  4  4
ash  7  3  4
~~~
Start each route at 18 HP and zero toxicity. HP caps at 30. Toxicity must never exceed 9.
At the start of a round, every dose from the previous two rounds gives one healing pulse. Toxicity falls by 2, down to zero. Then drink as scheduled, adding the immediate healing plus 1 HP and the full toxicity. Take damage last. Stay above zero and finish with at least 5 HP.
Damage by round, one route per row
~~~
7  7  7  12  7  10  4  5
~~~
