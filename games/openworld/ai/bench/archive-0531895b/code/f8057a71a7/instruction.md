# Hair beside a covering hat should come out from under its brim, not stick out round it

## What is wrong

When a character wears a hat that covers the hair (a cap, helm, hood, straw hat, kerchief), the portrait composer hides the hair only in the columns the hat itself occupies. Hair wider than the hat (spikes, waves, a bun) therefore sticks out all round the hat, and the hat looks perched on top of the hair rather than sitting on the head.

Separately, the crown of each covering hat should sit at the top of the skull of its body, whatever hair is chosen, and every covering hat should be flagged as covering the hair. Check the content against this; fix any hat that fails.

## Expected behaviour

For a hat marked as covering, in the portrait composer:

- In the hat's own columns, hair is hidden as it is now: under the hat, down to where the hat reaches.
- Beside the hat, hair is hidden above a line that slopes down from the ends of the hat's brim, and is shown below it. So hair beside the hat is under the hat near the brim, and falls out from under it, widening as it goes down (sideburns, hair falling to the shoulders).
- The slope is 1.5 rows of drop per column of distance from the hat's outermost covered column, rounded to the nearest row, on each side.
- If the hat has gaps between its leftmost and rightmost covered columns, those gaps are treated as covered down to the deeper of the nearest covered columns on either side.
- This applies to every covering hat and every hairstyle.

Example: on a 40x20 canvas with hair everywhere and a cap at columns 15..24, rows 0..5 (brim at row 5):

- The cap's own pixels show, in the cap's colour.
- Hair at column 13, row 3 (beside the cap, above the brim) is hidden.
- Hair at column 13, row 12 (beside the cap, well below the brim) is shown.
- Hair at column 2, row 12 (far out, but above the sloping line) is hidden.
- Hair at column 10, row 19 (beside the cap and low, below the line) is shown.

## Requirements

- Hair beside a covering hat is hidden above the sloping line and shown below it, on both sides of the hat.
- The slope is a named constant, `HAT_SLOPE`, of 1.5 rows per column.
- Hats that do not cover the hair are unaffected.
- Hair in the hat's own columns behaves as before.
- Every `hat.*` part's topmost layer sits within a fifth of a head height (neck row minus top row) of the skull's top (`top`) for each body it is defined for.
- The cap, helm, hood, straw and kerchief hats are flagged as covering for every body.

## Interface

None. `HAT_SLOPE` is an internal constant in `packages/runtime/src/assets/figure/portrait.ts` and is not exported. The existing `composePortrait` is unchanged in signature.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
