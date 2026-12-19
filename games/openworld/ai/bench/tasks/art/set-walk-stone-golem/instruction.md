# stone golem (16 pictures)

Make the stone golem's head and arms stand out from its body as it moves. Give each piece its own midtone, with light from the upper left and shade on the lower right.

The game moves a creature over its tiles with a sheet of sixteen 16x16 frames: four directions (`down` is facing the viewer, `up` is seen from behind, `left`, `right`), and for each the four steps of its walk, played in a loop. Draw the sixteen for the **stone golem** (type `actor/creature/golem`).

## Pictures to draw

- `out/down-1.png`: facing the viewer, step 1 of 4
- `out/down-2.png`: facing the viewer, step 2 of 4
- `out/down-3.png`: facing the viewer, step 3 of 4
- `out/down-4.png`: facing the viewer, step 4 of 4
- `out/up-1.png`: seen from behind, step 1 of 4
- `out/up-2.png`: seen from behind, step 2 of 4
- `out/up-3.png`: seen from behind, step 3 of 4
- `out/up-4.png`: seen from behind, step 4 of 4
- `out/left-1.png`: facing left, step 1 of 4
- `out/left-2.png`: facing left, step 2 of 4
- `out/left-3.png`: facing left, step 3 of 4
- `out/left-4.png`: facing left, step 4 of 4
- `out/right-1.png`: facing right, step 1 of 4
- `out/right-2.png`: facing right, step 2 of 4
- `out/right-3.png`: facing right, step 3 of 4
- `out/right-4.png`: facing right, step 4 of 4

## What to submit

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

## Pixel requirements

- Size: exactly 16x16 pixels, every picture.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 40 and 197 of the 256 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 4 and 12 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 89% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

### Across the set

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: down-1 at least 90%, down-2 at least 90%, down-3 at least 90%, down-4 at least 90%, up-1 at least 90%, up-2 at least 90%, up-3 at least 90%, up-4 at least 90%, left-1 at least 90%, left-2 at least 90%, left-3 at least 90%, left-4 at least 90%, right-1 at least 90%, right-2 at least 90%, right-3 at least 90%, right-4 at least 90%. All the pictures together use at most 12 colours.
- Order: the pictures follow one another in 4 lines: down-1, then down-2, then down-3, then down-4, then down-1 again; up-1, then up-2, then up-3, then up-4, then up-1 again; left-1, then left-2, then left-3, then left-4, then left-1 again; right-1, then right-2, then right-3, then right-4, then right-1 again.
- Overlap: two pictures that follow one another keep their place. The pixels drawn in both are at least 0.63 of the pixels drawn in either.
- Change of area: the drawn pixels of a picture, divided by those of the picture before it, lie between 0.90 and 1.22 from the first picture of a line to the second, between 0.81 and 1.10 from the second picture of a line to the third, between 0.90 and 1.17 from the third picture of a line to the fourth, between 0.85 and 1.10 from the fourth picture of a line to the first again.
- Distinct: two pictures that follow one another differ in at least 1 of the 256 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
