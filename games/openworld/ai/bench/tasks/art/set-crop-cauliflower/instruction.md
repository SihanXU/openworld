# Cauliflower (3 pictures)

I want to tell when my cauliflower is ready to harvest just by looking at the field. Draw three 16×24 stages for `fixture/crop/cauliflower`. Keep the roots centered on the bottom edge as the plant grows up over the tile behind it.

## Pictures to draw

- `out/sprout.png`: a short two-leaf lime-green sprout.
- `out/young.png`: low curling moss-green vine with three broad lobed leaves, no fruit.
- `out/ripe.png`: the young plant carrying its produce: a pale head between two leaves, #f6f2e4 in the light and #ccc4ac in the shade, with #5c9646 for its accent, rimmed in a dark ink.

## What to submit

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color. Only PNG can store partial transparency.

## Pixel requirements

- Size: exactly 16x24 pixels, every picture.
- Alpha: a pixel is drawn when its alpha is 128 or more. Of the pixels that are not fully transparent, at most 23% may be fainter than that.
- Ground: between 16 and 228 of the 384 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 2 and 18 colours among the drawn pixels, counted after each of red, green and blue is divided by 64 and rounded down (so tones that run into one another count once).
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 21% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

### Across the set

- Shared palette: for each picture, the share of its drawn pixels whose colour (rounded as above) is also drawn in at least one other picture of the set: sprout at least 81%, young at least 87%, ripe at least 37%. All the pictures together use at most 20 colours.
- Order: the pictures follow one another in one line: sprout, then young, then ripe.
- Overlap: two pictures that follow one another keep their place. The pixels drawn in both are at least 0.16 of the pixels drawn in either.
- Change of area: the drawn pixels of a picture, divided by those of the picture before it, lie between 1.60 and 3.72 from the first picture of a line to the second, between 0.94 and 2.46 from the second picture of a line to the third.
- Distinct: any two pictures of the set differ in at least 6 of the 384 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
