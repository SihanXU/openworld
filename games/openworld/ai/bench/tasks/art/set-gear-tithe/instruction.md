# Tithe Riders (4 pictures)

Players find the pieces of Tithe Riders separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`tithe`; its look: ochre)

The set's colours, as its definition gives them: main #c0993c, its shade #5a4220, trim #a23a3a, highlight #ecd8a0, with an outline darker than the shade.

## Pictures to draw

- `out/head.png`: Tithe Rider's Hood (hood, worn on the head). An ochre riding hood, the Church's seal of the five wounds on the brow. The riders took the Vale's tithe to the Holy City twice a year, and on the Chaff Road they were feared more than wolves. The carts stopped coming three seasons ago. This rider was on the last of them.
- `out/shoulders.png`: Tithe Rider's Mantle (cloak, worn on the shoulders). A riding mantle weighted at the hem with lead shot, so that the wind on the flats would not lift it. Whoever wore it lay down beside an empty cart, facing the way the cart had come.
- `out/hands.png`: Tithe Rider's Bracers (gloves, worn on the hands). Leather bracers scored by bowstrings. A rider of the tithe carried a short bow and a writ. The writ was shown first, and the bow was seldom needed. ALL THAT COMES INTO THE VALE IS WEIGHED.
- `out/feet.png`: Tithe Rider's Boots (boots, worn on the feet). Riding boots crusted white to the knee. Their rider walked the last of the way across the salt, the horse gone or eaten. The spurs are still bright.

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
