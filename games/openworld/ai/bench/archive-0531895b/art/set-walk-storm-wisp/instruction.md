# Draw a set: storm wisp (16 pictures)

The game moves a creature over its tiles with a sheet of sixteen 16x16 frames: four directions (`down` is facing the viewer, `up` is seen from behind, `left`, `right`), and for each the four steps of its walk, played in a loop. Draw the sixteen for the **storm wisp** (type `actor/creature/wisp`).

From the authors' notes where they drew it:

> A ball of lightning with a crackling tail. It floats: no walk, a slow rise and fall, and its tail crackles anew every frame. A spark leaps off it, here or there. Two dark eyes look where it goes (none seen from behind, one from its side).

The pictures, and what each is:

- `out/down-1.png`: facing the viewer, step 1 of 4
- `out/down-2.png`: facing the viewer, step 2 of 4
- `out/down-3.png`: facing the viewer, step 3 of 4
- `out/down-4.png`: facing the viewer, step 4 of 4
- `out/up-1.png`: seen from behind, step 1 of 4
- `out/up-2.png`: seen from behind, step 2 of 4
- `out/up-3.png`: seen from behind, step 3 of 4
- `out/up-4.png`: seen from behind, step 4 of 4
- `out/left-1.png`: facing left, step 1 of 4
- `out/left-2.png`: facing left, step 2 of 4
- `out/left-3.png`: facing left, step 3 of 4
- `out/left-4.png`: facing left, step 4 of 4
- `out/right-1.png`: facing right, step 1 of 4
- `out/right-2.png`: facing right, step 2 of 4
- `out/right-3.png`: facing right, step 3 of 4
- `out/right-4.png`: facing right, step 4 of 4

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other creatures, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 40 to 197 of them drawn. Then they are held to each other: a shared palette (at most 12 colours over the set), pictures that follow one another overlapping by at least 0.63 and changing in drawn area within a stated range, and no two pictures that follow one another the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
