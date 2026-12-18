# The Restless (3 pictures)

Players find the pieces of The Restless separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`restless`)

The set's colours, as its definition gives them: main #b8c8d8, its shade #5a6878, trim #c8a860, highlight #eef4fa, with an outline darker than the shade.

## Pictures to draw

- `out/neck.png`: Locket of the Restless (amulet, worn on the neck). A tin locket taken from a niche, a curl of hair inside gone the colour of dust. The brothers who lay the dead in say its owner's was the first voice they learned to tell apart.
- `out/ear.png`: Restless Earring (earring, worn on the ear). An earring of white glass from the catacombs. It is cold even after it has been held a while, and in a quiet room it can be heard, very faintly, asking.
- `out/ring.png`: Ring of the Niches (ring, worn on the ring). A ring found on a hand in the catacombs, the fingers curled round it so long that it would not come away. Engraved inside: HOW LONG. It was engraved after.

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
