# Tithe Riders (4 pictures)

Players find the pieces of Tithe Riders separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`tithe`; its look: ochre)

The set's colours, as its definition gives them: main #c0993c, its shade #5a4220, trim #a23a3a, highlight #ecd8a0, with an outline darker than the shade.

## Pictures to draw

- `out/head.png`: Tithe Rider's Hood (hood, worn on the head). An ochre riding hood, the Church's seal of the five wounds on the brow. The riders took the Vale's tithe to the Holy City twice a year, and on the Chaff Road they were feared more than wolves. The carts stopped coming three seasons ago. This rider was on the last of them.
- `out/shoulders.png`: Tithe Rider's Mantle (cloak, worn on the shoulders). A riding mantle weighted at the hem with lead shot, so that the wind on the flats would not lift it. Whoever wore it lay down beside an empty cart, facing the way the cart had come.
- `out/hands.png`: Tithe Rider's Bracers (gloves, worn on the hands). Leather bracers scored by bowstrings. A rider of the tithe carried a short bow and a writ. The writ was shown first, and the bow was seldom needed. ALL THAT COMES INTO THE VALE IS WEIGHED.
- `out/feet.png`: Tithe Rider's Boots (boots, worn on the feet). Riding boots crusted white to the knee. Their rider walked the last of the way across the salt, the horse gone or eaten. The spurs are still bright.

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

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: head at least 90%, shoulders at least 90%, hands at least 90%, feet at least 90%. All the pictures together use at most 6 colours.
- Distinct: any two pictures of the set differ in at least 23 of the 256 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
