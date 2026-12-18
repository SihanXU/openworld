# one of the Standing

On the salt flats I want to come across a figure standing perfectly still, turned to salt and dust and crumbling at the feet.

Draw a 16x26 pixel picture of **one of the Standing** (type `fixture/remains/standing`: fixture > remains; tags: readable). Each tile is 16 pixels square. Its picture is one tile wide and 26 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/standing-a.png` or `out/standing-a.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 16x26 pixels, between 85 and 374 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
