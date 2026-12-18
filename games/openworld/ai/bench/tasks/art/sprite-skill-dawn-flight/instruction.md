# Dawn Flight

Draw a flock bursting up out of the forest at dawn, each bird lit pink beneath, the sun's rays behind them. This is the emblem players will look for on the skill bar and in the skill tree.

Dawn Flight · 64×64 pixels · `dawn-flight`; ranger > hunter > mastery

What the skill does: Ultimate: The birds of the forest sea rise like clouds at dawn and fall on your foes: every foe within 4 cells is struck (×1.5) and made your prey for 10 s. Cooldown 42 s.

## File format and review

Save one file, either `out/dawn-flight.png` or `out/dawn-flight.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
