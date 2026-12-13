# Draw a set: The Pilgrims Before (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **The Pilgrims Before** (`pilgrims`; its look: undyed). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #b5a585, its shade #5a4a32, trim #c0993c, highlight #ece6d6, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Pilgrim's Wide Hat (hat, worn on the head). A wide hat of felted wool, a scallop pinned to the brim. Inside the crown, in ink gone brown: AELIS OF VARROW. It lay in the grass a little way from the oldest stone on the Kneeling Field, as if it had been knocked off.
- `out/feet.png`: Pilgrim's Road-boots (boots, worn on the feet). Boots resoled so often that the uppers are a hundred years older than the soles. Burned into the heel: BROTHER TEOBALD, THE 289TH YEAR OF THE CROWN. He came this far east.
- `out/waist.png`: Pilgrim's Rope Belt (belt, worn on the waist). A rope belt knotted five times, once for each Suffering. It was found on the salt beside no one. Stitched to it, a tag of leather: BROTHER HALVARD, THE 301ST YEAR. FOUND LIGHT.
- `out/hands.png`: Pilgrim's Gloves (gloves, worn on the hands). Gloves worn through at the fingertips, from counting prayer knots. They were found in the water of the Drowned Graves on hands that were still counting. THE 339TH YEAR, and a name the fen has eaten.
- `out/shoulders.png`: Pilgrim's Mantle (cloak, worn on the shoulders). A grey mantle, not a white one. Whoever wore it climbed the White Stair in their own clothes, and was buried by the way in them, against the brothers' custom. THE 361ST YEAR.
- `out/body.png`: Pilgrim's Habit (robe, worn on the body). A habit folded and laid at the door of the Holiest, a scallop on top of it. Sewn into the collar, a name and THE 371ST YEAR. The name has been cut out.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
