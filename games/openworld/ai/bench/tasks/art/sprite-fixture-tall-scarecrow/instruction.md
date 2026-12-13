# Draw the fixture: scarecrow

The game needs a 16x32 pixel picture of **scarecrow** (type `fixture/scarecrow`: fixture; tags: straw, cloth, wooden, flammable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is one tile wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> A scarecrow over Firstlight's fields (docs/release-1.md): a straw hat, a burlap head with a stitched face, a patched
> shirt on a crossbar with straw for hands, on a pole in a little mound. 16x32, its foot on the cell's bottom. (It was
> drawn as the training dummy until 2026-10-21: two things, one picture.)

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/scarecrow.png`, or to `out/scarecrow.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x32 pixels, between 104 and 460 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
