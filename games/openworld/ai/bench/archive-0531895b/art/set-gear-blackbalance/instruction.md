# Draw a set: Black Balance (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **Black Balance** (`blackbalance`; its look: charcoal). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #393940, its shade #1e1e24, trim #e2c070, highlight #7a7a88, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Black Balance Cowl (hood, worn on the head). A black cowl stitched with gold wheat. The clerks of the Black Balance wore it at their desks, entering the Vale's grain and the Vale's hunger in the same hand. They are at their desks still.
- `out/shoulders.png`: Black Balance Stole (cloak, worn on the shoulders). A stole of black silk embroidered with a pair of scales, worn by those who read the litany of the Measure. The gold of its last line is worn away: THE FLESH AT LAST WAS LIGHTER THAN SIN.
- `out/body.png`: Black Balance Cassock (robe, worn on the body). A black cassock heavy with gold thread, heavier than its wearer by the end. The priests of the Scales fasted as Ele fasted. None of them lasted as long.
- `out/hands.png`: Black Balance Gloves (gloves, worn on the hands). Black gloves with ink worked into the fingertips. In the counting room the columns are five, and every total is carried to one account. These did the carrying.
- `out/waist.png`: Black Balance Cincture (belt, worn on the waist). A black cord with a little iron weight at each end. A priest of the Scales tied it so that it always pulled a little, to remind the body that it had weight.
- `out/feet.png`: Black Balance Slippers (boots, worn on the feet). Soft black slippers for crossing the Scale Floor without a sound. The floor remembers every step; for each, the great pans move a hair's breadth.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
