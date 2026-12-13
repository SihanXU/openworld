# Icon rules

Every item of this game has a 16x16 pixel icon, drawn by hand. Yours joins that set. `style/` holds icons of the set for you to look at (each as a PNG and as a pixel-art record).

## What a program checks

- Size: exactly 16x16 pixels.
- Alpha: every pixel is fully transparent or fully opaque.
- Ground: the object sits on a transparent ground, without a frame or a backdrop. Between 24 and 224 of the 256 pixels are drawn.
- Palette: between 2 and 12 colours.
- Silhouette: one object. Its largest connected part holds at least 85% of the drawn pixels.
- Your own drawing: a copy of an icon in `style/` is refused.

## What a reviewer looks for

- The thing is recognisable at this size without its name.
- It belongs with the icons in `style/`: the same pixel scale, a darker outline, one or two shades per material, muted colours.
- One clear outer shape, no lettering.
- A deliberate drawing: no stray pixels or noise.

## Formats

Write `out/icon.png` (8-bit RGBA, not interlaced), or `out/icon.json`, a pixel-art record: `{"grid": [16 strings of 16 characters], "palette": {"<character>": "#rrggbb"}}`, where `.` is a transparent pixel and every other character names a palette colour.
