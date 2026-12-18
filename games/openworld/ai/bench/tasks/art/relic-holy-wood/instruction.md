# The Holy Wood of the Nails

Give the Holy Wood its own relic icon. Keep its wooden texture readable in a single inventory square.

Draw a 16×16 inventory icon for The Holy Wood of the Nails. Item details from the game follow.

`item/relic/holy_wood`: item > relic; tags: holy, relic, wooden, wearable, quality:legendary, wound:nails

Use 24–224 opaque pixels and 2–12 colors. Leave all other pixels transparent. At least 85% of the opaque pixels must form one connected shape. Study the dark outlines and muted shades in `style/`. Draw your own icon without a frame, backdrop or lettering.

## File format and review

Save one file, either `out/icon.png` or `out/icon.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md`.

Your icon is first held to the rules a program can check, all listed in `ART.md`. A reviewer then compares it with the set and with the game's own drawing of the same thing, which you are not shown.
