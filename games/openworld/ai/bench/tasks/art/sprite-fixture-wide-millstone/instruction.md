# millstone

Draw the stones inside Tam's mill. A timber frame holds the lower stone. The upper one has a hole in the middle, with a hopper on a post above and a spill of flour below.

Draw a 32x32 pixel picture of **millstone** (type `fixture/machine/millstone`: fixture > machine; tags: stone, station:mill). Each tile is 16 pixels square. Its picture is 2 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/millstone.png` or `out/millstone.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 32x32 pixels, between 244 and 921 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
