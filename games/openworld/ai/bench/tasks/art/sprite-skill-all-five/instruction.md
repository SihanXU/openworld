# All Five at Once

Draw a black sun, five lances of crimson driven out from it. This is the emblem players will look for on the skill bar and in the skill tree.

All Five at Once · 64×64 pixels · `all-five`; cleric > avenger > mastery

What the skill does: Ultimate: The Five fall at once on every foe within 4 cells: each is struck (×3, a sure critical), bleeds, and is held for 2 s. Cooldown 48 s.

## File format and review

Save one file, either `out/all-five.png` or `out/all-five.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
