# Rules a program checks: the great scale of Fairweight

The picture is `out/great-scale.png`. A program holds it to the rules below before a reviewer sees it. The numbers bound the game's own pictures of this kind (fixture-wide).

## The picture

- File: 8-bit RGBA PNG, not interlaced. A pixel-art record (`out/<name>.json`, see `ART.md`) is read where there is no PNG of that name.
- Size: exactly 48x56 pixels.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 641 and 2419 of the 2688 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 6 and 14 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 75% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.
