# Draw a set: Tithe Riders (4 pictures)

The game needs a 16x16 pixel icon for each of the 4 pieces of the gear set **Tithe Riders** (`tithe`; its look: ochre). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #c0993c, its shade #5a4220, trim #a23a3a, highlight #ecd8a0, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Tithe Rider's Hood (hood, worn on the head). An ochre riding hood, the Church's seal of the five wounds on the brow. The riders took the Vale's tithe to the Holy City twice a year, and on the Chaff Road they were feared more than wolves. The carts stopped coming three seasons ago. This rider was on the last of them.
- `out/shoulders.png`: Tithe Rider's Mantle (cloak, worn on the shoulders). A riding mantle weighted at the hem with lead shot, so that the wind on the flats would not lift it. Whoever wore it lay down beside an empty cart, facing the way the cart had come.
- `out/hands.png`: Tithe Rider's Bracers (gloves, worn on the hands). Leather bracers scored by bowstrings. A rider of the tithe carried a short bow and a writ. The writ was shown first, and the bow was seldom needed. ALL THAT COMES INTO THE VALE IS WEIGHED.
- `out/feet.png`: Tithe Rider's Boots (boots, worn on the feet). Riding boots crusted white to the knee. Their rider walked the last of the way across the salt, the horse gone or eaten. The spurs are still bright.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
