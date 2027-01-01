# Rules a program checks: a pan of the Black Balance

The picture is `out/hanging-pan.png`. A program holds it to the rules below before a reviewer sees it. The numbers bound the game's own pictures of this kind (fixture-wide).

## The picture

- File: 8-bit RGBA PNG, not interlaced. A pixel-art record (`out/<name>.json`, see `ART.md`) is read where there is no PNG of that name.
- Size: exactly 32x48 pixels.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 366 and 1382 of the 1536 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 6 and 14 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 75% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.
