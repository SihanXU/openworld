# Draw a set: Ashguard (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **Ashguard** (`ashguard`; its look: charcoal). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #6b6b72, its shade #36363e, trim #d9692a, highlight #b9b4ad, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Ashguard Helm (helmet, worn on the head). An iron helm with a leather curtain at the neck against falling ash. Emberfall's carters wore these over the pass to the March, when there were carts.
- `out/shoulders.png`: Ashguard Pauldrons (pauldrons, worn on the shoulders). Pauldrons blackened in the forge and never polished. Garrick's grandfather made the pattern, so that soot would not show on them.
- `out/body.png`: Ashguard Plate (breastplate, worn on the body). Iron plate, dark grey, the ash ground into it. Emberfall sold its iron to the Church's garrison for two hundred years, and kept the worst of it to armour its own.
- `out/hands.png`: Ashguard Gauntlets (gloves, worn on the hands). Gauntlets lined with felt, for holding a cart's iron rim on the frozen pass. The palms are worn smooth by the cold, not by fire.
- `out/waist.png`: Ashguard Belt (belt, worn on the waist). A thick belt with an iron ring for a drag-chain. Going down, the carters chained themselves to their carts: if a cart went over the edge, its carter went with it, and the cart was found.
- `out/feet.png`: Ashguard Greaves (boots, worn on the feet). Iron greaves over boots soled with nails for the ice. Since the dragon came down, Garrick has made no more of them than will hang on his wall.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
