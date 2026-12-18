# Wiki pictures fit their boxes; people's small icons are their pixel heads

## What is wrong

The wiki's `fit()` helper never draws a picture below half its size. Since the six people got their own 400 px portraits, those come out at 200 px (and every look portrait at 96 px) wherever a 20–48 px icon is asked for. This shows up in:

- the main page's portal boxes, where one huge picture widens a grid column and crushes the other, so names are set one character per line and the rest is cut off
- the residents table, the quest givers table, dialogue lines, a map's residents gallery, and inline links

Related problems:

- A person's small icon is their portrait, which is too detailed and too varied in style and size to work as a small icon.
- A look's sprite is declared at 16×32, but the real sprite is 24×36, so the right and bottom of every figure are cut off.
- A portal entry can name an icon that the game does not have (for example, a name valid only in the Chinese edition), and nothing reports it. The entry then shows a blank.

## Expected behaviour

**Fitting a picture into a box**
- A painted (smooth) picture is scaled to fill the box exactly: a 400×400 picture in a 32 px box is drawn at 32 px, and a 192×192 picture in a 192 px box at 192 px.
- A pixel picture is scaled by whole halves (0.5, 1, 1.5, 2, …, at most 8) wherever one fits in the box. Examples:
  - 16×16 in a 32 box: scale 2
  - 18×18 in a 32 box: scale 1.5
  - 16×16 in a 20 box: scale 1
  - 16×16 in a 1000 box: scale 8 (the cap)
- A pixel picture that is too big for the box even at half size is shrunk so that it just fits. For example, 64×64 in a 20 box is drawn at 20 px.
- Nothing is ever drawn larger than its box, for any picture size, shape, or box size.

**Small person icons**
- Wherever a person is shown small (the residents table, quest dialogue lines, a person's dialogue lines, a map's residents gallery, portal icons), the icon is the head of their map sprite, in one style and size for everyone:
  - For a person with a generated look: an 18 px square cut from the look's standing sprite at build time. It starts a row above the top of the head and covers the columns where every body's head and shoulders sit. It is written as a separate `-head.png` next to the look's `-body.png`.
  - For a person with a drawn sheet: the sheet's 16 px figure.
  - For the companion Lumi: her fairy sprite.
- The portrait is still used in the infobox, which is now drawn at 192 px, and for `{{肖像}}`.
- A look's sprite is declared at its real size, 24×36.

**Portal**
- The portal has two equal columns that cannot be widened by their content. Each icon sits in a fixed 32 px cell. No portal icon is larger than 32 px, and no icon cell is empty.
- Every 地点 entry has an icon.
- An icon named in `site.json` that the game does not have is an error in `wiki:check`, in both editions, with a message naming the entry and the icon.

## Requirements

- Picture fitting is decided by a pure function that does not need the game loaded, so it can be tested alone.
- The function returns a scale factor for a picture's width and height (and an optional smooth flag) in a box of a given pixel size, following the rules above.
- `fit()` uses that scale, and the sprite renderer accepts fractional scales without producing long or inexact numbers in the style.
- A look's build output includes a head image (18×18 px) in addition to the portrait and the body, and the site build writes it.
- The look URLs include the head image's location.
- A person's `sprite` is their small icon as described above. Their `face` is still the portrait.
- The infobox portrait is drawn in a 192 px box.
- `wiki:check` is clean for both editions after the change. Any invalid portal icon names already in `site.json` are corrected.

## Interface

- `fitScale(s: { w: number; h: number; smooth?: boolean }, box: number): number` in `games/openworld/wiki/src/fit.ts`. It returns the scale at which `s` is drawn in a box of `box` pixels.
- `HEAD_PX` (number, 18) exported from `games/openworld/wiki/src/looks.ts`, the side of the head icon.
- `lookUrls(look)` in `looks.ts` also returns a `head` URL, alongside `face` and `body`, of the form `/wiki/_/looks/<id>-head.png`.
- `lookPngs(look)` in `looks.ts` also returns `head: Buffer`, the head icon as a PNG, alongside `face?` and `body`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
