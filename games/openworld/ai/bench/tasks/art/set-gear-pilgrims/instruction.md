# The Pilgrims Before (6 pictures)

Players find the pieces of The Pilgrims Before separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`pilgrims`; its look: undyed)

The set's colours, as its definition gives them: main #b5a585, its shade #5a4a32, trim #c0993c, highlight #ece6d6, with an outline darker than the shade.

## Pictures to draw

- `out/head.png`: Pilgrim's Wide Hat (hat, worn on the head). A wide hat of felted wool, a scallop pinned to the brim. Inside the crown, in ink gone brown: AELIS OF VARROW. It lay in the grass a little way from the oldest stone on the Kneeling Field, as if it had been knocked off.
- `out/feet.png`: Pilgrim's Road-boots (boots, worn on the feet). Boots resoled so often that the uppers are a hundred years older than the soles. Burned into the heel: BROTHER TEOBALD, THE 289TH YEAR OF THE CROWN. He came this far east.
- `out/waist.png`: Pilgrim's Rope Belt (belt, worn on the waist). A rope belt knotted five times, once for each Suffering. It was found on the salt beside no one. Stitched to it, a tag of leather: BROTHER HALVARD, THE 301ST YEAR. FOUND LIGHT.
- `out/hands.png`: Pilgrim's Gloves (gloves, worn on the hands). Gloves worn through at the fingertips, from counting prayer knots. They were found in the water of the Drowned Graves on hands that were still counting. THE 339TH YEAR, and a name the fen has eaten.
- `out/shoulders.png`: Pilgrim's Mantle (cloak, worn on the shoulders). A grey mantle, not a white one. Whoever wore it climbed the White Stair in their own clothes, and was buried by the way in them, against the brothers' custom. THE 361ST YEAR.
- `out/body.png`: Pilgrim's Habit (robe, worn on the body). A habit folded and laid at the door of the Holiest, a scallop on top of it. Sewn into the collar, a name and THE 371ST YEAR. The name has been cut out.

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

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: head at least 90%, feet at least 90%, waist at least 90%, hands at least 90%, shoulders at least 90%, body at least 90%. All the pictures together use at most 6 colours.
- Distinct: any two pictures of the set differ in at least 23 of the 256 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
