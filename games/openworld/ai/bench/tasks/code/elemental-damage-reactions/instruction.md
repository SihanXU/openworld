# Count elemental damage once

An elemental hit can lose damage twice, and an immunity marker can pop up even with nothing to block. Make the numbers and the marker agree.

## What is wrong

Elemental affinities exist: a strike carrying an element meets the target's resistance to that element. A weakness takes more, a resistance takes less, and an immunity takes nothing. The damage frame carries an `affinity` mark (`'weak' | 'resisted' | 'immune'`). Two things are off.

1. **The immune mark appears even when the strike had no harm to take away.** In `hurt`, the resistance is applied to the amount first, and the immune check comes afterwards. A strike with zero power against an immune target therefore pushes a `damage` frame of 0 marked `immune`. Nothing was prevented, so the player should see nothing.

2. **The `element/actor` reaction counts a weakness twice.** Two reactions still carry their own harm multiplier on top of the resistance now applied to the whole blow:
   - Water on a fiery body hurts for 1.2× the blow's power.
   - Lightning on a construct hurts for 0.5× the blow's power.

   The same weakness or resistance is now also applied by the target's resistance data. A fire slime hit with water is hurt more than the data says, and a stone golem hit with lightning is hurt less than the data says. The reaction should leave the weighing to the resistances.

## Expected behaviour

**Immune frames**
- An element-carrying strike with power > 0 against a target immune to that element pushes a `damage` frame with `amount: 0`, the element, and `affinity: 'immune'`. The target loses nothing.
- An element-carrying strike with zero power (or less) against an immune target pushes no `damage` frame at all and changes nothing.
- The weak and resisted marks, and damage for non-immune targets, are unchanged.

**Reactions weighed once**
- Let `plain` be the harm a plain, unresisted hit of the same power does (for example, to the green slime, which is neutral to every element).
  - Water on a fire slime does the resistance's weight alone, 1.5× `plain`. It no longer gets an extra 1.2×.
  - Lightning on a stone golem does the resistance's weight alone, 0.5× `plain`. It no longer gets an extra 0.5×.
- Reactions on other bodies are unchanged, and so are the non-harm parts of these two reactions (the wet status and steam, the sparks).
- The `element/actor` rule's doc text should say that how much the fiery and the icy are hurt by the opposite element is given by their resistances (in content `affinities.ts`), not by the rule.

## Requirements

- A zero-power (or non-positive) elemental strike on an immune target emits no damage frame.
- A positive-power elemental strike on an immune target still emits the 0-amount `immune` frame.
- The `water` reaction on a `fiery` host and the `lightning` reaction on a `construct` host hurt by the blow's own power, with no multiplier of their own.
- Other `element/actor` branches keep their behaviour. The wet-body lightning arc keeps its 0.8 multiplier.
- The `element/actor` rule doc mentions that resistances (content `affinities.ts`) decide how much the opposite element hurts.
- For minor kinds, every nature tag in the affinity table is worn (directly or inherited down the type tree) by at least one minor kind in `CREATURE_ROLES`.

## Interface

None. The change adds no new names. It modifies the behaviour of existing `hurt` handling in the engine and the `element/actor` rule in content.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
