# Five Wounds (3 pictures)

Players find the pieces of Five Wounds separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`fivewounds`)

The set's colours, as its definition gives them: main #e2c070, its shade #7a4a1e, trim #a23a3a, highlight #fff2c0, with an outline darker than the shade.

## Pictures to draw

- `out/neck.png`: Amulet of the Five Wounds (amulet, worn on the neck). Five garnets set in a ring of tin, one for each wound of the First Martyr. Pilgrims are given one at the Ford. This one came back from the road on someone else's neck.
- `out/ear.png`: Star-glass Earring (earring, worn on the ear). A bead of the clear glass astronomers grind their lenses from. Held to the eye at night, it shows two stars where there is one.
- `out/ring.png`: Surveyor's Ring (ring, worn on the ring). A brass ring with a notch filed in it, for sighting a star's height against the thumb. Nessa wore it until she had worn the notch too deep to use.

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
