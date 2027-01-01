# Draw a set: Wheat (3 pictures)

The game's farm shows a crop on its tile in three pictures, one for each stage of its growth: `sprout`, `young`, `ripe`. Draw the three for **Wheat** (type `fixture/crop/wheat`). Each is 16x24 pixels: the plant is rooted at the middle of the bottom edge, the base of its tile, and grows up over the tile behind it.

What the authors wrote where they drew it:

> Wheat's three stages (docs/release-1.md), drawn as the illustrated crops are cut (lsw/Crops/<crop>/, 16x24, rooted at
> the tile's base, docs/crop-art.md): a tuft of shoots, a stand of green blades, ripe gold heads nodding on thin stalks.
> The pack has no wheat: the game drew it as the camp sheet's kindling until 2026-10-21. What has body (a blade, an
> ear) is outlined; a stalk is a single pixel drawn under it, never outlined, so a stand reads as many thin stems.

The pictures, and what each is:

- `out/sprout.png`: a tuft of shoots
- `out/young.png`: a stand of green blades
- `out/ripe.png`: ripe gold heads nodding on thin stalks

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other crops, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x24 pixels with 16 to 228 of them drawn. Then they are held to each other: a shared palette (at most 20 colours over the set), pictures that follow one another overlapping by at least 0.16 and changing in drawn area within a stated range, and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
