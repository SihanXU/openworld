# Rules a program checks: The Pilgrims Before

The 6 pictures are `out/head.png`, `out/feet.png`, `out/waist.png`, `out/hands.png`, `out/shoulders.png`, `out/body.png`. A program holds each of them, and then the set as a whole, to the rules below before a reviewer sees them. The numbers bound the game's own pictures of this kind (gear).

## Each picture

- File: 8-bit RGBA PNG, not interlaced. A pixel-art record (`out/<name>.json`, see `ART.md`) is read where there is no PNG of that name.
- Size: exactly 16x16 pixels, every picture.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 27 and 223 of the 256 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 3 and 6 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 90% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

## The pictures against each other

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: head at least 90%, feet at least 90%, waist at least 90%, hands at least 90%, shoulders at least 90%, body at least 90%. All the pictures together use at most 6 colours.
- Distinct: any two pictures of the set differ in at least 23 of the 256 pixels.
