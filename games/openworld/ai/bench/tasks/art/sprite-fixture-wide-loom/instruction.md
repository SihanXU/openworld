# Draw the fixture: loom

The game needs a 32x32 pixel picture of **loom** (type `fixture/craft/loom`: fixture > craft; tags: wooden, flammable, station:loom). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> Cass's loom (docs/release-1.md): a frame loom in the pack's wood, its warp threads strung from the top beam, the
> heddle bar across them, and the cloth woven so far, blue with red stripes, rolled toward the front beam. 32x32,
> its foot on the cell's bottom. (The game drew the pack's bare washing-line posts for it until 2026-10-21.)

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/loom.png`, or to `out/loom.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
