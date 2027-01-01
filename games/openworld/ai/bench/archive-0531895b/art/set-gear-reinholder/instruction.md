# Draw a set: Reinholder (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **Reinholder** (`reinholder`; its look: charcoal). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #4a4c56, its shade #23242a, trim #e6e2d8, highlight #8e92a0, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Reinholder's Helm (helmet, worn on the head). A closed helm of dark iron with a strip of white rag bound round it. The riders who kept the Ossuary with the Fourth Seal-bearer wore these. When he took up the reins they could not die either, and could not bear being kept. They asked to be nailed down.
- `out/shoulders.png`: Reinholder's Pauldrons (pauldrons, worn on the shoulders). Pauldrons of dark iron under rags that were white. A nail has been driven through each, into whatever lay beneath.
- `out/body.png`: Reinholder's Plate (breastplate, worn on the body). Dark plate with a white rag tied at the breast, where a knight wears a favour. The riders who rode with Death did not ride far. Death's horse would not go out, and neither would theirs.
- `out/hands.png`: Reinholder's Gauntlets (gloves, worn on the hands). Gauntlets worn smooth across the palms in two bands, where reins run. Whoever wore them held on to something for a very long time.
- `out/waist.png`: Reinholder's Girdle (belt, worn on the waist). An iron girdle hung with little bells, the bells of the pale horses. Their clappers have been taken out one by one, so that they would not ring.
- `out/feet.png`: Reinholder's Greaves (boots, worn on the feet). Greaves of dark iron, rusted to the knee: they stood in the ford a long time. The water there does not move, and neither did the one who wore them.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
