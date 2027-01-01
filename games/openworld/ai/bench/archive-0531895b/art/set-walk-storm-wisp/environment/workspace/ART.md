# How the creature sheets are drawn

The game's own pictures are small pixel art, drawn at the size the game shows them, on a transparent ground. `style/` holds other complete sets of the same kind, a folder to a set for you to look at (each as a PNG, and as a pixel-art record where it has few exact colours).

## What a program checks

`RULES.md` lists every rule and every number for this task: the size, the alpha, how much of the frame is drawn, the number of colours, the connected part, that the drawing is your own, and what the pictures of the set owe one another.

## What a reviewer looks for

- Each picture reads as what the brief says it is, at this size, without its name.
- The pictures read as one thing: the same colours for the same materials, the same scale, the same outline and shading in each.
- Where the pictures are stages or steps, their order reads: each follows from the one before.
- They belong with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.

## Formats

Write each picture as `out/<name>.png` (8-bit RGBA, not interlaced), or as `out/<name>.json`, a pixel-art record: `{"grid": [one string per row, one character per pixel], "palette": {"<character>": "#rrggbb"}}`, where `.` is a transparent pixel and every other character names a palette colour. A record cannot hold a half-transparent pixel.
