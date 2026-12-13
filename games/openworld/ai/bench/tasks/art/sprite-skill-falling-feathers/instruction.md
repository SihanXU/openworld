# Draw the skill emblem: Ten Thousand Feathers

The game needs a 64x64 pixel emblem for the skill **Ten Thousand Feathers** (`falling-feathers`; ranger > skirmisher > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Ultimate: Arrows fall like feathers on the 5×5 round you, once a second for 5 s (×0.6 each); for those 5 s you dodge 30% more and move 20% faster. Cooldown 42 s.

What the authors meant the emblem to show:

> Ten Thousand Feathers: a sky-blue cloud, white feathers falling from it thick as arrows

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/falling-feathers.png`, or to `out/falling-feathers.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
