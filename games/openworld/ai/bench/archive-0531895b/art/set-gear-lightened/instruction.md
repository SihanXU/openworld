# Draw a set: The Lightened (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **The Lightened** (`lightened`; its look: steelgrey). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #c8c6be, its shade #76746e, trim #9fb4bf, highlight #f6f6f2, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Lightened Kerchief (hat, worn on the head). A headscarf grey with dust, still knotted. It was lying where someone had stood on the salt for a long time. There was no one inside it.
- `out/shoulders.png`: Lightened Shawl (cloak, worn on the shoulders). A shawl worn thin at the shoulders by a basket's strap. The Lightened carried baskets in the dead fields day and night, and never set them down to rest. They did not need to.
- `out/body.png`: Lightened Smock (robe, worn on the body). A field smock, very light. Those found light at the scale went on growing lighter, and their clothes grew loose on them, and then the wind took the rest. The smock was what stayed.
- `out/hands.png`: Lightened Gloves (gloves, worn on the hands). Work gloves worn through at every fingertip. The Lightened worked until their hands went to dust inside them, and did not notice.
- `out/waist.png`: Lightened Cord (belt, worn on the waist). A cord tied round a waist that is no longer there, still in its knot. On the salt the wind blows from the Black Balance, and the Standing face into it.
- `out/feet.png`: Lightened Shoes (boots, worn on the feet). A pair of shoes set side by side on the salt, facing the Black Balance, as if someone had stepped out of them and gone on.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
