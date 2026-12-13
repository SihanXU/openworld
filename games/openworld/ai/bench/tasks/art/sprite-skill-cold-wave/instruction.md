# Draw the skill emblem: Cold Wave

The game needs a 64x64 pixel emblem for the skill **Cold Wave** (`cold-wave`; mage > cryomancer > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Cold rolls out from you: every foe within 3 cells is struck (×1.0) and frozen for 2 s. Cooldown 20 s.

What the authors meant the emblem to show:

> Cold Wave: rings of cold rolling out from a frozen heart, snow thrown off the outermost

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/cold-wave.png`, or to `out/cold-wave.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
