# scarecrow

Firstlight needs a scarecrow in the fields. Give it a straw hat, a stitched burlap face and a patched shirt stretched across a crossbar. Straw sticks out for hands. Plant the pole in a little mound.

Draw a 16x32 pixel picture of **scarecrow** (type `fixture/scarecrow`: fixture; tags: straw, cloth, wooden, flammable). Each tile is 16 pixels square. Its picture is one tile wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## What to submit

Save one file, either `out/scarecrow.png` or `out/scarecrow.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

## Pixel requirements

- Size: exactly 16x32 pixels.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 104 and 460 of the 512 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 5 and 14 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 90% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- The thing is recognisable at this size without its name.
- It belongs with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
