# Open the way to Bram's drill yard

I reached Firstlight but can't get through the gate to Bram. That leaves me stuck before I can choose a profession.

## What is wrong

In the Firstlight village map, the drill yard is fenced with a rail fence and has a single gate on its west side at (39,7). Since Firstlight was redrawn, the watch house stands against that side, so the cell outside the gate is the house's wall. Another house stands against the yard's east side. The yard is closed on every side.

Bram, who sets a person on a profession, stands inside the yard all day and sleeps there too. His anchors are `drill.yard` and `drill.bed`. No one can walk to him, so the profession panel can't be reached.

Nothing currently checks that the places named on a hand-made map can be walked to, which is how this went unnoticed.

## Expected behaviour

- The drill yard has a gate that opens onto open, walkable ground, so a player coming from any of the map's ways in (its portals) can walk to Bram and to his bed.
- The gate is on the yard's south fence, facing the open green, at cell (42,9), opposite the training dummy. The yard's footprint, its rail fence, the dummy and the weapon rack stay as they are. The old west gate at (39,7) no longer exists.
- Across every hand-made map, every named anchor (where people stand, where their days lead) can be reached by walking:
  - Start from the cells of the map's portals.
  - Move in the four cardinal directions, only over cells that can be stood on.
  - An anchor counts as reached if its own cell or any of its four neighbours is reachable. This allows for anchors on things one stands next to, such as a bed or a stall.
- Before the fix, this check fails on the Firstlight map (`meadow`) and names `drill.yard` (41,7) and `drill.bed` (40,6). After the fix, no map has an unreachable anchor.
- Maps with no portals are not subject to the check.

## Requirements

- Move the drill yard's gate in Firstlight's village layout from (39,7) to (42,9), in the yard's south fence.
- Leave the rest of the village layout unchanged, including the yard's position and size, the fence style, the dummy and the weapon rack.
- Once the gate is moved, `drill.yard` and `drill.bed` on `meadow` are reachable from the map's portals under the rule above.
- Every other hand-made map still has all its anchors reachable. Existing tests in the Firstlight and demo suites still pass.

## Interface

None. The change adds no new names. It only changes the position of an existing gate in the village layout (`villageLife` in `games/openworld/tools/src/demo/village.ts`).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
