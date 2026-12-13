# Draw the fixture: weapon rack

The game needs a 32x32 pixel picture of **weapon rack** (type `fixture/furniture/rack/arms`: fixture > furniture > rack; tags: wooden, flammable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> The watch's weapon rack (docs/release-1.md): a rack of the pack's orange wood with two spears and a sword stood in
> it and a round shield hung on its end. 32x32, its foot on the cell's bottom. (The watch house and the drill yard drew
> the camp's cooking rack, pot and all, until 2026-10-21.)

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/arms-rack.png`, or to `out/arms-rack.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
