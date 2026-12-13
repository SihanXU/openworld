# Rules a program checks: stone golem

The 16 pictures are `out/down-1.png`, `out/down-2.png`, `out/down-3.png`, `out/down-4.png`, `out/up-1.png`, `out/up-2.png`, `out/up-3.png`, `out/up-4.png`, `out/left-1.png`, `out/left-2.png`, `out/left-3.png`, `out/left-4.png`, `out/right-1.png`, `out/right-2.png`, `out/right-3.png`, `out/right-4.png`. A program holds each of them, and then the set as a whole, to the rules below before a reviewer sees them. The numbers bound the game's own pictures of this kind (walk).

## Each picture

- File: 8-bit RGBA PNG, not interlaced. A pixel-art record (`out/<name>.json`, see `ART.md`) is read where there is no PNG of that name.
- Size: exactly 16x16 pixels, every picture.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 40 and 197 of the 256 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 4 and 12 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 89% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

## The pictures against each other

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: down-1 at least 90%, down-2 at least 90%, down-3 at least 90%, down-4 at least 90%, up-1 at least 90%, up-2 at least 90%, up-3 at least 90%, up-4 at least 90%, left-1 at least 90%, left-2 at least 90%, left-3 at least 90%, left-4 at least 90%, right-1 at least 90%, right-2 at least 90%, right-3 at least 90%, right-4 at least 90%. All the pictures together use at most 12 colours.
- Order: the pictures follow one another in 4 lines: down-1, then down-2, then down-3, then down-4, then down-1 again; up-1, then up-2, then up-3, then up-4, then up-1 again; left-1, then left-2, then left-3, then left-4, then left-1 again; right-1, then right-2, then right-3, then right-4, then right-1 again.
- Overlap: two pictures that follow one another keep their place. The pixels drawn in both are at least 0.63 of the pixels drawn in either.
- Change of area: the drawn pixels of a picture, divided by those of the picture before it, lie between 0.90 and 1.22 from the first picture of a line to the second, between 0.81 and 1.10 from the second picture of a line to the third, between 0.90 and 1.17 from the third picture of a line to the fourth, between 0.85 and 1.10 from the fourth picture of a line to the first again.
- Distinct: two pictures that follow one another differ in at least 1 of the 256 pixels.
