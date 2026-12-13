# Draw the fixture: fish-drying rack

The game needs a 32x32 pixel picture of **fish-drying rack** (type `fixture/furniture/rack/fish`: fixture > furniture > rack; tags: wooden, flammable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> The forest's flanks' own pictures (docs/chapter-1.md §15, docs/release-1.md): what the pack has none of.
>
> - The Charcoal Dell: the soot a kiln breathes onto the ground before its mouth, a soft dark apron over the earth
> (48x32; the ground's `ash` was a hard square under grey tufts).
> - The Reed Bend: the fisher's nets hung to dry on a pole between two posts (32x32; the camp's cooking rack stood in
> for them, pot and all), her rack of fish drying (32x32), and reeds as reeds, clumps of cattails, four of them
> (16x24 each; the pack's grass tufts stood in for them).
> - The ground of a bank: sand and mud as the pack's dirt road is drawn on grass, its 47 pieces recoloured, so a beach
> or a mud flat has soft edges on the grass round it (both were hard squares).

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/fish-rack.png`, or to `out/fish-rack.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
