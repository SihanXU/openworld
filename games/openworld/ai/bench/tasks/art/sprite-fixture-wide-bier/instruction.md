# Draw the fixture: Astra's bier

The game needs a 48x32 pixel picture of **Astra's bier** (type `fixture/sacred/bier`: fixture > sacred; tags: holy, stone, readable). It is a fixture: a thing that stands in the world, whose tiles are 16 pixels square. Its picture is 3 tiles wide and 32 pixels tall, with its foot on the bottom edge and the rest standing up over the tiles behind it.

What the authors wrote where they drew it (the note may cover other pictures drawn with it):

> Astra's bier in the Holiest (48x32 over three cells, drawn from its middle cell): a long block of pale stone, on it a grey shroud over a gaunt shape lying with its head to the left, the head, the sunken breast, the knees, the feet, the cloth hanging over the stone's front edge in a few long folds.

Read `ART.md` (how these pictures are drawn, the two file formats) and `RULES.md` (every rule and number a program checks for this picture). Look at the pictures in `style/`: they are other fixtures of the game (other things, not this one). Write your picture to `out/bier.png`, or to `out/bier.json` as a pixel-art record.

Your picture is first held to the rules in `RULES.md`: exactly 48x32 pixels, between 366 and 1382 of them drawn, 6 to 14 colours, and the rest of that file. A reviewer then compares it with the pictures in `style/` and with the game's own drawing of the same thing, which you are not shown.
