# Cauliflower (3 pictures)

I want to tell when my cauliflower is ready to harvest just by looking at the field. Draw three 16×24 stages for `fixture/crop/cauliflower`. Keep the roots centered on the bottom edge as the plant grows up over the tile behind it.

## Pictures to draw

- `out/sprout.png`: a short two-leaf lime-green sprout.
- `out/young.png`: low curling moss-green vine with three broad lobed leaves, no fruit.
- `out/ripe.png`: the young plant carrying its produce: a pale head between two leaves, #f6f2e4 in the light and #ccc4ac in the shade, with #5c9646 for its accent, rimmed in a dark ink.

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x24 pixels with 16 to 228 of them drawn. Then they are held to each other: a shared palette (at most 20 colours over the set), pictures that follow one another overlapping by at least 0.16 and changing in drawn area within a stated range, and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
