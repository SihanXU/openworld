# Draw the skill emblem: Army of the Dead

The game needs a 64x64 pixel emblem for the skill **Army of the Dead** (`army-of-the-dead`; assassin > necromancer > path). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Ultimate: The ground opens round you: every foe within 2 cells is struck (×0.6) and poisoned, and four skeletons climb out to fight at your side for 30 s. Cooldown 50 s.

What the authors meant the emblem to show:

> Army of the Dead: three skulls rising out of the ground, the middle one foremost, their eyes green

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/army-of-the-dead.png`, or to `out/army-of-the-dead.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
