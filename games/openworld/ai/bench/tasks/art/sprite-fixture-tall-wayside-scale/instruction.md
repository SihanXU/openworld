# a wayside scale

Draw the scale at the crossroads. Two small, empty pans hang from a beam on a tall gallows-like post.

Draw a 16x32 pixel picture of **a wayside scale** (type `fixture/scale/wayside`: fixture > scale; tags: wooden, readable). Each tile is 16 pixels square. Its picture is one tile wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/wayside-scale.png` or `out/wayside-scale.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 16x32 pixels, between 104 and 460 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
