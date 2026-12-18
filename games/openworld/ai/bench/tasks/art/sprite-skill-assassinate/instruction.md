# Assassinate

Draw one great dagger driven straight down, a crimson streak behind it, a flash at its point. This is the emblem players will look for on the skill bar and in the skill tree.

Assassinate · 64×64 pixels · `assassinate`; assassin > shadowdancer > mastery

What the skill does: Ultimate: Step behind the nearest foe within 6 cells and strike once (×5), a sure critical. Cooldown 36 s.

## File format and review

Save one file, either `out/assassinate.png` or `out/assassinate.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
