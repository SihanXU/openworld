# Rules a program checks: Cauliflower

The 3 pictures are `out/sprout.png`, `out/young.png`, `out/ripe.png`. A program holds each of them, and then the set as a whole, to the rules below before a reviewer sees them. The numbers bound the game's own pictures of this kind (crop).

## Each picture

- File: 8-bit RGBA PNG, not interlaced. A pixel-art record (`out/<name>.json`, see `ART.md`) is read where there is no PNG of that name.
- Size: exactly 16x24 pixels, every picture.
- Alpha: a pixel is drawn when its alpha is 128 or more. Of the pixels that are not fully transparent, at most 23% may be fainter than that.
- Ground: between 16 and 228 of the 384 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 2 and 18 colours among the drawn pixels, counted after each of red, green and blue is divided by 64 and rounded down (so tones that run into one another count once).
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 21% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

## The pictures against each other

- Shared palette: for each picture, the share of its drawn pixels whose colour (rounded as above) is also drawn in at least one other picture of the set: sprout at least 81%, young at least 87%, ripe at least 37%. All the pictures together use at most 20 colours.
- Order: the pictures follow one another in one line: sprout, then young, then ripe.
- Overlap: two pictures that follow one another keep their place. The pixels drawn in both are at least 0.16 of the pixels drawn in either.
- Change of area: the drawn pixels of a picture, divided by those of the picture before it, lie between 1.60 and 3.72 from the first picture of a line to the second, between 0.94 and 2.46 from the second picture of a line to the third.
- Distinct: any two pictures of the set differ in at least 6 of the 384 pixels.
