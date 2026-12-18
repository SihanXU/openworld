# binding sigil

I want to see the Demon Hunter's binding sigil lying flat on the tile, underneath anyone who steps into it.

Draw a 16x16 pixel picture of **binding sigil** (type `fixture/hazard/binding_sigil`: fixture > hazard; tags: hazard, holy). Each tile is 16 pixels square. Its picture fills one tile at most.

## File format and review

Save one file, either `out/binding-sigil.png` or `out/binding-sigil.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 16x16 pixels, between 19 and 215 of them drawn, 2 to 11 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
