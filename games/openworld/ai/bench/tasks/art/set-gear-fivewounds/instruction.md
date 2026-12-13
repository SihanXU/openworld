# Draw a set: Five Wounds (3 pictures)

The game needs a 16x16 pixel icon for each of the 3 pieces of the gear set **Five Wounds** (`fivewounds`). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #e2c070, its shade #7a4a1e, trim #a23a3a, highlight #fff2c0, with an outline darker than the shade.

The pictures, and what each is:

- `out/neck.png`: Amulet of the Five Wounds (amulet, worn on the neck). Five garnets set in a ring of tin, one for each wound of the First Martyr. Pilgrims are given one at the Ford. This one came back from the road on someone else's neck.
- `out/ear.png`: Star-glass Earring (earring, worn on the ear). A bead of the clear glass astronomers grind their lenses from. Held to the eye at night, it shows two stars where there is one.
- `out/ring.png`: Surveyor's Ring (ring, worn on the ring). A brass ring with a notch filed in it, for sighting a star's height against the thumb. Nessa wore it until she had worn the notch too deep to use.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
