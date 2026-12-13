# Draw the skill emblem: Blood for Blood

The game needs a 64x64 pixel emblem for the skill **Blood for Blood** (`blood-for-blood`; cleric > avenger > path). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: At half health or less: damage +10%, and each blow that lands draws back 2.

What the authors meant the emblem to show:

> Blood for Blood: two drops of blood turning one into the other, arrows round them

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/blood-for-blood.png`, or to `out/blood-for-blood.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
