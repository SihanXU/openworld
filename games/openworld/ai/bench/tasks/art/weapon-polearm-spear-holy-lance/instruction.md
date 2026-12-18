# The Lance That Pierced the Heart

I want the legendary lance to look long and unmistakable even inside a square icon.

Draw a 16×16 inventory icon for The Lance That Pierced the Heart. Item details from the game follow.

`item/weapon/polearm/spear/holy_lance`: item > weapon > polearm > spear; tags: holy, relic, metal, iron, quality:legendary, wound:lance

Use 24–224 opaque pixels and 2–12 colors. Leave all other pixels transparent. At least 85% of the opaque pixels must form one connected shape. Study the dark outlines and muted shades in `style/`. Draw your own icon without a frame, backdrop or lettering.

## File format and review

Save one file, either `out/icon.png` or `out/icon.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md`.

Your icon is first held to the rules a program can check, all listed in `ART.md`. A reviewer then compares it with the set and with the game's own drawing of the same thing, which you are not shown.
