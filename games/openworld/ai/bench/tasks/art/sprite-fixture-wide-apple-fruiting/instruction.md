# Draw the fixture: apple tree in fruit

The game needs a 32x32 pixel picture of **apple tree in fruit** (type `fixture/orchard/apple_fruiting`: fixture > orchard; tags: fruiting). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/apple-fruiting.png`, or to `out/apple-fruiting.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
