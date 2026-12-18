# standard of the Red Host

Hang the Red Host's red banner from a crossbar on its pole. Show a white pillar on the cloth and a small tear along the lower edge.

Draw a 16x32 pixel picture of **standard of the Red Host** (type `fixture/standard/red`: fixture > standard; tags: readable). Each tile is 16 pixels square. Its picture is one tile wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/red-standard.png` or `out/red-standard.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 16x32 pixels, between 104 and 460 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
