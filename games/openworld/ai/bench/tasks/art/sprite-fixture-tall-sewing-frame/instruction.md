# Draw the fixture: a sewing frame

The game needs a 16x24 pixel picture of **a sewing frame** (type `fixture/craft/sewing_frame`: fixture > craft; tags: wooden, cloth, readable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is one tile wide and 24 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> Sister Agathe's frame (16x24): a robe of white linen stretched on a wooden frame, sewn to the waist, the rest pinned and loose; a needle hangs on its thread.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/sewing-frame.png`, or to `out/sewing-frame.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x24 pixels, between 78 and 345 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
