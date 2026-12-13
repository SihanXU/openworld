# Draw the fixture: one of the Standing

The game needs a 16x26 pixel picture of **one of the Standing** (type `fixture/remains/standing`: fixture > remains; tags: readable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is one tile wide and 26 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> One of the Standing on the salt (16x26): a person gone to salt and dust, standing still, crumbling at the feet.

> Chapter 3's small pictures (docs/chapter-3.md): its story items' icons (16x16) and its fixtures, the Vale's dead wheat (the ripe
> wheat's layout, grey and bowed), Fairweight's great scale (three cells wide, its beam and pans drawn above its base row), the Church's black weight, the Standing on the salt
> (three figures of salt and dust), a heap of grain-dust, the great pan hanging over the Scale Floor (two cells wide), the
> wayside scale at the crossroads, a salt pan (a floor tile, seamless), the Black Balance's ledger on its stand.
>
> Each is drawn from shapes in a few shades and given the pack's dark outline afterwards.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/standing-a.png`, or to `out/standing-a.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x26 pixels, between 85 and 374 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
