# loom

Show the work in progress on Cass's wooden loom. Warp threads run down from the top beam behind the heddle bar. Blue cloth with red stripes rolls onto the front beam.

Draw a 32x32 pixel picture of **loom** (type `fixture/craft/loom`: fixture > craft; tags: wooden, flammable, station:loom). Each tile is 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/loom.png` or `out/loom.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
