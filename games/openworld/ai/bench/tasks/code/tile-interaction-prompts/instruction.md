# Show what E does on an occupied tile

When I stand at a tree, bush, rock, wall or stump, E can do nothing and show no hint. Let me interact with what's on the tile.

## What is wrong

The controls treat every terrain as "the ground". So when the player presses E on a cell that holds a tree, a bush, rock, a wall or a stump:

- the tip leaves out the "Touch X" line, exactly as it does for grass underfoot;
- the press does nothing;
- the `tile/handle` rule closes the act off as "nothing happens", although the event model allows a deliberate act the base does not answer to be left to the world.

Things that stand in a cell are things a hand meets, not the ground one stands on. The controls need to tell the two apart. What one stands on (a floor) stays unsaid. What stands in the cell is said, and pressing E there does something.

## Expected behaviour

For a hand (E) aimed at an adjacent cell, on a 5x5 map of grass with one other terrain in the aimed cell:

- **tree, bush, rock, wall, stump**
  - The plan comes from `tile/handle`, is `unknown` (a hole the world may answer), and its target is not "underfoot".
  - The plan survives `planFor`, so the tip shows it and the press is allowed.
  - With a model, the world says what comes of the hand, and the tip shows "?".
  - With no model (or the AI setting off), running the plan only touches: the dust effect and the log line "Your hand brushes {host}. Nothing comes of it."
- **grass, flowers**
  - The plan is still `tile/handle`, defined (not unknown), and its target is underfoot.
  - `planFor` returns nothing: unsaid, and a press does nothing.
- Floors of every kind stay defined as a touch and are never shown.
- Clicks behave exactly as before; the existing notion of "ground" used for clicks is unchanged.

## Requirements

- Add a distinction between what one stands on and what stands in the cell:
  - "Underfoot" means a floor: the cell's ground, or one laid there. A tree, bush, rock, wall or similar is not underfoot even though it is a terrain.
  - The existing `Controls.ground` keeps its current meaning and is still what the clicks use.
- E's fallback to one's own cell, the press that only touches (which is dropped), and the `ground` flag on the key view sent by the worker (which hides the tip line and keeps the frame faint) all use "underfoot" instead of "ground".
- Terrains whose space is the volume or the soil (anything not a floor: tree, pine, bush, rock, the walls, hedges, flower beds, cave walls, stump) carry a `standing` tag. Grass, flowers and every floor do not.
- `tile/handle`:
  - on overworld places, it still defers to the entering rule as before;
  - on a `standing` cell, it is a hole whose default is the touch (dust plus the "Your hand brushes … Nothing comes of it." line);
  - on any other cell, it is defined as the touch, as before.
- Update the coverage baseline: 128 cells of `tile/handle` now count as undefined.
- Update the documentation describing the base's general cases and the controls rule.

## Interface

- `Controls.underfoot(r: Ref): boolean` in `packages/engine/src/controls.ts`. True when the referenced entity has the `floor` space, or, for a bare cell id, when the cell's space is `floor`.
- Terrain tag `standing` (string tag on terrain definitions, set in the terrain constructor `T` in `games/openworld/content/src/ontology.ts` for any terrain whose `space` is set and is not `'floor'`).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
