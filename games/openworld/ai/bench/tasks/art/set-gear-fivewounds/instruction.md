# Five Wounds (3 pictures)

Players find the pieces of Five Wounds separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`fivewounds`)

The set's colours, as its definition gives them: main #e2c070, its shade #7a4a1e, trim #a23a3a, highlight #fff2c0, with an outline darker than the shade.

## Pictures to draw

- `out/neck.png`: Amulet of the Five Wounds (amulet, worn on the neck). Five garnets set in a ring of tin, one for each wound of the First Martyr. Pilgrims are given one at the Ford. This one came back from the road on someone else's neck.
- `out/ear.png`: Star-glass Earring (earring, worn on the ear). A bead of the clear glass astronomers grind their lenses from. Held to the eye at night, it shows two stars where there is one.
- `out/ring.png`: Surveyor's Ring (ring, worn on the ring). A brass ring with a notch filed in it, for sighting a star's height against the thumb. Nessa wore it until she had worn the notch too deep to use.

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
