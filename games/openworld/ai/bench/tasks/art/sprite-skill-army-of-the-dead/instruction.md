# Army of the Dead

Draw three skulls rising out of the ground, the middle one foremost, their eyes green. This is the emblem players will look for on the skill bar and in the skill tree.

Army of the Dead · 64×64 pixels · `army-of-the-dead`; assassin > necromancer > path

What the skill does: Ultimate: The ground opens round you: every foe within 2 cells is struck (×0.6) and poisoned, and four skeletons climb out to fight at your side for 30 s. Cooldown 50 s.

## File format and review

Save one file, either `out/army-of-the-dead.png` or `out/army-of-the-dead.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
