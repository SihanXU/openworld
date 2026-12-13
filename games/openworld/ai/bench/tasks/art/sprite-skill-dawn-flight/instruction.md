# Draw the skill emblem: Dawn Flight

The game needs a 64x64 pixel emblem for the skill **Dawn Flight** (`dawn-flight`; ranger > hunter > mastery). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Ultimate: The birds of the forest sea rise like clouds at dawn and fall on your foes: every foe within 4 cells is struck (×1.5) and made your prey for 10 s. Cooldown 42 s.

What the authors meant the emblem to show:

> Dawn Flight: a flock bursting up out of the forest at dawn, each bird lit pink beneath, the sun's rays behind them

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/dawn-flight.png`, or to `out/dawn-flight.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
