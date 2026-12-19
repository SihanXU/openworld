# The Sixth Suffering

Draw the Five's nails, dull, in a row; the sixth, one's own, red and driven into the heart. This is the emblem players will look for on the skill bar and in the skill tree.

The Sixth Suffering · 64×64 pixels · `sixth-suffering`; swordsman > sacrificer > path

What the skill does: Ultimate: A suffering past the Five, laid on yourself: pay 30% of your health, and for 8 s damage +60%, attack speed +25%, each blow that lands drawing back 3. Cooldown 48 s.

## What to submit

Save one file, either `out/sixth-suffering.png` or `out/sixth-suffering.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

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
