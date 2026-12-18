# Let monsters chase attackers beyond their sight

I can attack a monster from just beyond its sight and it never comes after me. Let it pursue whoever actually struck it.

## What is wrong

A monster with its own behaviour only looks for foes within its sight range (`ai.sight`). If someone strikes it from farther away than that, the monster never answers. A bow reaches six cells and a wolf sees five, so a ranger can fell most minor monsters without a blow coming back. The same blind spot applies to the monster's kit (skills) goal, which also picks foes only within sight.

## Expected behaviour

- A monster treats whoever struck it within the last ten seconds as its foe wherever they stand, not only within its sight. This holds for both the threat goal (the ordinary fight behaviour) and the kit goal (skill and tactics target selection) of minor monsters.
- Pursuit is limited by the monster's existing leash. The leash is unchanged.
- Ten seconds after the last blow, with no new blow, the monster forgets the attacker. If the attacker is out of its sight, the monster stops chasing and goes home. If the attacker is within its sight, it keeps fighting as before.
- Only the most recent attacker counts. A different entity that struck it earlier does not provoke it.
- Cases that matter:
  - A melee monster (e.g. a wolf with sight 4) shot with a bow from six cells away comes to the shooter and fights back, reaching an adjacent cell and dealing damage.
  - A ranged monster (e.g. a fire imp, same setup) shot from six cells away moves into its own reach and shoots back.
  - A monster nobody strikes stays where it is.
  - A monster struck once by someone who then stays out of its sight chases them for a while, then returns home once the provocation lapses.
  - A passive animal struck from afar runs from the one who struck it for those ten seconds, up to its leash. A townsperson who has taken up a fight follows an archer beyond six cells, within their leash.
  - A monster with a short leash still cannot go beyond it.
  - A boss's director already considers the whole map and must not change.
- Docs describing creature behaviour (`docs/creatures.md` §13 and the wiki's faction/temper page) should describe the new behaviour.

## Requirements

- A monster counts an attacker as a foe beyond `ai.sight` while that attacker is its last hurter and the hit was under ten seconds ago (100 ticks).
- The check applies the same way in the threat goal and in the kit goal's foe selection.
- Existing exclusions still apply to a provoked target: it must be hostile, on a tile, not veiled by smoke, and (for the threat goal) safe to approach.
- A monster with no recorded last hurter or last-hurt tick is never provoked.
- Within sight, behaviour is unchanged.
- Leash behaviour is unchanged.
- Boss director behaviour is unchanged.
- Other existing tests continue to pass.

## Interface

- `provokedBy(eng: Engine, e: Entity, o: Entity): boolean` in the engine package's `creatures.ts`, exported from `@openworld/engine` (the kits module in the modules package imports it from there). It returns true when `e`'s `combat.lastHurtBy` is `o.id` and the current world tick is fewer than 100 ticks after `e`'s `combat.lastHurtTick`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
