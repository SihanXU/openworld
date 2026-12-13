# Draw the fixture: binding sigil

The game needs a 16x16 pixel picture of **binding sigil** (type `fixture/hazard/binding_sigil`: fixture > hazard; tags: hazard, holy). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture fills one tile at most.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> What the advancements' skills lay on the ground (docs/advancement.md, content advancement.ts HAZARDS): a Necromancer's
> miasma, a Trapper's snare, spikes and blast trap, a Pyromancer's wall of flame, a Cryomancer's frozen ground, an
> assassin's caltrops, a Demon Hunter's binding sigil, and holy ground (the Dawnbringer's once; no skill lays it now),
> 16×16, lying flat under whoever walks into them. (The briar line's picture is the White Knight's own briars.)

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/binding-sigil.png`, or to `out/binding-sigil.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 16x16 pixels, between 19 and 215 of them drawn, 2 to 11 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
