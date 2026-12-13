# Draw a set: Cauliflower (3 pictures)

The game's farm shows a crop on its tile in three pictures, one for each stage of its growth: `sprout`, `young`, `ripe`. Draw the three for **Cauliflower** (type `fixture/crop/cauliflower`). Each is 16x24 pixels: the plant is rooted at the middle of the bottom edge, the base of its tile, and grows up over the tile behind it.

The authors drew this crop as one of their sprawling crops: its sprout and its young plant have that habit, and its ripe plant shows its own produce.

The pictures, and what each is:

- `out/sprout.png`: a short two-leaf lime-green sprout.
- `out/young.png`: low curling moss-green vine with three broad lobed leaves, no fruit.
- `out/ripe.png`: the young plant carrying its produce: a pale head between two leaves, #f6f2e4 in the light and #ccc4ac in the shade, with #5c9646 for its accent, rimmed in a dark ink.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other crops, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x24 pixels with 16 to 228 of them drawn. Then they are held to each other: a shared palette (at most 20 colours over the set), pictures that follow one another overlapping by at least 0.16 and changing in drawn area within a stated range, and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
