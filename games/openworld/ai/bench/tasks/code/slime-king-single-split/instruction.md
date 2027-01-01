# Stop the Slime King winding up a second Split

Once the Slime King has split, it shouldn't start preparing that skill again. Let skills like this be spent for good.

## What is wanted

A kit skill (`KitSkill`) should be able to say that it is used once and then retired. Today the only things that keep a skill from being taken up are its range, row, health threshold, cooldown and chance. Split, the Slime King's under-half-health skill, relies on a 600-tick cooldown alone to avoid repeating. When the cooldown runs out, the King, still hurt, can wind Split up again and call more green slimes.

A skill should be able to name a prop. Once the caster carries that prop, the kit goal never takes the skill up again. The skill's own rule is the thing that sets the prop as the skill lands. The Slime King's Split rule already sets its `split` prop to 1, so Split should name that prop.

The same change removes a leftover debug line from the minor-balance test, the `DUEL_LOG` console print. The "Elites" PR description's note about `DUEL_LOG=1` no longer applies once it is gone.

## Expected behaviour

- A skill with no `spent` field behaves exactly as before.
- A skill with `spent: 'split'` is ready only while the caster has no `split` prop (the prop is undefined). Once the prop is set, to any value, `ready` returns false for it, whatever the cooldown, range, health or chance.
- The Slime King (`actor/creature/slime/king_slime`) at 40 hp (under half):
  - winds Split up and two green slimes (`actor/creature/slime/green_slime`) appear;
  - after that its `split` prop is 1;
  - over a further long stretch (more than 1200 ticks, which is twice the cooldown) it never again has Split pending, and no more than two green slimes are ever on the map.
- The other elite skills (Vigil Sweep, Shield Charge, Hold the Post, Boulder Toss, Stomp, Baleful Glare, Royal Bounce) are unaffected.
- The ontology JSON schema accepts the new field on a kit skill, so content that uses it still validates.

## Requirements

- `KitSkill` gains an optional string field `spent`, documented as: never taken up once the caster carries this prop.
- The readiness check (`ready` in the kits module) returns false when `spent` is defined and the caster has that prop defined. The check is made in addition to the existing ones: range, row, health, cooldown and chance.
- The ontology schema (`ontology.schema.json`) describes `spent` as a string on a kit skill, so the schema and the type stay in step.
- The Slime King's Split skill in the elite kits content sets `spent` to the `split` prop.
- The `DUEL_LOG` console print in the minor monsters' balance test is removed. The test's checks are otherwise unchanged.
- No other skill's behaviour changes.

## Interface

- `KitSkill.spent?: string` in `packages/engine/src/types.ts`. It is the name of a prop on the caster. When the caster carries the prop, the skill is never taken up.
- The `spent` property on a kit skill in `packages/format/schema/ontology.schema.json`, type `string`, with a description matching the field above.
- No new functions, files or options. `ready(eng, e, skill, pos, at)` in `packages/modules/src/kits/kit.ts` keeps its signature and gains the `spent` check.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
