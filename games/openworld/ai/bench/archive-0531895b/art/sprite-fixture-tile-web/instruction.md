# Draw the fixture: cobweb

The game needs a 16x16 pixel picture of **cobweb** (type `fixture/nature/web`: fixture > nature; tags: web, sticky, flammable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture fills one tile at most.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> The project's own icons for what only monsters leave (content drops.ts; 16x16, the pack's look: a dark outline, three
> tones and a highlight): a slime's gel, a spider's venom sac, a spectre's ectoplasm. Written as PNGs to
> public/assets/lsw/Items/.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/web.png`, or to `out/web.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x16 pixels, between 19 and 215 of them drawn, 2 to 11 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
