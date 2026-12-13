# Draw the skill emblem: Gate of the Styx

The game needs a 64x64 pixel emblem for the skill **Gate of the Styx** (`gate-of-the-styx`; assassin > necromancer > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Ultimate: The gate of the Styx opens beside you: every foe within 3 cells is struck (×1.0) and poisoned, and two guards of hell step out to fight at your side for 40 s. Cooldown 60 s.

What the authors meant the emblem to show:

> Gate of the Styx: a dark arch of stone, the river's green-red light within, eyes looking out

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/gate-of-the-styx.png`, or to `out/gate-of-the-styx.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
