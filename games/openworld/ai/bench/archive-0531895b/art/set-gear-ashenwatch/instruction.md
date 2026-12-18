# Draw a set: Ashen Watch (6 pictures)

The game needs a 16x16 pixel icon for each of the 6 pieces of the gear set **Ashen Watch** (`ashenwatch`; its look: slate). The pieces of one set are found apart and worn together, so they must read as one set: the authors drew every piece of a set in the same few colours.

The set's colours, as its definition gives them: main #5a6370, its shade #2e333b, trim #c79348, highlight #9aa3ad, with an outline darker than the shade.

The pictures, and what each is:

- `out/head.png`: Ashen Watch Hood (hood, worn on the head). A grey hood, singed at the edge where a lantern was carried close. The Ashen Watch kept the flames that were lit at the first dawn. Ten years ago the Church named its last brothers heretics.
- `out/shoulders.png`: Ashen Watch Cloak (cloak, worn on the shoulders). A grey travelling cloak with deep pockets for wicks and flint. Its owner came east over the pass after the order was dissolved, and went no farther than this ravine.
- `out/body.png`: Ashen Watch Jerkin (jerkin, worn on the body). A jerkin of dark leather, a brass lantern-hook at the breast. It lay at the end of the red channels, where they leave the floor and go into the wall, as if its owner had sat down there to see where they went.
- `out/hands.png`: Ashen Watch Gloves (gloves, worn on the hands). Gloves black with lamp soot at the fingertips. A brother of the Watch trimmed wicks bare-handed; the gloves were for the cold, and for hiding hands the Church had learned to know.
- `out/waist.png`: Ashen Watch Belt (belt, worn on the waist). A belt with a tinderbox and an empty hook for a lantern. Whoever wore it to the Bastion did not go in to fight. The lantern is not with it.
- `out/feet.png`: Ashen Watch Boots (boots, worn on the feet). Soft boots that make no sound on stone. The Watch went quietly among the Church's own; at the end it went quietly among the Church's hunters too.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks: for each picture, and for the pictures against each other). `style/` holds 3 other complete sets of the same kind from the game, a folder to a set (other sets, not this one). Write each picture to `out/<name>.png`, or to `out/<name>.json` as a pixel-art record.

The pictures are first held to the rules in `RULES.md`. Each is exactly 16x16 pixels with 27 to 223 of them drawn. Then they are held to each other: a shared palette (at most 6 colours over the set), and no two pictures the same. A reviewer then compares the set with the sets in `style/` and with the game's own drawing of the same set, which you are not shown.
