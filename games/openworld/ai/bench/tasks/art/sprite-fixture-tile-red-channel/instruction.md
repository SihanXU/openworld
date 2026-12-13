# Draw the fixture: red channel

The game needs a 16x16 pixel picture of **red channel** (type `fixture/sacred/red_channel`: fixture > sacred; tags: stone, readable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture fills one tile at most.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> a narrow gutter cut across a flagstone floor, dark red standing in it; its patterns repeat every 8 pixels so the

> Chapter 2's small pictures (docs/chapter-2.md): its story items' icons (16x16) and two fixtures, the broken Scourging
> Post of the Pillar Yard (16x32) and the undercroft's red channel (a 16x16 floor tile, seamless left to right).
>
> Each is drawn from shapes in a few shades and given the item icons' dark outline afterwards.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/red-channel.png`, or to `out/red-channel.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x16 pixels, between 19 and 215 of them drawn, 2 to 11 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
