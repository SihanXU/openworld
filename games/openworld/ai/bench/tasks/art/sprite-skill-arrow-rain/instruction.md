# Arrow Rain

Draw arrows falling slant out of the sky. This is the emblem players will look for on the skill bar and in the skill tree.

Arrow Rain · 64×64 pixels · `arrow-rain`; ranger > profession

What the skill does: Arrows fall on the 3×3 around the first foe ahead, once a second for 3 seconds (×0.6 each). Cooldown 20 s.

## What to submit

Save one file, either `out/arrow-rain.png` or `out/arrow-rain.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

## Pixel requirements

- Size: exactly 64x64 pixels.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 280 and 3184 of the 4096 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 3 and 22 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 20% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- The thing is recognisable at this size without its name.
- It belongs with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
