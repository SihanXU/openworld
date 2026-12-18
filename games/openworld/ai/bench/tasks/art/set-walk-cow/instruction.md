# cow (16 pictures)

Show the meadow cow's weight shifting as it walks. Draw the profile from the left and lift the body one pixel on the step.

The game moves a creature over its tiles with a sheet of sixteen 16x16 frames: four directions (`down` is facing the viewer, `up` is seen from behind, `left`, `right`), and for each the four steps of its walk, played in a loop. Draw the sixteen for the **cow** (type `actor/creature/animal/cow`).

## Pictures to draw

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

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 40 to 197 of them drawn. Then they are held to each other: a shared palette (at most 12 colours over the set), pictures that follow one another overlapping by at least 0.63 and changing in drawn area within a stated range, and no two pictures that follow one another the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
