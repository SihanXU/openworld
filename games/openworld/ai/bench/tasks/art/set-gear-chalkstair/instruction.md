# Draw a set: Chalk Stair (4 pictures)

The game needs a 16x16 pixel icon for each of the 4 pieces of the gear set **Chalk Stair** (`chalkstair`; its look: linen). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #c8ccc8, its shade #6e7672, trim #7a5132, highlight #eef0ec, with an outline darker than the shade.

The pictures, and what each is:

- `out/shoulders.png`: Bearer's Mantle (cloak, worn on the shoulders). A chalk-white mantle with pads sewn in at the shoulders, for the poles of a bier. The brothers of Whiteveil carry up the stair any pilgrim who falls on it. They have never carried one down.
- `out/hands.png`: Bearer's Gloves (gloves, worn on the hands). Thick gloves, the palms worn glassy on the poles of a bier. The brothers who carry on the stair know every step of it by the way it takes the weight, and count them under their breath.
- `out/waist.png`: Novice's Rope (belt, worn on the waist). A novice's rope belt, the knot tied by someone still learning how. Brother Tomas wore it to carry the dead down to the catacombs. He would not wear it down the stair.
- `out/feet.png`: Stair Sandals (boots, worn on the feet). Rope-soled sandals, white with chalk to the ankle. Whoever wore them climbed the stair more times than anyone can count. The last time, they were carried.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
