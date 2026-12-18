# The Pilgrims Before (6 pictures)

Players find the pieces of The Pilgrims Before separately. Draw a 16×16 icon for each one so that even before they put them on, the colors give away which pieces belong together. (`pilgrims`; its look: undyed)

The set's colours, as its definition gives them: main #b5a585, its shade #5a4a32, trim #c0993c, highlight #ece6d6, with an outline darker than the shade.

## Pictures to draw

- `out/head.png`: Pilgrim's Wide Hat (hat, worn on the head). A wide hat of felted wool, a scallop pinned to the brim. Inside the crown, in ink gone brown: AELIS OF VARROW. It lay in the grass a little way from the oldest stone on the Kneeling Field, as if it had been knocked off.
- `out/feet.png`: Pilgrim's Road-boots (boots, worn on the feet). Boots resoled so often that the uppers are a hundred years older than the soles. Burned into the heel: BROTHER TEOBALD, THE 289TH YEAR OF THE CROWN. He came this far east.
- `out/waist.png`: Pilgrim's Rope Belt (belt, worn on the waist). A rope belt knotted five times, once for each Suffering. It was found on the salt beside no one. Stitched to it, a tag of leather: BROTHER HALVARD, THE 301ST YEAR. FOUND LIGHT.
- `out/hands.png`: Pilgrim's Gloves (gloves, worn on the hands). Gloves worn through at the fingertips, from counting prayer knots. They were found in the water of the Drowned Graves on hands that were still counting. THE 339TH YEAR, and a name the fen has eaten.
- `out/shoulders.png`: Pilgrim's Mantle (cloak, worn on the shoulders). A grey mantle, not a white one. Whoever wore it climbed the White Stair in their own clothes, and was buried by the way in them, against the brothers' custom. THE 361ST YEAR.
- `out/body.png`: Pilgrim's Habit (robe, worn on the body). A habit folded and laid at the door of the Holiest, a scallop on top of it. Sewn into the collar, a name and THE 371ST YEAR. The name has been cut out.

## File format and review

Use the filenames above. For JSON, change only the extension to `.json`. Use a transparent background. PNG files must be non-interlaced 8-bit RGBA. For JSON, use a `grid` array of strings, one per row and one character per pixel. Use `.` for transparency and a `palette` object mapping each other character to a `#rrggbb` color.

Match the pixel art in `style/` and follow `ART.md` and `RULES.md`.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
