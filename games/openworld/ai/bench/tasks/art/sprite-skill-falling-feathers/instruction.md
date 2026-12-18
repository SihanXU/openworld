# Ten Thousand Feathers

Draw a sky-blue cloud, white feathers falling from it thick as arrows. This is the emblem players will look for on the skill bar and in the skill tree.

Ten Thousand Feathers · 64×64 pixels · `falling-feathers`; ranger > skirmisher > mastery

What the skill does: Ultimate: Arrows fall like feathers on the 5×5 round you, once a second for 5 s (×0.6 each); for those 5 s you dodge 30% more and move 20% faster. Cooldown 42 s.

## File format and review

Save one file, either `out/falling-feathers.png` or `out/falling-feathers.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

Your picture is first held to the rules in `RULES.md`: exactly 64x64 pixels, between 280 and 3184 of them drawn, 3 to 22 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
