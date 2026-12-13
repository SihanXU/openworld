# Draw the fixture: millstone

The game needs a 32x32 pixel picture of **millstone** (type `fixture/machine/millstone`: fixture > machine; tags: stone, station:mill). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> Tam's watermill at Millbrook (docs/release-1.md; the pack has no mill): its wheel, and the millstones it turns.
>
> The wheel (48x48, a prefab three cells square stood in the race against the mill's west wall): weathered boards
> in the inn's timber, seen face on, a back rim a little behind the front one, eight spokes to the hub, twelve
> paddles round the rim, the axle into the wall, its lowest paddles in the race and the water breaking white
> round them.
> The millstones (32x32, a prefab two cells square on the mill's floor): the bed stone on its timber frame, the
> runner on it with the eye in its middle, the hopper over it on its post, a spill of flour.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/millstone.png`, or to `out/millstone.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
