# The Lance That Pierced the Heart

I want the legendary lance to look long and unmistakable even inside a square icon.

Draw a 16×16 inventory icon for The Lance That Pierced the Heart. Item details from the game follow.

`item/weapon/polearm/spear/holy_lance`: item > weapon > polearm > spear; tags: holy, relic, metal, iron, quality:legendary, wound:lance

Use 24–224 opaque pixels and 2–12 colors. Leave all other pixels transparent. At least 85% of the opaque pixels must form one connected shape, counting diagonal neighbours. Study the dark outlines and muted shades in `style/`. Draw your own icon without a frame, backdrop or lettering.

## What to submit

Save one file, either `out/icon.png` or `out/icon.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Make the icon easy to recognise at inventory size without its name. Keep the outline crisp, use one or two shades per material and remove stray pixels. A reviewer compares the result with the examples and the hidden original. The file check rejects a match on 90% or more of the 256 pixels of any example, counting identical colours and shared transparent pixels.
