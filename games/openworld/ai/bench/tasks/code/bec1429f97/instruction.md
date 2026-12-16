# The repeat check misses a rule that raises a number on a participant (not the actor) on every replay

## What is wrong

The sandbox's repeat check replays an event many times with no time between and judges whether it is an endless yield. Today it counts only two things as a yield: new things made, and the actor's experience (`xp`) and fullness (`hunger`) going up.

A rule that raises some other number on another participant every time slips through. For example, a stone used on a tree that adds to the tree's own `power` on each use is an endless yield, yet the check passes it. The same holds for a number on the event's host, target or instrument.

## Expected behaviour

On each replay the check also notes which numeric properties of the event's host, actor, target and instrument went up. If a number went up on every one of the last replays, and the scene never came back to an earlier state and nothing more is being made, the event is reported as an endless yield. The message names the property or properties that keep rising.

Cases that matter:

- A stone used on a tree with an effect adding `+2` to the tree's `power` with no cap: reported as an endless yield by the validation of a drafted patch (`validatePatch` reports an error matching `endless yield`).
- The same effect with a cap (`max: 10`): the number tops out, so it is not raised on the last replays, and there are no errors.
- A count that gates the outcome (e.g. a rule that fires only while `count < 100`) is not a yield.
- A store's own count of what it gave is not a yield.
- A flag that goes up and down (not raised on every replay) is not a yield.
- A number the participant did not have before the replay and is merely set (not raised) does not count as raised.
- The actor's `xp` and `hunger` gains keep counting as things made, as before, not as raised numbers.
- Existing behaviour is unchanged: things made, the cap on the total (a store's most), and the verdict when a state comes back (a cycle's round).

## Requirements

- Each replay records, per participant (host, actor, target, instrument; de-duplicated when one entity fills several roles), which numeric properties rose, identified by entity id and property key.
- A number counts as an endless yield only if it rose on each of the last four replays of the check, and only when no state came back and no more things are being made.
- Raised numbers do not count toward the total that is compared with the store's most, and do not count toward detecting a cycle's round.
- The existing `repeatYields(eng, ev, times)` keeps its signature and still returns the per-replay count of things made (including the actor's `xp`/`hunger` gains).
- The yield message for rising numbers names the property keys (without the entity id).
- Properties are read including those that come from the type's defaults in the ontology, not only those set on the entity itself.
- Existing rules that validate today (shackles agree with brute force) must keep validating.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
