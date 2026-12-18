# Split a defeated slime into two

I'd like the fight to continue when an ordinary slime falls. Have it split into two smaller slimes.

## What is wanted

Right now a felled slime is simply gone. The five ordinary slimes (green, fire, frost, spark, water) should each split in two when felled, as slimes do in Terraria and Dragon Quest. Two of the same kind appear beside the felled one, each with half its maximum health and all of its attack. They are marked with a new permanent status, `split_off`. A split-off slime is felled like any creature but does not split again and never drops the kind's piece of gear. The Slime King keeps its own Split skill and gets no new rule.

The engine's `spawn` effect must let the game's own rules make a thing with computed whole-number props and with statuses. Patches (learned and AI-written rules) must still be unable to use either. The economy check must not read the split as a free lunch.

## Expected behaviour

- Every non-elite slime type has a rule `combat/split/<kind>` (for example `combat/split/fire_slime`). The Slime King has none.
- A fire slime with 11 max health and 6 attack, felled by a strike, is removed. Two fire slimes now stand within a few tiles of where it fell.
  - Each has the `split_off` status, max health 6 (half of 11, rounded to a whole number), attack 6, and `trophyChance` 0.
  - Each has an AI of its own.
- Felling those two split-off slimes leaves no slimes nearby. They do not split, and they are defeated through the ordinary defeat effects.
- A slime that already has `split_off` is only defeated, never split.
- The split rule applies only when the health threshold crossed is `broken`. Other threshold crossings behave as before.
- `spawn` with `reckon` evaluates each amount when the thing is made and rounds it to a whole number, so a levelled parent's halves are levelled too.
- `spawn` with `statuses` applies each status permanently to what it makes.
- A patch that gives `spawn` `props`, `reckon`, or `statuses` is refused by validation.
- The base rules may use all three. The base-rule validation test and the project format check must not flag them.
- The economy check treats a thing made with statuses as a distinct thing from the plain type, and treats a slime felled as giving two split-off slimes. A split-off slime then gives only its makeup. The loop slime → two slimes + gel must not be reported as a free lunch.
- In the runtime scene, a `split_off` creature is drawn at 0.65 scale, and an ordinary one at 1.
- `split_off` is a permanent status named "split off" in English and "分裂体" in Chinese.
- Docs, wiki pages and JSON schemas for the new spawn fields are updated.

## Requirements

- Add rules `combat/split/<kind>` for green_slime, fire_slime, frost_slime, spark_slime and water_slime. Each hosts that slime type, is triggered by `threshold/cross`, and is more specific than `combat/defeat`.
- On `broken`, a slime without `split_off` spawns two of its kind beside it, then runs the same defeat effects as `combat/defeat`.
- The spawned slimes get max health and health at half the host's max health, attack equal to the host's, `trophyChance` 0, and the `split_off` status.
- On `broken`, a slime with `split_off` runs only the defeat effects.
- Add the `split_off` status to the ontology with no duration, so it is permanent.
- Extend the `spawn` effect type with `reckon` and `statuses`. Both are for the game's own rules.
- Validation refuses `props`, `reckon` and `statuses` on `spawn` in a patch.
- The format check and the base-rules validation test treat that refusal as an allowed placement error for base rules.
- The economy check counts a spawn with statuses as `type+status` (statuses sorted). When breaking such a thing it knows it has those statuses, so a `has host status` condition resolves true.
- Existing behaviour is unchanged for spawns with none of these fields.
- The advancement test for the Lord of the Hunt mark passing to the next foe must still pass. Its prey is now marked split off so that it does not leave a nearer split-off slime behind.

## Interface

- `Effect` `spawn` variant in `packages/engine/src/types.ts` gains two optional fields:
  - `reckon?: Record<string, Amount>`: props evaluated as amounts when the thing is made, each rounded to a whole number.
  - `statuses?: string[]`: statuses applied for good.
- Status id `split_off` (en "split off", zh "分裂体") in `STATUSES` in `games/openworld/content/src/ontology.ts`.
- Rule ids `combat/split/green_slime`, `combat/split/fire_slime`, `combat/split/frost_slime`, `combat/split/spark_slime`, `combat/split/water_slime` in `BASE_RULES` (`games/openworld/content/src/rules.ts`).
- The validation error message for a patch spawn with these fields contains "a spawned thing comes as its type is". The base-rules test and format check allow it through the placement filter.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
