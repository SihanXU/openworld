# Black Flame

Draw a flame of black and violet, its heart crimson. This is the emblem players will look for on the skill bar and in the skill tree.

Black Flame · 64×64 pixels · `black-flame`; cleric > avenger > path

What the skill does: A black flame at the first foe ahead within 5 cells (×1.4): it burns for 4 s. Cooldown 10 s.

## File format and review

Save one file, either `out/black-flame.png` or `out/black-flame.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
