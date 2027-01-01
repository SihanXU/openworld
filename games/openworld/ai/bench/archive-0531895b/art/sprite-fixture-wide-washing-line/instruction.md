# Draw the fixture: washing line

The game needs a 64x32 pixel picture of **washing line** (type `fixture/furniture/washing_line`: fixture > furniture; tags: cloth, flammable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 4 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> Firstlight's washing line (docs/release-1.md), put together from the pack's own pieces: the element sheet draws a
> line on two posts (3x2) and, beside it, two lengths of that line with laundry pegged on them, a blue shirt, a red
> cloth. The line is the left post, the two lengths of laundry, the right post: 64x32, its foot on the cell's bottom.
> (The game drew the bare posts alone until 2026-10-21, and the loom with them: tools/src/art/loom.ts.)

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/washing-line.png`, or to `out/washing-line.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 64x32 pixels, between 488 and 1843 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
