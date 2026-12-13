# Draw a set: Carrot (3 pictures)

The game's farm shows a crop on its tile in three pictures, one for each stage of its growth: `sprout`, `young`, `ripe`. Draw the three for **Carrot** (type `fixture/crop/carrot`). Each is 16x24 pixels: the plant is rooted at the middle of the bottom edge, the base of its tile, and grows up over the tile behind it.

The pictures, and what each is:

- `out/sprout.png`: two tiny light-green leaves.
- `out/young.png`: a small fan of feathery teal-moss leaves with no visible root.
- `out/ripe.png`: a fuller irregular fan of serrated leaves above one stout orange carrot shoulder peeking out of the ground, not a whole floating root.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other crops, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x24 pixels with 16 to 228 of them drawn. Then they are held to each other: a shared palette (at most 20 colours over the set), pictures that follow one another overlapping by at least 0.16 and changing in drawn area within a stated range, and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
