# Give me another chance at a rare drop

Once I've defeated the last of a particular monster on the map, I can lose my only chance at its trophy. Let those monsters return.

## What is wrong

In the demo world, many kinds of creature that carry a trophy (a rare, kind-specific drop) are only *placed* on a map, a handful in the whole world, and have no appearance of their own (no `appear` entry that respawns them). Once the few placed ones are killed, nothing brings them back, so the drops only they give (for example a fire slime's gloves, a frost wolf's hood) become unobtainable for the rest of the game.

Bosses (elite role) are meant to stay one of a kind. Maps where a kind already has its own appearance (wolves, zombies, etc.) already have working respawns and must keep them.

## Expected behaviour

- For every map in the built demo world, every non-elite creature kind (a kind that has a role in `CREATURE_ROLES`, and whose role is not `elite`) that is placed on a tile of that map, and that has no appearance of its own on that map, gets a respawn rule on that map:
  - the kind comes back to that map at most as many times at once as were placed there (the max equals the number placed on that map);
  - one comes back every 3600 ticks (six game hours) while the player is on the map;
  - it appears on the same kind of ground the placed ones stood on (e.g. frost wolves on the Cinder Pass come back on snow);
  - it comes back with the same AI settings as the placed ones, except that the `home` is not carried over (the engine sets home where it appears).
- Elite (boss) kinds get no such rule.
- Kinds that already have an appearance on a map keep exactly the appearance they have; no extra one is added for them on that map.
- Appearance lists must not leak between maps: some maps share one `appear` array, and adding a rule for one map must not add it to the others (e.g. the abbey's undead must not start appearing in Haven, the Mill, or Mountain Foot).
- On late maps, where creatures are levelled by gear level, the kinds that come back must be levelled as well as the placed ones.
- The rule is applied to every map before the world is chunked, and applying it twice to a map must not add a second rule for the same kind.
- Example: on the Cinder Pass, if both placed frost wolves are destroyed while the player is on the map, repeated appearance checks bring back wolves on snow up to the placed count (two), with the placed wolves' AI.

## Requirements

- After building the demo world, for each non-backdrop map and each non-elite creature kind placed on a tile of it, the map has at least one appearance covering that kind. Where those appearances are the new ones (every 3600 ticks), the max is exactly the number of that kind placed on the map.
- The respawn interval is exposed as a constant so it can be referred to by name.
- Re-running the rule on a map that already has it is a no-op for that kind.
- The respawned creature's AI matches the placed one's, with `home` and runtime `state` not required to match.
- Elite kinds and kinds not placed on a map get nothing added.
- Shared `appear` arrays are never mutated in place; each map gets its own new list.
- Levelling (`levelCreatures`) accounts for the new appearances so that respawned creatures have the levelled stats on maps where placed ones do.
- Documentation of the creature rules is updated to describe the behaviour.

## Interface

- `COME_BACK_EVERY` — `export const COME_BACK_EVERY: number` (value `3600`), in `games/openworld/tools/src/demo/kit.ts`.
- `comeBack(m: MapBuilder): void` — exported from `games/openworld/tools/src/demo/kit.ts`; adds the respawn appearances described above to the map builder `m` (replacing `m.appear` with a new array rather than mutating it).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
