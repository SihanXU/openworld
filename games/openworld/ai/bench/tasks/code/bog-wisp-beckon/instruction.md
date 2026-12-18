# Make the first Beckon pull me into Corpse Light

From five tiles away, the wisp pulls me three and its follow-up misses. One Beckon should bring me close enough to get burned.

## What is wrong

The bog wisp (a caster on the causeway and drowned graves) uses *Beckon*, a line skill that pulls the player 3 cells toward it and chains into *Corpse Light*, a ring of radius 1 round the wisp, shortly after the pull. The design intent is that one pull always lands the player beside the wisp, so the follow-up burn hits.

Beckon can currently be cast from as far as 5 cells away. A pull of 3 from 5 cells leaves the player 2 cells from the wisp, outside the Corpse Light ring. The burn then misses, and the player is only burned if the wisp casts Beckon a second time. The current test hides this because it allows time for more than one cast.

## Expected behaviour

- Beckon's cast range is 2 to 4 cells, down from 2 to 5 (the farthest cell at which the wisp can start it).
- When the wisp casts Beckon from any distance within that range, the player ends the pull no more than 1 cell (Manhattan distance) from the wisp.
- That single Beckon is followed by Corpse Light, which hits the player and lowers their health. No second Beckon is needed.
- Nothing else about Beckon changes: line shape, length 5, aligned, aim at target, windup, cooldown, chain into Corpse Light, and the way it pulls.
- Corpse Light and the other kits keep their current values. How Long? keeps its cast range of 8. That value is correct, and the wiki gives it.

## Requirements

- Beckon's range is `[2, 4]`.
- Within a single Beckon cast, the player is moved toward the wisp and lands at a Manhattan distance of at most 1 from it.
- The Corpse Light that follows that same cast lowers the player's health.
- No other skill's range, radius, windup, cooldown or chance changes.
- If any doc or wiki text states Beckon's range as 5, it is updated to 4.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
