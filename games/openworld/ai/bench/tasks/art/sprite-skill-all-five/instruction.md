# Draw the skill emblem: All Five at Once

The game needs a 64x64 pixel emblem for the skill **All Five at Once** (`all-five`; cleric > avenger > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Ultimate: The Five fall at once on every foe within 4 cells: each is struck (×3, a sure critical), bleeds, and is held for 2 s. Cooldown 48 s.

What the authors meant the emblem to show:

> All Five at Once: a black sun, five lances of crimson driven out from it

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/all-five.png`, or to `out/all-five.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
