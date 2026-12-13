# Draw the skill emblem: Arrow Rain

The game needs a 64x64 pixel emblem for the skill **Arrow Rain** (`arrow-rain`; ranger > profession). It is shown in the skill tree and on the skill bar: one bold emblem on a transparent ground.

What the skill does: Arrows fall on the 3×3 around the first foe ahead, once a second for 3 seconds (×0.6 each). Cooldown 20 s.

What the authors meant the emblem to show:

> Arrow Rain: arrows falling slant out of the sky

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other skill emblems of the game (other things, not this one). Write your picture to `out/arrow-rain.png`, or to `out/arrow-rain.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
