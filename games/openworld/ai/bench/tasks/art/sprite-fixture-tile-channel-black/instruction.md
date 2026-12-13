# Draw the fixture: black channel

The game needs a 16x16 pixel picture of **black channel** (type `fixture/sacred/red_channel/black`: fixture > sacred > red_channel). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture fills one tile at most.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/channel-black.png`, or to `out/channel-black.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x16 pixels, between 19 and 215 of them drawn, 2 to 11 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
