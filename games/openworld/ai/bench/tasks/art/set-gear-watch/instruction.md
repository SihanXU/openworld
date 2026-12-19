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

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: head at least 90%, shoulders at least 90%, body at least 90%, hands at least 90%, waist at least 90%, feet at least 90%. All the pictures together use at most 6 colours.
- Distinct: any two pictures of the set differ in at least 23 of the 256 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
