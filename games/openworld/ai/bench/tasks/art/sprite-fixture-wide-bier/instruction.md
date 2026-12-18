# Astra's bier

Show Astra's bier from its middle tile. A gray shroud covers a thin figure on pale stone, head to the left. Pick out the head, sunken chest, knees and feet, with long folds over the front edge.

Draw a 48x32 pixel picture of **Astra's bier** (type `fixture/sacred/bier`: fixture > sacred; tags: holy, stone, readable). Each tile is 16 pixels square. Its picture is 3 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/bier.png` or `out/bier.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 48x32 pixels, between 366 and 1382 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
