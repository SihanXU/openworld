# Firstlight Watch (6 pictures)

Players find the pieces of Firstlight Watch separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`watch`; its look: woad)

The set's colours, as its definition gives them: main #4a6290, its shade #2b3550, trim #878d97, highlight #d9cfb6, with an outline darker than the shade.

## Pictures to draw

- `out/head.png`: Watch Kettle Hat (helmet, worn on the head). An iron kettle hat, its brim beaten out where something struck it. Firstlight keeps eleven of these and lends them to whoever stands the night watch that year.
- `out/shoulders.png`: Militia Pauldrons (pauldrons, worn on the shoulders). Pauldrons of boiled leather over an iron plate, the straps renewed many times. The Watch had more men once. These belonged to one of them.
- `out/body.png`: Rowan's Old Hauberk (breastplate, worn on the body). Rowan wore this in the Watch for twenty years, and took it off the spring his knee would not bend. The rings at the left side are newer than the rest.
- `out/hands.png`: Watch Gauntlets (gloves, worn on the hands). Leather gauntlets with iron knuckle plates, sized large so that any hand will do. The Watch does not choose its hands.
- `out/waist.png`: Watch Belt (belt, worn on the waist). A wide belt with a hook for a lantern and a ring for a horn. The horn is long gone; the lantern hook is worn bright.
- `out/feet.png`: Watch Boots (boots, worn on the feet). Boots greased against the river damp. One of the Watch walks the bank from dusk to the bell, and back again.

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
