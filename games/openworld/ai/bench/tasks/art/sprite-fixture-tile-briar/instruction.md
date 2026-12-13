# Draw the fixture: briar

The game needs a 16x16 pixel picture of **briar** (type `fixture/nature/briar`: fixture > nature; tags: plant, sharp, thorny, flammable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture fills one tile at most.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> Chapter 1's own small pixel art (docs/chapter-1.md): what the pack lacks, drawn by code in its style.
> - Fixtures/Chalk.png: four 16x16 chalk drawings on the ground (Pell's: the shrine stone, the barrow
> door, the bridge, the grey man at the flame);
> - Fixtures/Briar.png: a 16x16 hedge of thorns (the White Knight's kingdom; the bridge's stumps);
> - Items/CrownOfThorns.png, Items/WarmEmber.png, Items/NinthNail.png: 16x16 item icons.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/briar.png`, or to `out/briar.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x16 pixels, between 19 and 215 of them drawn, 2 to 11 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
