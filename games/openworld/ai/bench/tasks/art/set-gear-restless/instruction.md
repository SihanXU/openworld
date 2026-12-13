# Draw a set: The Restless (3 pictures)

The game needs a 16x16 pixel icon for each of the 3 pieces of the gear set **The Restless** (`restless`). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #b8c8d8, its shade #5a6878, trim #c8a860, highlight #eef4fa, with an outline darker than the shade.

The pictures, and what each is:

- `out/neck.png`: Locket of the Restless (amulet, worn on the neck). A tin locket taken from a niche, a curl of hair inside gone the colour of dust. The brothers who lay the dead in say its owner's was the first voice they learned to tell apart.
- `out/ear.png`: Restless Earring (earring, worn on the ear). An earring of white glass from the catacombs. It is cold even after it has been held a while, and in a quiet room it can be heard, very faintly, asking.
- `out/ring.png`: Ring of the Niches (ring, worn on the ring). A ring found on a hand in the catacombs, the fingers curled round it so long that it would not come away. Engraved inside: HOW LONG. It was engraved after.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
