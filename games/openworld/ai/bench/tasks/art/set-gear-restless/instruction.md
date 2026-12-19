# The Restless (3 pictures)

Players find the pieces of The Restless separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`restless`)

The set's colours, as its definition gives them: main #b8c8d8, its shade #5a6878, trim #c8a860, highlight #eef4fa, with an outline darker than the shade.

## Pictures to draw

- `out/neck.png`: Locket of the Restless (amulet, worn on the neck). A tin locket taken from a niche, a curl of hair inside gone the colour of dust. The brothers who lay the dead in say its owner's was the first voice they learned to tell apart.
- `out/ear.png`: Restless Earring (earring, worn on the ear). An earring of white glass from the catacombs. It is cold even after it has been held a while, and in a quiet room it can be heard, very faintly, asking.
- `out/ring.png`: Ring of the Niches (ring, worn on the ring). A ring found on a hand in the catacombs, the fingers curled round it so long that it would not come away. Engraved inside: HOW LONG. It was engraved after.

## What to submit

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

## Pixel requirements

- Size: exactly 16x16 pixels, every picture.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 27 and 223 of the 256 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 3 and 6 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 90% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

### Across the set

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: neck at least 90%, ear at least 90%, ring at least 90%. All the pictures together use at most 6 colours.
- Distinct: any two pictures of the set differ in at least 23 of the 256 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
