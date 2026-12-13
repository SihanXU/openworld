# Draw the fixture: a robe on a pole

The game needs a 16x32 pixel picture of **a robe on a pole** (type `fixture/sacred/robe_pole`: fixture > sacred; tags: cloth, wooden, readable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is one tile wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> A pilgrim's grave on the White Stair (16x32): a white robe hung by its shoulders from a pole and crossbar over a low chalk mound, its hem stirring.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/robe-pole.png`, or to `out/robe-pole.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x32 pixels, between 104 and 460 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
