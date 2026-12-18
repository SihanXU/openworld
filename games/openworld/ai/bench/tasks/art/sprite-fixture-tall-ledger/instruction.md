# a ledger

Show Ele's ledger open on its stand. I want two pages of columns and a red stroke beneath each total.

Draw a 16x20 pixel picture of **a ledger** (type `fixture/furniture/ledger`: fixture > furniture; tags: paper, readable, flammable). Each tile is 16 pixels square. Its picture is one tile wide and 20 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

## File format and review

Save one file, either `out/ledger.png` or `out/ledger.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 16x20 pixels, between 65 and 288 of them drawn, 5 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
