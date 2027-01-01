# Draw the skill emblem: Confess

The game needs a 64x64 pixel emblem for the skill **Confess** (`confess`; cleric > inquisitor > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Every foe within 3 cells is struck (×0.8) and forced to its knees for 2 s. Cooldown 20 s.

What the authors meant the emblem to show:

> Confess: a figure forced to its knees, the weight of judgement pressing down

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/confess.png`, or to `out/confess.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
