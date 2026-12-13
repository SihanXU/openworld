# Draw the skill emblem: Mend

The game needs a 64x64 pixel emblem for the skill **Mend** (`mend`; survival). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Restore 30% of your max health at once. Cooldown 30 s.

What the authors meant the emblem to show:

> Mend: a green cross that glows, sparkles rising

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/mend.png`, or to `out/mend.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
