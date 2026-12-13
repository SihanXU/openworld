# Draw the skill emblem: Day of Wrath

The game needs a 64x64 pixel emblem for the skill **Day of Wrath** (`dies-irae`; cleric > inquisitor > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Capstone: A branded foe below a fifth of its health is slain by your next blow (a boss is struck 50% harder instead).

What the authors meant the emblem to show:

> Day of Wrath: a skull split by a falling sword, fire about it

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/dies-irae.png`, or to `out/dies-irae.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
