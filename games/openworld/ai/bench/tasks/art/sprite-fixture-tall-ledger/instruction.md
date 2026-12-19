# a ledger

Show Ele's ledger open on its stand. I want two pages of columns and a red stroke beneath each total.

Draw a 16x20 pixel picture of **a ledger** (type `fixture/furniture/ledger`: fixture > furniture; tags: paper, readable, flammable). Each tile is 16 pixels square. Its picture is one tile wide and 20 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## What to submit

Save one file, either `out/ledger.png` or `out/ledger.json`. Use a transparent background. If both formats exist, the PNG takes precedence. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

## Pixel requirements

- Size: exactly 16x20 pixels.
- Alpha: every pixel is fully transparent or fully opaque. A pixel is drawn when it is opaque.
- Ground: between 65 and 288 of the 320 pixels are drawn. The rest is transparent: no frame, no backdrop.
- Palette: between 5 and 14 colours among the drawn pixels.
- Silhouette: the largest connected part (pixels that touch, corners included) holds at least 90% of the drawn pixels.
- Your own drawing: a copy of a picture in `style/` is refused. A picture is a copy when 90% or more of the pixels drawn in it or in the shown picture are drawn in both, in the same colour.

## How it should look

Use the examples in `style/` to match the game. After the file checks, a reviewer compares your work with those examples and the hidden original.

- The thing is recognisable at this size without its name.
- It belongs with the pictures in `style/`: the same pixel scale, the same weight of outline, the same number of shades per material, colours of the same family.
- Only the thing asked for, on an empty ground: no frame, no badge, no backdrop, no lettering.
- A deliberate drawing: no stray pixels or noise.
