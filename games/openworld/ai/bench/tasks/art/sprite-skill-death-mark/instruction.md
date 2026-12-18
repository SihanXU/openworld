# Death Mark

Draw a crimson brand: a ring, a cross through it, four barbs, the sign set on the marked. This is the emblem players will look for on the skill bar and in the skill tree.

Death Mark · 64×64 pixels · `death-mark`; assassin > demonhunter > mastery

What the skill does: Mark the nearest foe within 6 cells: it takes 30% more from you for 8 s; if it falls marked, every skill is ready again. Cooldown 20 s.

## File format and review

Save one file, either `out/death-mark.png` or `out/death-mark.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
