# Draw the skill emblem: Death Mark

The game needs a 64x64 pixel emblem for the skill **Death Mark** (`death-mark`; assassin > demonhunter > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Mark the nearest foe within 6 cells: it takes 30% more from you for 8 s; if it falls marked, every skill is ready again. Cooldown 20 s.

What the authors meant the emblem to show:

> Death Mark: a crimson brand: a ring, a cross through it, four barbs, the sign set on the marked

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/death-mark.png`, or to `out/death-mark.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
