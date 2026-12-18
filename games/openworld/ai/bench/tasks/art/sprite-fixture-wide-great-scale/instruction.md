# the great scale of Fairweight

Build Fairweight's great scale on a stone plinth. Its beam tips slightly and two pans hang on chains, each one tile wide, big enough to stand in. Anchor it at the foot of the bottom 16 pixels.

Draw a 48x56 pixel picture of **the great scale of Fairweight** (type `fixture/scale/great`: fixture > scale; tags: wooden, readable). Each tile is 16 pixels square. Its picture is 3 tiles wide and 56 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/great-scale.png` or `out/great-scale.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 48x56 pixels, between 641 and 2419 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
