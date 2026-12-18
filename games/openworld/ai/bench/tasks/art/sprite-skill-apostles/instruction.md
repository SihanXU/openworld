# Apostles

Draw three of the faithful, hooded, haloed. This is the emblem players will look for on the skill bar and in the skill tree.

Apostles · 64×64 pixels · `apostles`; cleric > paladin > mastery

What the skill does: The faithful you call, and the angel, have half again their health and strike 30% harder.

## File format and review

Save one file, either `out/apostles.png` or `out/apostles.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
