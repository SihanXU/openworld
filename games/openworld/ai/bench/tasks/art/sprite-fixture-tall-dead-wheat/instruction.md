# dead wheat

Draw a field that died standing. Use the ripe wheat layout with gray, bowed stalks and empty ears. Snap two stalks short and leave an ear and dead leaves at the base.

Draw a 16x24 pixel picture of **dead wheat** (type `fixture/nature/dead_wheat`: fixture > nature; tags: plant, flammable, dry, readable). Each tile is 16 pixels square. Its picture is one tile wide and 24 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/dead-wheat.png` or `out/dead-wheat.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 16x24 pixels, between 78 and 345 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
