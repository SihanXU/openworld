# Draw a set: The Elect (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **The Elect** (`elect`; its look: snow). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #f2efe6, its shade #a89870, trim #e2c070, highlight #ffffff, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Circlet of the Elect (crown, worn on the head). A thin ring of gold, made to sit on the brow without pressing. Each of the white-robed in the niches has one at their head. The abbot set it on yours with both hands, and said a blessing that had no amen.
- `out/shoulders.png`: Stole of the Elect (cloak, worn on the shoulders). A white stole worked with gold thread, kept folded in a chest in Whiteveil's church. It is aired every spring against the next pilgrim to be named, and put back.
- `out/body.png`: Robe Cut to Your Measure (robe, worn on the body). A robe of the finest linen on the mountain. Sister Agathe took its measure by eye the day you came up the stair, and finished it with the linen you brought her. The hem is weighted, so that it lies straight on one who does not move.
- `out/hands.png`: Gloves of the Elect (gloves, worn on the hands). White gloves that have never been worn, laid out in the robing house. The fingers are stitched a little curled, the way hands rest when they are folded.
- `out/waist.png`: Cincture of the Elect (belt, worn on the waist). A white cord with five knots, tied by the abbot's own hand. The knot at the end is of a kind that is not meant to be untied.
- `out/feet.png`: Slippers of the Elect (boots, worn on the feet). Soft white slippers, their soles unmarked, set beside a made bed in the cells. They are made for a short walk down a stair, and no farther.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
