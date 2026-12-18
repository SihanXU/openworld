# Keep existing reactions outside the monster affinity system

Adding weaknesses for minor monsters changed how other targets react to elements. Restore the old behavior for targets outside that system.

## What is wrong

The minor-monster elemental affinity work (stacked on #284) made the `element/actor` reactions stop weighing their own harm. Water on a fiery host used to hurt for ×1.2 of the blow, and lightning on a construct for ×0.5. The new per-kind resistances now carry those factors instead.

That is only correct for the minor kinds that have affinity data (those in `CREATURE_ROLES`). Everything else that is fiery or a construct has no affinity resistances, so it now takes none of the old factors:

- The dragon (a boss) is fiery. Water used to hurt it for ×1.2 of the blow, and now it takes a plain hit.
- Unmarked constructs now take full lightning harm where they used to take half.

Elemental behaviour outside the minor-monster affinity system has changed unintentionally.

## Expected behaviour

The reactions must tell apart kinds that use the affinity system from kinds that don't. Minor kinds that were given affinities are marked with a tag, `elemental-affinity`.

- **Marked kinds (minor kinds in `CREATURE_ROLES`).** They behave as the affinity work intends. Water on a fiery host and lightning on a construct host apply the reaction's effect with no extra multiplier of their own. Their resistances alone weigh the blow, so a weakness or resistance counts once.
- **Unmarked kinds (bosses, any other fiery or construct actor).** The original reaction multipliers apply:
  - Water hitting a fiery host with positive power does ×1.2 of the blow's power as extra harm.
  - Lightning hitting a dry construct host (not charged, not wet) does ×0.5 of the blow's power as extra harm.
- Concretely for the dragon: a water strike loses the plain-strike amount plus `round(plain × 1.2)`, the same as before the affinity work. The dragon does not carry the `elemental-affinity` tag.
- Other cases (a zero-power water strike on a fiery host, lightning on a wet or charged host, other elements) are unchanged.

## Requirements

- Every minor kind in `CREATURE_ROLES` is tagged `elemental-affinity` in the built ontology. Bosses and any other kind are not.
- The water-on-fiery and lightning-on-construct reactions apply their legacy multipliers (×1.2 and ×0.5) only when the host lacks the `elemental-affinity` tag, and no multiplier when it has it.
- Marked minor kinds keep the damage they get now. For example, water on a fire slime is ×1.5 of a plain hit and lightning on a stone golem is ×0.5, each weighed by resistance alone and never twice.
- The dragon's water reaction is restored to its previous multiplier.
- The affinity table's documentation notes that only marked kinds use the new factors in place of the legacy reactions, and that unmarked actors, bosses included, keep the original multipliers.

## Interface

None. The only new name is the tag string `elemental-affinity`, which is added to minor kinds' tags in the ontology. No new functions, types or files are added.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
