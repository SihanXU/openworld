# Hollow Clerk's Weigh counterattack can start a Thorn loop, and the Mod validator ignores an emitted actor role

## What is wrong

The Hollow Clerk (`actor/creature/undead/clerk`) has a Weigh stance (status `weighing`). While it weighs, a blow struck at it does it no harm, and the clerk strikes the attacker back with its own attack.

That counterattack is an ordinary strike, with no retaliation-suppression marker. If the struck player wears an item with the Thorn vow (for example the Order Seal), the Thorn rule answers the clerk's counterattack with a strike of its own. That strike can in turn provoke another counterattack, and so on. The counterattack should not take part in a Thorn loop.

There is a related gap in the Mod patch validator. An `emit` effect may name an explicit `actor` role, which decides who is credited as the source of the emitted impulse. The validator does not check that field. A learned or authored rule can therefore carry an unknown role name that passes validation. Other role fields in effects are already checked.

## Expected behaviour

- A player wearing a Thorn-vow item (such as the Order Seal) who strikes a weighing clerk takes exactly one damage event from the clerk's counterattack. The counterattack does not set off a Thorn reflection that leads to repeated counterattacks. The player's health stays above 0.
- The counterattack is still attributed to the clerk, as the actor of the strike, and still hits for the clerk's own attack with the same damage edge as before.
- A weighing clerk still takes no harm from the blow, and the clerk's other behaviour is unchanged.
- Validating a patch that contains `{ op: 'emit', impulse: 'handle', to: 'target', actor: 'host' }` gives no errors.
- Validating the same patch with `actor: 'not-a-role'` gives an error whose message points at the `.actor` field of that effect.
- An `emit` with no `actor` field validates exactly as before.

## Requirements

- The clerk's Weigh counterattack carries the existing retaliation-suppression marker, so Thorn does not answer it.
- The counterattack keeps naming the clerk as its actor.
- The Mod validator checks an `emit` effect's `actor` role with the same role check used for other role fields, and reports the location as `<where>.actor`.
- Valid roles such as `host` are accepted. Unknown role names are rejected.
- An absent `actor` is not an error.
- No migration or change to existing saved entities is needed.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
