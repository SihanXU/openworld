# Chalk Stair (4 pictures)

Players find the pieces of Chalk Stair separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`chalkstair`; its look: linen)

The set's colours, as its definition gives them: main #c8ccc8, its shade #6e7672, trim #7a5132, highlight #eef0ec, with an outline darker than the shade.

## Pictures to draw

- `out/shoulders.png`: Bearer's Mantle (cloak, worn on the shoulders). A chalk-white mantle with pads sewn in at the shoulders, for the poles of a bier. The brothers of Whiteveil carry up the stair any pilgrim who falls on it. They have never carried one down.
- `out/hands.png`: Bearer's Gloves (gloves, worn on the hands). Thick gloves, the palms worn glassy on the poles of a bier. The brothers who carry on the stair know every step of it by the way it takes the weight, and count them under their breath.
- `out/waist.png`: Novice's Rope (belt, worn on the waist). A novice's rope belt, the knot tied by someone still learning how. Brother Tomas wore it to carry the dead down to the catacombs. He would not wear it down the stair.
- `out/feet.png`: Stair Sandals (boots, worn on the feet). Rope-soled sandals, white with chalk to the ankle. Whoever wore them climbed the stair more times than anyone can count. The last time, they were carried.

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

- Shared palette: for each picture, the share of its drawn pixels whose colour is also drawn in at least one other picture of the set: shoulders at least 90%, hands at least 90%, waist at least 90%, feet at least 90%. All the pictures together use at most 6 colours.
- Distinct: any two pictures of the set differ in at least 23 of the 256 pixels.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
